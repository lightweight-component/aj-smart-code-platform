<template>
  <ConfigTable ref="configTable" class="list-factory" below-perview v-model:name="name" :edit-index="editIndex"
    :fields="cfg.fields" @update:fields="syncData" @preview="perview" @save="saveOrUpdate" @add-row="addRow"
    @save-row="saveAddRow" @cancel-row="cancelAddRow" @select-fields="fieldsToCfg">
    <template v-slot:table-header>
      <div class="input-width">渲染器</div>
      <div class="align">对齐方式</div>
      <div class="number-width">最小列宽</div>
      <div class="number-width">列宽</div>
      <div class="number-width">最大列宽</div>
      <div class="checkbox-width">不换行</div>

      <div class="checkbox-width">可排序</div>
      <div class="checkbox-width">下拉筛选</div>
    </template>

    <template v-slot:table-fields="scope">
      <div class="input-width"><AInput type="text" size="small" v-model:value="asListField(scope.item).key" /></div>
      <div class="input-width"><AInput type="text" size="small" v-model:value="asListField(scope.item).title" /></div>

      <div class="input-width">
        <ASelect size="small" v-model:value="asListField(scope.item).render">
          <ASelectOption value="raw">原文输出</ASelectOption>
          <ASelectOption value="link">链接</ASelectOption>
          <ASelectOption value="link_http">显示地址的链接</ASelectOption>
          <ASelectOption value="email">电子邮件</ASelectOption>
          <ASelectOption value="thumb">缩略图</ASelectOption>
          <ASelectOption value="date">日期（不含时间）</ASelectOption>
          <ASelectOption value="long_date">长日期</ASelectOption>
          <ASelectOption value="short_date">短日期</ASelectOption>
          <ASelectOption value="sex">性别</ASelectOption>
          <ASelectOption value="stat">实体状态</ASelectOption>
          <ASelectOption value="boolean_value">是否属性</ASelectOption>
          <ASelectOption value="price">价格</ASelectOption>
          <ASelectOption value="rmb_price">人民币价格</ASelectOption>
          <ASelectOption value="render">自定义渲染函数</ASelectOption>
          <ASelectOption value="clk_event">自定义点击事件</ASelectOption>
        </ASelect>
      </div>

      <div class="align">
        <ASelect size="small" v-model:value="asListField(scope.item).align">
          <ASelectOption value="left">居左</ASelectOption>
          <ASelectOption value="center">居中</ASelectOption>
          <ASelectOption value="right">居右</ASelectOption>
        </ASelect>
      </div>

      <div class="number-width">
        <AInput type="number" size="small" v-model:value.number="asListField(scope.item).minWidth" style="margin:0 auto" />
      </div>
      <div class="number-width">
        <AInput type="number" size="small" v-model:value.number="asListField(scope.item).width" />
      </div>
      <div class="number-width">
        <AInput type="number" size="small" v-model:value.number="asListField(scope.item).maxWidth" />
      </div>

      <div class="checkbox-width">
        <ACheckbox v-model:checked="asListField(scope.item).isOneLine" />
      </div>

      <div class="checkbox-width">
        <ACheckbox v-model:checked="asListField(scope.item).sortable" />
      </div>
      <div class="checkbox-width">
        <ACheckbox v-model:checked="asListField(scope.item).canDropdownFilter" />
      </div>
    </template>

    <template v-slot:config-panel>

      <AForm :label-col="{ style: { width: '120px' } }">
        <AFormItem label="绑定的表单">{{ getFormConfig() }}
          <AButton size="small" @click="isShowListModal = true">选择表单</AButton>
        </AFormItem>

        <AFormItem label="分页参数">
          <ARadioGroup v-model:value="cfg.page">
            <ARadio :value="0">不分页</ARadio><span
              title="不分页则一次性查询所有数据，适合数据量较少的列表">ⓘ</span>&nbsp;
            <ARadio :value="1">start/limit</ARadio>
            <ARadio :value="2">pageNo/pageSize</ARadio>
          </ARadioGroup>
        </AFormItem>

        <fieldset class="hr">
          <legend>API 接口</legend>
        </fieldset>

        <AFormItem label="API 接口">
          <AInput v-model:value="cfg.dataBinding.url" placeholder="API 接口，{project_prefix} 表示项目前缀" style="width:70%" />
        </AFormItem>

        <AModal v-model:open="isShowListModal" title="选择表单" width="min(800px, 95vw)">
          <FastiViewTable :pickup="true" widget-name="表单配置" :list-api-url="formListApi" @on-select="onFormSelected"
            :columns-def="formSelectorCols" />
        <template #footer><AButton type="primary" @click="isShowListModal = false">关闭</AButton></template>
    </AModal>

      </AForm>
    </template>

    <template v-slot:live-perview>
      <ListLoader :allow-scripts="allowScripts" :key="configVersion" ref="LivePerview" :show-search="false" :modal-info="false" />
    </template>

    <AModal v-model:open="isShowPerview" title="预览" width="min(1200px, 95vw)">
      <ListLoader :allow-scripts="allowScripts" ref="preview" />
    <template #footer><AButton type="primary" @click="isShowPerview = false">关闭</AButton></template>
    </AModal>

    <template v-slot:more-attrib="scope">
      <MoreAttrib :row="scope.row" />
    </template>
  </ConfigTable>
