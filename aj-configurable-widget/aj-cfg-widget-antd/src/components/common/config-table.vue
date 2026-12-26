<template>
  <div class="config-table">
    <div :class="{ main: true, small: isShowLivePerview && !belowPerview, 'below-perview': belowPerview }">
      <span style="float:right">
        <span>实时预览 </span>
        <ASwitch v-model:checked="isShowLivePerview" class="rightMargin" />
        <AButton :disabled="isDisabled" class="rightMargin" @click="$emit('preview')"><template #icon><EyeOutlined /></template>预览</AButton>
        <AButton :disabled="isDisabled" type="primary" @click="$emit('save')"><template #icon><EditOutlined /></template>保存</AButton>
      </span>

      <AButton class="rightMargin" @click="openFieldsSelect" title="根据数据库各个字段导入列表的元数据"><template #icon><UnorderedListOutlined /></template>选择数据库</AButton>

      <AButton class="rightMargin" :disabled="editIndex !== -1" @click="$emit('add-row')"><template #icon><PlusOutlined /></template>新增字段</AButton>
      <AButton class="rightMargin" @click="isShowMoreConfig = true">选项配置</AButton>
      说明：<AInput type="text" placeholder="请输入说明，必填" style="width:260px" class="rightMargin" :value="name"
        @update:value="$emit('update:name', $event)" />
      <slot name="topbar" />
      <a @click="$router.back();">返回</a>

      <ul class="table">
        <header>
          <li>
            <div class="action" style="float:right">操作</div>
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
                <ADivider type="vertical" />
                <a @click="$emit('cancel-row')" style="color:green;">取消</a>
              </div>
              <div v-else>
                <a @click="currentRow = element; isShowMoreAttrib = true;" title="进入详细的属性（attribute）配置">更多</a>
                <ADivider type="vertical" />
                <button type="button" class="handleSort" title="拖动排序，或按上下方向键移动" @keydown.up.prevent="moveField(index, -1)" @keydown.down.prevent="moveField(index, 1)">排序</button>
                <ADivider type="vertical" />
                <APopconfirm title="是否要删除此行？" @confirm="removeField(index)" ok-text="确定" cancel-text="取消">
                  <a style="color:red;">删除</a>
                </APopconfirm>
              </div>
            </div>
            <div class="isShow checkbox-width">
              <ACheckbox size="small" v-model:checked="element.isShow" />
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

    <AModal :style="{ top: '6vh' }" v-model:open="isShowFieldsSelect" title="选择数据库字段" width="min(1000px, 95vw)">
      <DataModelSelector v-if="hasOpenedFieldsSelect" ref="DataModelSelector" :api-root="apiRoot" />
    <template #footer><AButton @click="isShowFieldsSelect = false">取消</AButton><AButton type="primary" @click="selectFields(); isShowFieldsSelect = false">确定</AButton></template>
    </AModal>

    <AModal v-model:open="isShowMoreConfig" title="选项配置" width="min(600px, 95vw)">
      <slot name="config-panel" />
    <template #footer><AButton type="primary" @click="isShowMoreConfig = false">关闭</AButton></template>
    </AModal>

    <AModal v-model:open="isShowMoreAttrib" title="更多属性" width="min(550px, 95vw)">
      <slot v-if="currentRow" name="more-attrib" :row="currentRow" />
    <template #footer><AButton type="primary" @click="isShowMoreAttrib = false">关闭</AButton></template>
    </AModal>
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
import { Switch as ASwitch, Button as AButton, Input as AInput, Divider as ADivider, Popconfirm as APopconfirm, Checkbox as ACheckbox, Modal as AModal } from "ant-design-vue";
import { EyeOutlined, EditOutlined, UnorderedListOutlined, PlusOutlined } from "@ant-design/icons-vue";
import type { SelectedTable } from "../../types/form-widget";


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

function moveField(index: number, step: number): void {
  const target = index + step;
  if (target < 0 || target >= props.fields.length) return;
  const fields = props.fields.slice();
  fields.splice(target, 0, ...fields.splice(index, 1));
  emit("update:fields", fields);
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
.config-table .handleSort { border: none; padding: 0; color: green; background: none; cursor: move; font: inherit; }
.config-table a { color: #1677ff; cursor: pointer; }
.config-table .rightMargin {
  margin-right: 10px;
}

.config-table .content-panel .ant-select { width: 100%; }
.config-table ul.table {
  padding: 0;
  width: 100%;
  margin: 30px 0 0 0;
  overflow: auto;
  max-height: 550px;

  li {
    min-width: max-content;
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
    max-height: none;
    overflow-y: visible;
    overflow-x: visible;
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
