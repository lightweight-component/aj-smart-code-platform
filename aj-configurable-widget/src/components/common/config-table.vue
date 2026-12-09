<template>
  <div class="config-table">
    <div :class="{ main: true, small: isShowLivePerview && !belowPerview, 'below-perview': belowPerview }">
      <span style="float:right">
        <span>实时预览 </span>
        <i-Switch v-model="isShowLivePerview" class="rightMargin" />
        <Button :disabled="isDisabled" class="rightMargin" icon="ios-eye" @click="$emit('preview')">预览</Button>
        <Button :disabled="isDisabled" icon="ios-create-outline" type="primary" @click="$emit('save')">保存</Button>
      </span>

      <Button class="rightMargin" icon="md-list" @click="openFieldsSelect" title="根据数据库各个字段导入列表的元数据">选择数据库</Button>

      <Button class="rightMargin" :disabled="editIndex !== -1" icon="md-add" @click="$emit('add-row')">新增字段</Button>
      <Button class="rightMargin" @click="isShowMoreConfig = true">选项配置</Button>
      说明：<Input type="text" placeholder="请输入说明，必填" style="width:260px" class="rightMargin" :model-value="name"
        @update:model-value="$emit('update:name', $event)" />
      <slot name="topbar" />
      <a @click="$router.back();">返回</a>

      <ul class="table">
        <header>
          <li>
            <div class="action" style="float:righty">操作</div>
            <div class="isShow checkbox-width">显示</div>
            <div class="input-width">字段名</div>
            <div class="input-width">名称</div>
            <slot name="table-header" />
          </li>
        </header>
        <VueDraggable class="content-panel" tag="section" handle=".handleSort" :model-value="fields"
          @update:model-value="$emit('update:fields', $event)" chosen-class="chosen" :force-fallback="true"
          group="people" :animation="1000">
          <li v-for="(element, index) in fields" :key="fieldKey(element)">
            <div class="action">
              <div v-if="editIndex === index">
                <a @click="$emit('save-row')">添加</a>
                <Divider type="vertical" />
                <a @click="$emit('cancel-row')" style="color:green;">取消</a>
              </div>
              <div v-else>
                <a @click="currentRow = element; isShowMoreAttrib = true;" title="进入详细的属性（attribute）配置">更多</a>
                <Divider type="vertical" />
                <a class="handleSort" style="cursor: move;color:green" title="点击鼠标不放拖动以排序">排序</a>
                <Divider type="vertical" />
                <Poptip confirm transfer title="是否要删除此行？" @on-ok="removeField(index)">
                  <a style="color:red;">删除</a>
                </Poptip>
              </div>
            </div>
            <div class="isShow checkbox-width">
              <Checkbox size="small" v-model="element.isShow" />
            </div>
            <slot name="table-fields" :item="element" />
          </li>
        </VueDraggable>
      </ul>
    </div>

    <div :class="{ 'live-perview': true, hide: !isShowLivePerview, 'below-perview': belowPerview }">
      <slot name="live-perview" />
    </div>

    <slot />

    <Modal v-model="isShowFieldsSelect" title="选择数据库字段" width="1000" @on-ok="selectFields">
      <DataModelSelector v-if="hasOpenedFieldsSelect" ref="DataModelSelector" :api-root="apiRoot" />
    </Modal>

    <Modal v-model="isShowMoreConfig" title="选项配置" cancel-text="" width="600">
      <slot name="config-panel" />
    </Modal>

    <Modal v-model="isShowMoreAttrib" title="更多属性" cancel-text="" width="550">
      <slot v-if="currentRow" name="more-attrib" :row="currentRow" />
    </Modal>
  </div>
</template>

<script lang="ts">
export type ConfigField = { isShow: boolean };

export interface ConfigTableProps {
  belowPerview?: boolean; // 是否将实时预览放在配置表下方
  name?: string; // 配置说明，对应 v-model:name
  editIndex?: number; // 正在新增的字段下标，-1 表示没有待确认的字段
  fields: ConfigField[]; // 父组件传入的字段配置列表
}
</script>

<script setup lang="ts">
import { computed, ref, useTemplateRef, type ComputedRef, type Ref } from "vue";
import { VueDraggable } from "vue-draggable-plus";
import { runtimeConfig } from "../../config/runtime";
import DataModelSelector from "./data-model-selector.vue";