</template>

<script setup lang="ts">
import { Input as AInput, Select as ASelect, SelectOption as ASelectOption, Checkbox as ACheckbox, Form as AForm, FormItem as AFormItem, Button as AButton, RadioGroup as ARadioGroup, Radio as ARadio, Modal as AModal, message as Message } from "ant-design-vue";
import type { ConfigurableWidgetPO, CheckableDataBaseColumnMeta, SelectedTable } from "../../types/form-widget";


import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, watchPostEffect, type ComputedRef, type Ref } from "vue";
import { useRoute } from "vue-router";

import { requestResponse } from "../../api/http";
import { runtimeConfig } from "../../config/runtime";
import type { ListFactory_ListConfig_New, TableColumn } from "../../types/list-widget";
import ConfigTable, { type ConfigField } from "../common/config-table.vue";
import FastiViewTable from "../common/FastiViewTable.vue";
import ListLoader from "./list-loader.vue";
import MoreAttrib from "./list-more-attrib.vue";

const props = defineProps({
  allowScripts: Boolean,
  apiRoot: String, // 原有的接口前缀参数
  api: String, // 原有的接口地址参数
  initId: Number, // 编辑时使用的配置 ID
  initialConfigId: Number, // 新建时用于填充初始配置的记录 ID
});

const route: ReturnType<typeof useRoute> = useRoute();
const configApi: ComputedRef<string> = computed(() => `${runtimeConfig.adminApiRoot}/common_api/ds_widget_config`);
const formListApi: ComputedRef<string> = computed(() => `${configApi.value}/page_no?q_type=FORM`);
const configTable = useTemplateRef<InstanceType<typeof ConfigTable>>("configTable"); // 新增字段后滚动到表格底部
const livePreview = useTemplateRef<InstanceType<typeof ListLoader>>("LivePerview"); // 实时预览组件
const preview = useTemplateRef<InstanceType<typeof ListLoader>>("preview"); // 弹窗预览组件
const id: Ref<number | null> = ref(null); // 当前列表配置 ID
const configVersion: Ref<number> = ref(0); // 区分不同配置的加载请求和实时预览
const name: Ref<string> = ref(""); // 当前列表说明
const cfg: Ref<ListFactory_ListConfig_New> = ref(newListConfig()); // 正在编辑的列表配置
const editIndex: Ref<number> = ref(-1); // 正在新增的字段下标
const isShowListModal: Ref<boolean> = ref(false); // 是否显示表单选择弹窗
const isShowPerview: Ref<boolean> = ref(false); // 是否显示列表预览弹窗

const formSelectorCols = [
  { key: "id", title: "#", width: 60 },
  { key: "name", title: "名称", minWidth: 80 },
  { key: "tableName", title: "表名", minWidth: 70 },
  { key: "apiUrl", title: "接口地址", minWidth: 260, ellipsis: true, tooltip: true },
  { title: "选择", minWidth: 50, slot: "action" },
];

