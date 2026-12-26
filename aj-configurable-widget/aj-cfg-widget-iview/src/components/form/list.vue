<template>
  <div>
    <FastiViewTable widget-name="表单定义" :list-api-url="getListApiUrl()" :api-url="getApiUrl()" :columns-def="columns"
      show-create @create="onCreate" @edit="onEdit">
      <template v-if="!mockManagement" v-slot:list_action="item">
        <a @click="openDemo(item.item)">预览</a>
        <Divider type="vertical" />
      </template>
    </FastiViewTable>

    <Modal v-model="isShowPreview" title="预览" width="1200" ok-text="关闭" cancel-text="">
      <FormLoader ref="previewloader" :is-show-info-btn="true" />
    </Modal>
  </div>
</template>

<script setup lang="ts">
import { ref, useTemplateRef, type Ref } from "vue";
import { useRouter } from "vue-router";
import { runtimeConfig } from '../../config/runtime';
import { dateFormat } from '../common/utils';
import List from "../common/common-ui";
import FormLoader from "./form-loader.vue";
import FastiViewTable from "../common/FastiViewTable.vue";

defineOptions({ name: "FormMgr" });

const router: ReturnType<typeof useRouter> = useRouter();
const previewloader = useTemplateRef<InstanceType<typeof FormLoader>>("previewloader"); // 预览组件的模板引用
const isShowPreview: Ref<boolean> = ref(false); // 是否显示预览弹窗
const mockManagement: boolean = import.meta.env.DEV && import.meta.env.VITE_MOCK_LIST_MANAGEMENT === "true";
const columns = [
  List.id,
  {
    title: "表单名称",
    key: "name",
    minWidth: 130,
    ellipsis: true,
    tooltip: true,
  },
  {
    title: "关联数据库",
    render(h: Function, params: any) {
      if (params.row.datasourceName)
        return h("span", params.row.datasourceName + "/" + params.row.tableName);
      else
        return h("span", params.row.tableName);
    },
    width: 280,
    ellipsis: true,
  },
  {
    title: "接口地址",
    minWidth: 250,
    render: (h: Function, params: any) => params.row.config.infoApi,
    ellipsis: true,
    tooltip: true,
  },
  {
    title: "修改日期",
    width: 160,
    align: "center",
    render(h: Function, params: any) {
      return h("div", dateFormat(params.row.updateDate, "yyyy-MM-dd hh:mm"));
    },
  },
  List.createDate,
  List.status,
  { title: "操作", slot: "action", align: "center", width: 260 },
];

function getListApiUrl(): string {
  return getApiUrl() + "/page_no?q_type=FORM";
}

function getApiUrl(): string {
  return runtimeConfig.adminApiRoot + "/common_api/ds_widget_config";
}

function openDemo(item: { id: number }): void {
  if (!previewloader.value)
    return;

  previewloader.value.formId = item.id;
  previewloader.value.load();
  isShowPreview.value = true;
}

function onCreate(): void {
  void router.push({ path: "/form-info" });
}

function onEdit(id: number): void {
  void router.push({ path: "/form-info", query: { id } });
}
</script>
