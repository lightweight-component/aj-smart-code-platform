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
      <!--       <div class="checkbox-width">可搜索</div> -->
      <div class="checkbox-width">可排序</div>
      <div class="checkbox-width">下拉筛选</div>
    </template>

    <template v-slot:table-fields="scope">
      <div class="input-width"><Input type="text" size="small" v-model="asListField(scope.item).key" /></div>
      <div class="input-width"><Input type="text" size="small" v-model="asListField(scope.item).title" /></div>

      <div class="input-width">
        <Select size="small" v-model="asListField(scope.item).render" transfer>
          <Option value="raw">原文输出</Option>
          <Option value="link">链接</Option>
          <Option value="link_http">显示地址的链接</Option>
          <Option value="email">电子邮件</Option>
          <Option value="thumb">缩略图</Option>
          <Option value="date">日期（不含时间）</Option>
          <Option value="long_date">长日期</Option>
          <Option value="short_date">短日期</Option>
          <Option value="sex">性别</Option>
          <Option value="stat">实体状态</Option>
          <Option value="boolean_value">是否属性</Option>
          <Option value="price">价格</Option>
          <Option value="rmb_price">人民币价格</Option>
          <Option value="render">自定义渲染函数</Option>
          <Option value="clk_event">自定义点击事件</Option>
        </Select>
      </div>

      <div class="align">
        <Select size="small" v-model="asListField(scope.item).align" transfer>
          <Option value="left">居左</Option>
          <Option value="center">居中</Option>
          <Option value="right">居右</Option>
        </Select>
      </div>

      <div class="number-width">
        <Input type="number" size="small" v-model="asListField(scope.item).minWidth" style="margin:0 auto" />
      </div>
      <div class="number-width">
        <Input type="number" size="small" v-model="asListField(scope.item).width" />
      </div>
      <div class="number-width">
        <Input type="number" size="small" v-model="asListField(scope.item).maxWidth" />
      </div>

      <div class="checkbox-width">
        <Checkbox v-model="asListField(scope.item).isOneLine" />
      </div>
      <!--       <div class="checkbox-width">
        <Checkbox v-model="asListField(scope.item).canSearch" />
      </div> -->
      <div class="checkbox-width">
        <Checkbox v-model="asListField(scope.item).sortable" />
      </div>
      <div class="checkbox-width">
        <Checkbox v-model="asListField(scope.item).canDropdownFilter" />
      </div>
    </template>

    <!--     <Modal v-model="isShowFormDesigner" width="1300" title="表单设计器">
      <FormDesigner :init-config-data="formConfigData()"></FormDesigner>
    </Modal> -->

    <template v-slot:config-panel>
      <!-- 详细配置 -->
      <Form :label-width="120" label-colon>
        <FormItem label="绑定的表单">{{ getFormConfig() }}
          <Button size="small" @click="isShowListModal = true">选择表单</Button>
        </FormItem>

        <FormItem label="分页参数">
          <RadioGroup v-model="cfg.page">
            <Radio :label="0">不分页</Radio><i class="ivu-icon ivu-icon-ios-help-circle-outline"
              title="不分页则一次性查询所有数据，适合数据量较少的列表" />&nbsp;
            <Radio :label="1">start/limit</Radio>
            <Radio :label="2">pageNo/pageSize</Radio>
          </RadioGroup>
        </FormItem>

        <fieldset class="hr">
          <legend>API 接口</legend>
        </fieldset>

        <FormItem label="API 接口">
          <Input v-model="cfg.dataBinding.url" placeholder="API 接口，{project_prefix} 表示项目前缀" style="width:70%" />
        </FormItem>

        <!-- 选择哪张表单绑定 -->
        <Modal v-model="isShowListModal" title="选择表单" ok-text="关闭" cancel-text="" width="800">
          <FastiViewTable :pickup="true" widget-name="表单配置" :list-api-url="formListApi" @on-select="onFormSelected"
            :columns-def="formSelectorCols" />
        </Modal>

        <!-- <FormLoader ref="FormPerviewLoader" /> -->
      </Form>
    </template>

    <template v-slot:live-perview>
      <ListLoader :key="configVersion" ref="LivePerview" :show-search="false" :modal-info="false" />
    </template>

    <Modal v-model="isShowPerview" title="预览" width="1200" ok-text="关闭" cancel-text="">
      <ListLoader ref="preview" />
    </Modal>

    <template v-slot:more-attrib="scope">
      <MoreAttrib :row="scope.row" />
    </template>
  </ConfigTable>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch, watchPostEffect, type ComputedRef, type Ref } from "vue";
import { useRoute } from "vue-router";
import { Message } from "view-ui-plus";
import { requestResponse } from "../../api/http";
import { runtimeConfig } from "../../config/runtime";
import type { ListFactory_ListConfig_New, TableColumn } from "../../types/list-widget";
import ConfigTable, { type ConfigField } from "../common/config-table.vue";
import FastiViewTable from "../common/FastiViewTable.vue";
import ListLoader from "./list-loader.vue";
import MoreAttrib from "./list-more-attrib.vue";

const props = defineProps({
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