onMounted(() => switchConfig(route.query.id ?? props.initId, true));
onBeforeUnmount(() => configVersion.value++);
watch(() => route.query.id, value => switchConfig(value));

watchPostEffect(() => {
  if (livePreview.value)
    livePreview.value.cfg = cfg.value;

  if (isShowPerview.value && preview.value)
    preview.value.cfg = cfg.value;
});

function newListConfig(): ListFactory_ListConfig_New {
  return { dataBinding: { url: "" }, page: 1, fields: [] };
}

function switchConfig(value: unknown, loadTemplate = false): void {
  const nextId: number = typeof value === "string" || typeof value === "number" ? Number(value) : 0;
  configVersion.value++;
  id.value = Number.isSafeInteger(nextId) && nextId !== 0 ? nextId : null;
  name.value = "";
  cfg.value = newListConfig();
  editIndex.value = -1;
  isShowPerview.value = false;

  const configId: number | undefined = id.value ?? (loadTemplate ? props.initialConfigId : undefined);

  if (configId)
    void loadConfig(configId);
}

async function loadConfig(configId: number): Promise<void> {
  const version: number = configVersion.value;

  try {
    const response = await requestResponse<{ name: string; config: ListFactory_ListConfig_New } | null>(`${configApi.value}/${configId}`);

    if (version !== configVersion.value)
      return;

    if (!response.data) {
      Message.warning(response.message || "获取配置失败");
      return;
    }

    name.value = response.data.name;
    cfg.value = response.data.config;
  } catch (error: unknown) {
    if (version === configVersion.value)
      Message.error(error instanceof Error ? error.message : "请求失败");
  }
}

async function saveOrUpdate(): Promise<void> {
  if (!name.value) {
    Message.error("保存失败。请输入名称");

    return;
  }

  const version: number = configVersion.value;
  const isEditing: boolean = Boolean(id.value);
  const body: ConfigurableWidgetPO = { name: name.value, config: JSON.stringify(cfg.value, null, 1), type: "LIST" };

  if (id.value)
    body.id = id.value;

  try {
    const response = await requestResponse<{ newlyId: number }>(configApi.value, {
      method: isEditing ? "PUT" : "POST",
      body,
    });

    if (!response.status) {
      Message.warning(response.message || "保存失败");
      return;
    }

    if (!isEditing && version === configVersion.value)
      id.value = response.data.newlyId;

    Message.success(isEditing ? "修改成功" : "创建成功");
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "请求失败");
  }
}

async function addRow(): Promise<void> {
  cfg.value.fields.push({ isShow: true, title: "", align: "center", key: "", render: "raw" });
  editIndex.value = cfg.value.fields.length - 1;
  await nextTick();
  const container = configTable.value?.$el.querySelector(".content-panel");

  if (container)
    container.scrollTop = container.scrollHeight;
}

function saveAddRow(): void {
  const field: TableColumn | undefined = cfg.value.fields[editIndex.value];

  if (!field?.key || !field.title) {
    Message.error("请填写完整内容");
    return;
  }

  editIndex.value = -1;
}

function cancelAddRow(): void {
  if (editIndex.value === -1)
    return;

  cfg.value.fields.splice(editIndex.value, 1);
  editIndex.value = -1;
}

function asListField(field: ConfigField): TableColumn {
  return field as TableColumn;
}

function syncData(fields: ConfigField[]): void {
  if (editIndex.value !== -1)
    editIndex.value = fields.indexOf(cfg.value.fields[editIndex.value]);

  cfg.value.fields = fields as TableColumn[];
}

function fieldsToCfg(selected: SelectedTable | null): void {
  if (!selected?.fields?.length) {
    Message.warning("未选择任何字段");
    return;
  }

  const fields: TableColumn[] = [];
  selected.fields.forEach(item => fields2Cfg(item, fields));
  cfg.value.fields = fields;
  editIndex.value = -1;

  if (selected.comment)
    name.value = selected.comment;
}

