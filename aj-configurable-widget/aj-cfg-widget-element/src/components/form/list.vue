<template>
  <div>
    <FastiViewTable widget-name="表单定义" :list-api-url="getListApiUrl()" :api-url="getApiUrl()" :columns-def="columns"
      show-create @create="onCreate" @edit="onEdit">
      <template v-slot:list_action="item">
        <ElButton link type="primary" @click="openDemo(item.item.id)">预览</ElButton>
        <ElDivider direction="vertical" />
      </template>
    </FastiViewTable>

    <ElDialog append-to-body destroy-on-close v-model="isShowPreview" title="预览" width="min(1200px, 95vw)">
      <FormLoader :use-route-id="false" ref="previewloader" :is-show-info-btn="true" />
    <template #footer><ElButton type="primary" @click="isShowPreview = false">关闭</ElButton></template>
    </ElDialog>
  </div>
</template>

<script setup lang="ts">
import { ElDivider, ElDialog, ElButton } from "element-plus";

import { provide, nextTick, ref, useTemplateRef, type Ref } from "vue";
import { useRouter } from "vue-router";
import { runtimeConfig } from '../../config/runtime';
import { dateFormat } from '../common/utils';
import List from "../common/common-ui";
import { closeFormKey } from "./form-context";
import FormLoader from "./form-loader.vue";
import FastiViewTable from "../common/FastiViewTable.vue";

defineOptions({ name: "FormMgr" });

const router: ReturnType<typeof useRouter> = useRouter();
const previewloader = useTemplateRef<InstanceType<typeof FormLoader>>("previewloader"); // 预览组件的模板引用
const isShowPreview: Ref<boolean> = ref(false); // 是否显示预览弹窗
provide(closeFormKey, () => { isShowPreview.value = false; });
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

async function openDemo(id: number): Promise<void> {
  isShowPreview.value = true;
  await nextTick();
  if (!previewloader.value)
    return;

  previewloader.value.formId = id;
  previewloader.value.load();
}

function onCreate(): void {
  void router.push({ path: "/form-info" });
}

function onEdit(id: number): void {
  void router.push({ path: "/form-info", query: { id } });
}
</script>
