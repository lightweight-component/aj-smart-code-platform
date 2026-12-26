<template>
  <div>
    <!-- 搜索表单 -->
    <div style="margin:10px 0 30px;" v-if="searchFields && searchFields.length">
      <span style="float:right;margin-top:10px;">
        <Button type="primary" @click="search()">查询</Button>
        <Button style="margin-left:10px" @click="search(true)">重置</Button>
      </span>

      <span v-for="(item, index) in searchFields" :key="index">
        <DatePicker value-format="YYYY-MM-DD" v-if="item.type == 'date'" type="date" class="searchFieldInput" :placeholder="item.field"
          v-model="list.search[item.name]" :name="item.name" />
        <Input v-else class="searchFieldInput" :placeholder="'请输入' + item.field + '关键字'"
          v-model="list.search[item.name]" :name="item.name" />
      </span>
    </div>

    <!-- 功能按钮 -->
    <div v-if="cfg.toolbarButtons?.length">
      <Button v-for="(item,index) in cfg.toolbarButtons" :key="index" @click="btnClk(item.event)">{{ item.text }}</Button>
      <Button @click="getData">刷新</Button>
    </div>
    <ElTable :data="list.data" v-loading="list.loading">
      <ElTableColumn v-for="(column,i) in col" :key="i" :prop="column.key" :label="column.title" :width="column.width"
        :min-width="column.minWidth" :align="column.align" :sortable="column.sortable" :class-name="column.className" :show-overflow-tooltip="column.ellipsis">
        <template #default="{row,$index:index}">
          <template v-if="column.slot === 'action'">
        <span v-for="(item, _index) in cfg.actionButtons" :key="_index">
          <a @click="btnClk(item.event, row, index)">{{ item.text }}</a>
          <Divider v-if="_index != ((cfg.actionButtons?.length ?? 0) - 1)" direction="vertical" />
        </span>
          </template>
          <Cell v-else-if="column.render && index >= 0" :column="column" :row="row" :index="index" />
          <template v-else>{{ row[column.key] }}</template>
        </template>
      </ElTableColumn>
    </ElTable>
    <ElPagination v-if="cfg.isPage" :total="list.total" v-model:current-page="list.pageNo" :page-size="list.pageSize" layout="total,sizes,prev,pager,next" @size-change="resize" />
    <Dialog v-model="isShowForm" :title="form.title" width="1100px">
      <FromRenderer ref="FromRenderer" :cfg="form.cfg" :status="form.status" />
      <template #footer><Button @click="isShowForm = false">取消</Button><Button type="primary" @click="formSave">保存</Button></template>
    </Dialog>
  </div>
</template>

<script lang="ts">
import { defineComponent, getCurrentInstance, reactive, ref, watch, type ComponentPublicInstance, type PropType, type Ref } from "vue";
import type { FormFactory_Config, FormFactory_ItemConfig } from "../../types/form-widget";
import type { iViewTableColumn } from "../../types/list-widget";
import { ElMessage as Message, ElMessageBox, ElDialog as Dialog, ElButton as Button, ElDatePicker as DatePicker, ElInput as Input, ElDivider as Divider, ElTable, ElTableColumn, ElPagination, vLoading } from "element-plus";
import { h } from "vue";
function Cell({ column, row, index }: {column: iViewTableColumn; row: ListRow; index: number}) {
  return column.render?.(h, {row, column, index});
}
const Modal = {
  confirm({title, content, okText, onOk}: {title: string; content: string; okText?: string; onOk(): Promise<void>}) {
    void ElMessageBox.confirm(content, title, {confirmButtonText: okText || "确定", cancelButtonText: "取消"}).then(onOk, () => {});
  },
};
import { requestResponse } from "../../api/http";
import { runtimeConfig } from "../../config/runtime";
import FromRenderer from "../form/renderer/form-factory-renderer.vue";

export interface LegacyListConfig {
  isPage?: boolean;
  dataBinding?: ListDataBinding;
  toolbarButtons?: ListButton[];
  actionButtons?: ListButton[];
  bindingForm?: { id: number };
}