function getFormConfig(): string {
  return cfg.value.bindingFormId ? `#${cfg.value.bindingFormId} ${cfg.value.bindingFormName || ""}` : "未绑定";
}

function onFormSelected(row: unknown): void {
  if (!row || typeof row !== "object" || !("id" in row) || !("name" in row))
    return;

  if (typeof row.name !== "string" || (typeof row.id !== "number" && typeof row.id !== "string"))
    return;

  const formId: number = Number(row.id);

  if (!Number.isSafeInteger(formId) || formId <= 0)
    return;

  isShowListModal.value = false;
  cfg.value.bindingFormId = formId;
  cfg.value.bindingFormName = row.name;
}

function perview(): void {
  isShowPerview.value = true;
}

/**
 * 智能识别
 * 针对不同的字段类型，决定不同的列配置
 * 都是一些常见的、约定成俗的配置
 *
 * @param item 来自数据库的元数据
 * @param tableColumnData 最后 item 加入到这数组中
 */
function fields2Cfg(item: CheckableDataBaseColumnMeta, tableColumnData: TableColumn[]): void {
  let col: TableColumn = {
    isShow: true,
    key: toCamelCase(item.name), // 下划线转驼峰
    title: item.comment || item.name,
    align: 'center'
  };

  let type: string = item.type.toLowerCase();
  console.log('----------------', type);

  if (type.indexOf('text') != -1) {
    col.minWidth = 180;
    col.isOneLine = true;
  }

  if (type.indexOf('datetime') != -1)
    col.render = 'short_date';

  let name: string = item.name.toLowerCase();

  if (name.indexOf('email') != -1)
    col.render = 'email';

  if (name.indexOf('url') != -1)
    col.render = 'link';

  if (name.indexOf('thumb') != -1 || name.indexOf('avatar') != -1)
    col.render = 'thumb';

  // 名称
  switch (name) {
    case 'id':
      col.title = '#id';
      col.width = 60;
      break;
    case 'name':
      col.title = '名称';
      col.minWidth = 120;
      col.isOneLine = true;
      break;
    case 'content':
    case 'desc':
      col.title = '简介';
      col.minWidth = 180;
      col.isOneLine = true;
      break;
    case 'stat':
      col.title = '状态';
      col.width = 100;
      break;
    case 'createDate':
    case 'created_at':
      col.title = '创建日期';
      col.width = 160;
      break;
    case 'updateDate':
    case 'updated_at':
      col.title = '修改日期';
      col.width = 160;
  }

  tableColumnData.push(col);
}

/**
 * 从驼峰转换为下划线
 * @param str
 */
function toCamelCase(str: string): string {
  return str.toLowerCase().replace(/_+([a-z0-9])/g, (_, char) => char.toUpperCase());
}
</script>

<style lang="less" scoped>
fieldset.hr {
  border: none;
  width: 90%;
  margin: 0 auto;
  border-top: 1px solid lightgray;

  legend {
    text-align: center;
    padding: 10px;
  }
}

fieldset.panel {
  margin-top: 20px;
  border: 1px solid lightgray;
  padding: 10px 20px;

  legend {
    text-align: center;
    letter-spacing: 5px;
  }
}

.list-factory {
  margin: 10px auto;

  .center input {
    text-align: center;
  }
}

li {
  .render {
    width: 120px;
  }

  .align {
    width: 90px;
  }
}

ul.custom {
  width: 380px;
  max-height: 400px;
  // margin: 30px 0;
  border: 1px solid lightgray;
  overflow-x: auto;

  li {
    list-style: none;
    padding: 3px;

    &:hover {
      color: black;

      .isChecked {
        a {
          display: inline;
        }
      }
    }

    &>div {
      display: inline-block;
      width: 33%;
      text-align: center;

      input {
        border: none;
        text-align: center;
        width: 90%;
        background-color: transparent;
        outline: none;
      }
    }

    &:nth-child(odd) {
      background-color: #f0f0f0;
    }

    .action a {
      // display: none;
      color: red;
    }
  }

  &.disabled {
    filter: grayscale(1) opacity(0.4);
  }
}
</style>
