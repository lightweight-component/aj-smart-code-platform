<template>
  <div>
    <FastiViewTable widget-name="列表定义" :list-api-url="getListApiUrl()" :api-url="getApiUrl()" :columns-def="columns"
      show-create @create="onCreate" @edit="onEdit">
      <template v-slot:list_action="item">
        <template v-if="!mockListManagement">
          <a @click="openDemo(item.item)">预览</a>
          <Divider type="vertical" />
        </template>
      </template>

      <!-- <template v-slot:toolbar>
        <div style="float:left;margin-right:10px;">
          <h2>Scoped slot with props</h2>
          <a>管理项目</a>
        </div>
      </template> -->
    </FastiViewTable>

    <Modal v-model="isShowPreview" title="预览" width="1300" ok-text="关闭" cancel-text="">
      <ListLoader ref="listDefDemo" />
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, useTemplateRef, type Ref } from "vue";
import { useRouter } from "vue-router";
import { runtimeConfig } from '../../config/runtime';
import { dateFormat } from '../common/utils';
import List from '../common/common-ui';
import FastiViewTable from "../common/FastiViewTable.vue";
import ListLoader from "./list-loader.vue";

defineOptions({ name: "ListMgr" });

const router: ReturnType<typeof useRouter> = useRouter();
const listDefDemo = useTemplateRef<InstanceType<typeof ListLoader>>("listDefDemo"); // 预览组件的模板引用
const isShowPreview: Ref<boolean> = ref(false); // 是否显示预览弹窗
const mockListManagement: boolean = import.meta.env.DEV && import.meta.env.VITE_MOCK_LIST_MANAGEMENT === "true";
const columns = [
  List.id,
  {
    title: "列表名称",
    key: "name",
    minWidth: 130,
    ellipsis: true,
    tooltip: true,
  },
  {
    title: "关联表单",
    render(h: Function, params: any): string {
      return params.row.config.bindingFormName;
    },
    width: 180,
    ellipsis: true,
  },
  {
    title: "接口地址",
    minWidth: 250,
    render: (h: Function, params: any) => params.row.config.dataBinding.url,
    ellipsis: true,
    tooltip: true,
  },
  {
    title: "修改日期",
    width: 160,
    align: "center",
    render: (h: Function, params: any) => dateFormat(params.row.updateDate),
  },
  List.createDate,
  List.status,
  { title: "操作", slot: "action", align: "center", width: 260 },
];

function getListApiUrl(): string {
  return getApiUrl() + "/page_no?q_type=LIST";
}

function getApiUrl(): string {
  return runtimeConfig.adminApiRoot + "/common_api/ds_widget_config";
}

function openDemo(item: { id: number }): void {
  if (!listDefDemo.value)
    return;

  listDefDemo.value.colDefId = item.id;
  isShowPreview.value = true;
}

function onCreate(): void {
  void router.push({ path: "/list-info" });
}

function onEdit(id: number): void {
  void router.push({ path: "/list-info", query: { id } });
}
</script>