export interface ListDataBinding {
  url?: string;
  baseParams?: string;
  beforeRequest?: string;
}

export interface ListButton {
  text: string;
  event: string;
}

export interface SearchField {
  type?: string;
  field: string;
  name: string;
}

export interface ListRow {
  id?: number;
  name?: string;
}

export interface FormRendererRef {
  data: Record<string, unknown>;
}

const API_ROOT_PREFIX: string = "{API_ROOT_PREFIX}";

export default defineComponent({
  components: { FromRenderer, Button, Input, DatePicker, Divider, Dialog, ElTable, ElTableColumn, ElPagination, Cell },
  directives: { loading: vLoading },
  props: {
    allowScripts: Boolean,
    col: { type: Array as PropType<iViewTableColumn[]>, required: true }, // 已转换的表格列
    cfg: { type: Object as PropType<LegacyListConfig>, required: true }, // 列表配置
    initTableData: { type: Array as PropType<ListRow[]>, required: true }, // 初始表格数据
    searchFields: { type: Array as PropType<SearchField[]>, required: false }, // 搜索栏字段
    apiRoot: String, // 打开绑定表单时使用的接口前缀
  },
  setup(props) {
    const instance: ComponentPublicInstance | null | undefined = getCurrentInstance()?.proxy; // 供旧配置脚本使用的组件实例
    const FromRenderer: Ref<FormRendererRef | null> = ref(null); // 弹窗中的表单渲染器
    const isShowForm: Ref<boolean> = ref(false); // 是否打开表单弹窗
    const tableData: Ref<unknown[]> = ref(props.initTableData); // 供旧脚本访问的初始数据
    const list = reactive({
      columns: [] as unknown[], // 供旧脚本访问的列状态
      data: props.initTableData,
      total: 0,
      pageNo: 1,
      pageSize: 10,
      loading: false,
      search: { name: "" } as Record<string, string>,
    });
    const form = reactive({
      title: "",
      status: 1, // 0=查看，1=新增，2=修改
      cfg: {} as Partial<FormFactory_Config>,
      fields: [] as FormFactory_ItemConfig[],
    });

    watch(() => list.pageNo, getData);

    async function getData(): Promise<void> {
      list.loading = true;
      try {
        const params: Record<string, unknown> = { pageNo: list.pageNo, pageSize: list.pageSize };
        for (const [key,value] of Object.entries(list.search)) {
          if (value) params[key] = value;
        }

        const request = prepareRequest(props.cfg.dataBinding, params, instance, props.allowScripts);
        list.data = [];
        if (!request)
          return;

        const response = await requestResponse<{ rows: ListRow[]; total: number }>(request.url, { params: request.params });
        if (response.status) {
          list.data = response.data.rows;
          list.total = response.data.total;
        } else
          Message.warning(response.message || "获取列表失败");
      } catch (error: unknown) {
        Message.error(error instanceof Error ? error.message : "请求失败");
      } finally {
        list.loading = false;
      }
    }

    function viewEntity(row: ListRow, rowId: number): void {
      void _openForm(row, rowId, 0);
    }

    function createEntity(): void {
      if (FromRenderer.value)
        FromRenderer.value.data = {};

      void _openForm(null, undefined, 1);
    }

    function editEntity(row: ListRow, rowId: number): void {
      void _openForm(row, rowId, 2);
    }

    function delEntity(url: string, text: string): void {
      Modal.confirm({
        title: "确认删除",
        content: "是否删除" + text + "？",
        onOk: async () => {
          try {
            const response = await requestResponse(url, { method: "DELETE" });
            if (response.status) {
              Message.success("删除成功");
              void getData();
            } else
              Message.error(response.message || "删除失败");
          } catch (error: unknown) {
            Message.error(error instanceof Error ? error.message : "请求失败");
          }
        },
      });
    }

    function _openCreateFormFull(formId: number, name: string): void {
      location.hash = `#/form?formId=${formId}&title=${name}`;
    }

    function _openEditFormFull(formId: number, name: string, entityId: number): void {
      location.hash = `#/form?formId=${formId}&title=${name}&entityId=${entityId}`;
    }

    async function _openForm(row: ListRow | null, _rowId?: number, formMode = 1): Promise<void> {
      const ancestor = instance?.$parent?.$parent?.$parent as (ComponentPublicInstance & { apiRoot?: string }) | undefined;
      const apiRoot: string | undefined = props.apiRoot || ancestor?.apiRoot;
      if (!apiRoot) {
        alert("无法获取根目录");
        return;
      }

      const formCfgId: number | undefined = props.cfg.bindingForm?.id;
      if (!formCfgId) {
        alert("未绑定表单，无法打开");
        return;
      }

      if (formMode === 0)
        form.title = `查看 ${row?.name}`;
      else if (formMode === 1)
        form.title = "新建";
      else if (formMode === 2)
        form.title = `编辑 ${row?.name}`;

      try {
        const response = await requestResponse<{ config: FormFactory_Config }>(`${apiRoot}/common_api/widget_config/${formCfgId}`);
        if (response.status) {
          form.cfg = response.data.config;
          form.fields = response.data.config.fields;
          form.status = formMode;
          isShowForm.value = true;
        } else
          Message.error("未有任何配置");
      } catch (error: unknown) {
        Message.error(error instanceof Error ? error.message : "请求失败");
      }
    }

    function _delete(row: ListRow, api: string): void {
      Modal.confirm({
        title: "删除实体",
        content: `确定删除 ${row.name || "记录"} #${row.id}？`,
        onOk: async () => {
          try {
            const response = await requestResponse(`${api}/${row.id}`, { method: "DELETE" });
            if (response.status) {
              Message.info("删除成功");
              void getData();
            } else
              Message.warning(response.message || "删除失败");
          } catch (error: unknown) {
            Message.error(error instanceof Error ? error.message : "请求失败");
          }
        },
        okText: "删除",
      });
    }

    function search(reset = false) {
      if (reset) list.search = { name: "" };
      if (list.pageNo === 1) void getData();
      else list.pageNo = 1;
    }

    function resize(size: number) {
      list.pageSize = size;
      search();
    }

    function formSave(): void {
      // 原版旧渲染器只关闭弹窗，持久化由 FormLoader 处理。
      isShowForm.value = false;
    }

    function btnClk(js: string, entity?: object, index?: number): void {
      if (!props.allowScripts) return;
      runButtonScript.call(instance, js, entity, index);
    }

    return {
      FromRenderer, isShowForm, tableData, list, form, search, resize, getData, viewEntity, createEntity,
      editEntity, delEntity, _openCreateFormFull, _openEditFormFull, _openForm, _delete, formSave, btnClk,
    };
  },
});

function runButtonScript(this: ComponentPublicInstance | null | undefined, js: string, entity?: object, index?: number): void {
  if (entity) {
    const handler = new Function("row", "index", js);
    handler.call(this, entity, index);
  } else
    new Function(js).call(this);
}

function prepareRequest(
  dataBinding: ListDataBinding | undefined,
  params: Record<string, unknown>,
  instance: ComponentPublicInstance | null | undefined,
  allowScripts: boolean,
): { url: string; params: Record<string, unknown> } | null {
  if (!dataBinding) {
    alert("未有数据绑定！");
    return null;
  }

  if (!dataBinding.url) {
    alert("未有 API 地址接口");
    return null;
  }

  const url: string = dataBinding.url.replace(API_ROOT_PREFIX, runtimeConfig.adminApiRoot);
  if (dataBinding.baseParams)
    Object.assign(params, JSON.parse(dataBinding.baseParams));

  if (allowScripts && dataBinding.beforeRequest) {
    const before = new Function("params", dataBinding.beforeRequest);
    before.call(instance, params);
  }

  return { url, params };
}
</script>

<style scoped>
.searchFieldInput {
  width: 240px;
  margin: 10px 10px 0px 0;
}
</style>