const props: Readonly<Required<ConfigTableProps>> = withDefaults(defineProps<ConfigTableProps>(), {
  belowPerview: false, // 默认将实时预览放在配置表右侧
  name: "", // 配置说明默认为空
  editIndex: -1, // 默认没有待确认的新增字段
});

const emit = defineEmits<{
  "update:name": [name: string]; // 更新配置说明
  "update:fields": [fields: ConfigField[]]; // 排序或删除后传回字段列表
  "select-fields": [selected: SelectedTable | null]; // 确认所选的数据库表及字段
  "add-row": []; // 请求新增字段
  "save-row": []; // 确认新增的字段
  "cancel-row": []; // 取消新增字段
  preview: []; // 请求预览当前配置
  save: []; // 请求保存当前配置
}>();

const apiRoot: string = runtimeConfig.adminApiRoot;
const isShowLivePerview: Ref<boolean> = ref(false); // 是否显示实时预览
const isShowMoreConfig: Ref<boolean> = ref(false); // 是否打开「选项配置」弹窗
const isShowMoreAttrib: Ref<boolean> = ref(false); // 是否打开「更多属性」弹窗
const isShowFieldsSelect: Ref<boolean> = ref(false); // 是否打开数据库字段选择弹窗
const hasOpenedFieldsSelect: Ref<boolean> = ref(false); // 是否已打开过字段选择弹窗，用于延迟挂载选择器
const currentRow: Ref<ConfigField | null> = ref(null); // 当前选中要查看更多属性的字段
const selector = useTemplateRef<InstanceType<typeof DataModelSelector>>("DataModelSelector"); // 数据库字段选择器实例的模板引用
const isDisabled: ComputedRef<boolean> = computed(() => props.fields.length === 0);

const fieldKeys: WeakMap<ConfigField, number> = new WeakMap();
let nextFieldKey: number = 0;

function openFieldsSelect(): void {
  hasOpenedFieldsSelect.value = true;
  isShowFieldsSelect.value = true;
}

function fieldKey(field: ConfigField): number {
  const key: number = fieldKeys.get(field) ?? nextFieldKey++;
  fieldKeys.set(field, key);

  return key;
}

function removeField(index: number): void {
  emit("update:fields", props.fields.filter((_, fieldIndex) => fieldIndex !== index));
}

function selectFields(): void {
  if (selector.value)
    emit("select-fields", selector.value.getSelected());
}
</script>

<style lang="less">
.rightMargin {
  margin-right: 10px;
}

ul.table {
  width: 100%;
  margin: 30px 0 0 0;
  overflow-x: auto;

  li {
    list-style: none;
    white-space: nowrap;
    border-bottom: 1px solid #e8eaec;
    transition: background-color 0.2s ease-in-out;

    .checkbox-width {
      width: 50px;
      text-align: center;
    }

    .field,
    .uiLabel {
      width: 150px;
    }

    .input-width {
      width: 150px;
    }

    .input-width-small {
      width: 110px;
    }

    .number-width {
      width: 100px;
    }

    .action {
      width: 160px;
      float: right;
      height: 20px;
    }

    &:hover {
      background-color: #ebf7ff;
    }
  }

  header {
    background-color: #f8f8f9;
    color: #3b4251;
    /* width: max-content; */
    white-space: nowrap;
    // border-bottom: 1px solid #e8eaec;
    font-weight: bold;
  }

  section {
    max-height: 500px;
    overflow-y: auto;
    overflow-x: hidden;
    /* width: max-content; */



  }

  &>header>li>div,
  &>section>li>div {
    text-align: center;
    padding: 10px 5px;
    display: inline-block;
  }
}

.list-factory ul.table header,
.list-factory ul.table section {
  width: 100%;
}

.config-table {
  overflow: hidden;
  padding: 10px;

  .main {
    float: left;
    width: 100%;

    &.small {
      width: 60%;
    }
  }

  .live-perview {
    &.hide {
      display: none;
    }

    float: right;
    width: 39%;
    overflow: auto;
    min-height: 500px;
    max-height: 600px;
  }

  .below-perview {
    float: initial;
    width: 100%;
  }
}
</style>
