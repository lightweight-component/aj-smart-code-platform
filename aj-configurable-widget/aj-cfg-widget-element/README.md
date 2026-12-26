# @ajax-js/configurable-widget-element

运行 `npm run dev` 查看本地商品表格。运行 `npm test` 执行测试，`npm run build:lib` 生成组件库。

## 使用 ListLoader

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ListLoader } from "@ajax-js/configurable-widget-element";
import "element-plus/dist/index.css";
import "@ajax-js/configurable-widget-element/style.css";

const list = ref<InstanceType<typeof ListLoader>>();
</script>

<template>
  <ListLoader ref="list" :id="13" show-create-btn show-export-cvs-btn
    create-route="/product/create" edit-route="/product/edit">
    <template #toolbar><button @click="list?.getData()">重新加载</button></template>
    <template #list_action="{ item }"><span>{{ item.id }}</span></template>
  </ListLoader>
</template>
```

- 默认从 `/api/common_api/ds_widget_config/13` 读取 `{status:true,data:{name,config}}`。可在导入前设置 `window.__AJ_DATASERVICE_CONFIG__.adminApiRoot`。支持原有的 `{project_prefix}` 和 `{iam_prefix}`。
- 不传 id 时，可在挂载后调用 `list.value?.renderConfig(config)` 或赋值给实例的 `cfg`。字段类型见 [list-widget.ts](./src/types/list-widget.ts)。只有 isShow 为真的列才会显示。
- 列表接口使用 GET，传 pageNo、pageSize 和非空的 name。响应示例为 `{"status":true,"data":{"list":[{"id":7,"name":"钢笔"}],"totalCount":1}}`。删除会去掉接口末尾的 /page_no，再向 /{id} 发出 DELETE。隐藏整个操作列可设置 `:default-action="false"`。
- CSV 导出当前页可见数据列的原始值。金额单位为分，公式前缀会转义。
- 新建和编辑依次使用 Vue Router 路由、父组件回调、全局注册的 FormLoader。当前包未包含表单组件。兼容的表单需暴露 formId、entityId 和 load(readOnly)，支持 modalInfo、editBtnAsView 和 customPicker。
- 只有在配置来源可信时才设置 `allow-scripts`。clkEvent 和 isCode 模式的 customRender 会在页面中执行 JavaScript，受浏览器 CSP 限制。默认显示原始值。customRenderKV 不需要开启脚本。
