# @ajax-js/configurable-widget-antd

运行 `npm run dev` 查看本地商品表格。运行 `npm test` 执行测试，`npm run build:lib` 生成组件库。

## 依赖与兼容性

使用 Vue 3、Vue Router 4、Ant Design Vue 4 和 @ant-design/icons-vue 7。组件内部按需引入，业务应用可用 ConfigProvider 设置语言。reset.css 是可选全局样式。按钮图标可填 ReloadOutlined 等名称，兼容 md-refresh、md-add 等常用旧名，无法映射的名称需要换成 Ant Design 图标名。

## 本地演示与接入

首页跳转到列表管理。表格示例在 `#/example`，JSON 和人民币组件演示在 `#/components`。

开发服务默认使用内存示例，可在 `#/list`、`#/form` 预览、编辑和新建配置。示例数据随开发服务重启重置。设置 VITE_DEV_PROXY_TARGET 会关闭模拟接口，将 /api 代理到指定地址并去掉 /api 前缀。也可设置 VITE_MOCK_LIST_MANAGEMENT=false 关闭模拟接口。

管理页使用 Vue Router 4，请为 ListInfo、FormInfo 注册 /list-info 和 /form-info 两条路由。设计器支持拖动“排序”，也可聚焦后按上下方向键。

## 使用 ListLoader

```vue
<script setup lang="ts">
import { ref } from "vue";
import { ListLoader } from "@ajax-js/configurable-widget-antd";
import "ant-design-vue/dist/reset.css";
import "@ajax-js/configurable-widget-antd/style.css";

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
- 新建和编辑优先使用 Vue Router 路由，其次调用父组件回调，最后通过 bindingFormId 使用内置 FormLoader。支持 modalInfo、editBtnAsView、#customPicker 和 @button-click。全局同名组件可覆盖内置表单。
- ListLoader、ListMgr 和 ListInfo 均支持脚本开关。只有在配置来源可信时才设置 `allow-scripts`。clkEvent 和 isCode 模式的 customRender 会在页面中执行 JavaScript，受浏览器 CSP 限制。默认显示原始值。customRenderKV 不需要开启脚本。


## 表单及独立控件

```vue
<script setup lang="ts">
import { FormLoader, type FormButtonContext } from "@ajax-js/configurable-widget-antd";
function onButton(ctx: FormButtonContext) {
  if (ctx.buttonKey === "generateCode") ctx.data.productCode = "P001";
}
</script>

<template>
  <FormLoader :id="101" :use-route-id="false" @button-click="onButton">
    <template #customPicker="{ select, close }">
      <button @click="select({ value: 7, label: '张三' })">选择张三</button>
      <button @click="close">取消</button>
    </template>
  </FormLoader>
</template>
```

配置 ID 和事件标识请替换为业务值。表单按 infoApi 读写记录，isNull 为 true 表示必填。创建成功时 @created 传出 newlyId 与提交时的实体快照。JSON 内部键名保持不变。uiType 8 查看模式会渲染 HTML，只使用可信内容。

详见 [表单配置](skills/aj-cfg-widget-antd/references/form.md)、[选择器](skills/aj-cfg-widget-antd/references/custom-picker.md)、[按钮](skills/aj-cfg-widget-antd/references/custom-button.md) 和 [RmbPrice、RmbPriceInput、JsonEditor](skills/aj-cfg-widget-antd/references/controls.md)。
