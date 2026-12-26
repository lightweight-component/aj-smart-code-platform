<template>
  <div class="config-table">
    <div :class="{ main: true, small: isShowLivePerview && !belowPerview, 'below-perview': belowPerview }">
      <span style="float:right">
        <span>实时预览 </span>
        <ElSwitch v-model="isShowLivePerview" class="rightMargin" />
        <ElButton :disabled="isDisabled" class="rightMargin" :icon="View" @click="$emit('preview')">预览</ElButton>
        <ElButton :disabled="isDisabled" :icon="Edit" type="primary" @click="$emit('save')">保存</ElButton>
      </span>

      <ElButton class="rightMargin" :icon="List" @click="openFieldsSelect" title="根据数据库各个字段导入列表的元数据">选择数据库</ElButton>

      <ElButton class="rightMargin" :disabled="editIndex !== -1" :icon="Plus" @click="$emit('add-row')">新增字段</ElButton>
      <ElButton class="rightMargin" @click="isShowMoreConfig = true">选项配置</ElButton>
      说明：
      <ElInput type="text" placeholder="请输入说明，必填" style="width:260px" class="rightMargin" :model-value="name"
        @update:model-value="$emit('update:name', $event)" />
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
                <ElDivider direction="vertical" />
                <a @click="$emit('cancel-row')" style="color:green;">取消</a>
              </div>
              <div v-else>
                <a @click="currentRow = element; isShowMoreAttrib = true;" title="进入详细的属性（attribute）配置">更多</a>
                <ElDivider direction="vertical" />
                <button type="button" class="handleSort" title="拖动排序，或按上下方向键移动"
                  @keydown.up.prevent="moveField(index, -1)" @keydown.down.prevent="moveField(index, 1)">排序</button>
                <ElDivider direction="vertical" />
                <ElPopconfirm title="是否要删除此行？" @confirm="removeField(index)" confirm-button-text="确定"
                  cancel-button-text="取消"><template #reference>
                    <a style="color:red;">删除</a>
                  </template></ElPopconfirm>
              </div>
            </div>
            <div class="isShow checkbox-width">
              <ElCheckbox size="small" v-model="element.isShow" />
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

    <ElDialog append-to-body top="6vh" v-model="isShowFieldsSelect" title="选择数据库字段" width="min(1000px, 95vw)">
      <DataModelSelector v-if="hasOpenedFieldsSelect" ref="DataModelSelector" :api-root="apiRoot" />
      <template #footer>
        <ElButton @click="isShowFieldsSelect = false">取消</ElButton>
        <ElButton type="primary" @click="selectFields(); isShowFieldsSelect = false">确定</ElButton>
      </template>
    </ElDialog>

    <ElDialog append-to-body v-model="isShowMoreConfig" title="选项配置" width="min(600px, 95vw)">
      <slot name="config-panel" />
      <template #footer>
        <ElButton type="primary" @click="isShowMoreConfig = false">关闭</ElButton>
      </template>
    </ElDialog>

    <ElDialog append-to-body v-model="isShowMoreAttrib" title="更多属性" width="min(550px, 95vw)">
      <slot v-if="currentRow" name="more-attrib" :row="currentRow" />
      <template #footer>
        <ElButton type="primary" @click="isShowMoreAttrib = false">关闭</ElButton>
      </template>
    </ElDialog>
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
import type { SelectedTable } from "../../types/form-widget";

import { ElSwitch, ElButton, ElInput, ElDivider, ElPopconfirm, ElCheckbox, ElDialog } from "element-plus";
import { View, Edit, List, Plus } from "@element-plus/icons-vue";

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
.config-table .handleSort {
  border: none;
  padding: 0;
  color: green;
  background: none;
  cursor: move;
  font: inherit;
}

.config-table a {
  color: var(--el-color-primary);
  cursor: pointer;
}

.config-table .rightMargin {
  margin-right: 10px;
}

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
