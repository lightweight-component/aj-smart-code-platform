<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";
import { ElConfigProvider } from "element-plus";
import zhCn from "element-plus/es/locale/lang/zh-cn";
import ListLoader from "./components/list/list-loader.vue";

const table = useTemplateRef("table");
onMounted(() => {
  const loader = table.value!;
  loader.renderConfig({
    page: 2, dataBinding: { url: "" },
    fields: [
      { key: "id", title: "编号", isShow: true, width: 90 },
      { key: "name", title: "商品名称", isShow: true, minWidth: 180, isOneLine: true },
      { key: "price", title: "单价", isShow: true, render: "rmb_price", align: "right", useGrouping: true },
      { key: "stock", title: "库存", isShow: true, align: "right", sortable: true },
      { key: "status", title: "销售状态", isShow: true, align: "center", render: "render", isBorder: true,
        customRenderKV: [{ value: 1, name: "在售", color: "#087d63" }, { value: 0, name: "已下架", color: "#737986" }] },
    ],
  });
  loader.list.data = [
    { id: 101, name: "机械键盘", price: 35900, stock: 28, status: 1 },
    { id: 102, name: "无线鼠标", price: 12990, stock: 51, status: 1 },
    { id: 103, name: "显示器", price: 159900, stock: 0, status: 0 },
  ];
  loader.list.total = loader.list.data.length;
});
</script>

<template>
  <ElConfigProvider :locale="zhCn">
    <main>
      <h1>商品列表</h1>
      <ListLoader ref="table" :show-search="false" :default-action="false" show-export-cvs-btn>
        <template #toolbar>本地示例</template>
      </ListLoader>
    </main>
  </ElConfigProvider>
</template>

<style>
body { background: #f5f7fa; color: #243447; font-family: system-ui, sans-serif; }
main { margin: 5vh auto; max-width: 1080px; padding: 0 16px; }
h1 { font-size: 24px; }
</style>