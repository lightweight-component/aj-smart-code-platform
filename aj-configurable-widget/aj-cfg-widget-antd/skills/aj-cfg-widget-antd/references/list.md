# 列表

## 页面示例

```vue
<script setup lang="ts">
import { Button as AButton } from 'ant-design-vue'
import { ref } from 'vue'
import { ListLoader } from '@ajax-js/configurable-widget-antd'

const list = ref<InstanceType<typeof ListLoader> | null>(null)
</script>

<template>
  <ListLoader ref="list" :id="13" show-create-btn show-export-cvs-btn
    create-route="/product/create" edit-route="/product/edit">
    <template #toolbar>
      <AButton @click="list?.getData()">重新查询</AButton>
    </template>
    <template #list_action="{ item }">
      <RouterLink :to="{ path: '/product/detail', query: { id: item.id } }">详情</RouterLink>
    </template>
  </ListLoader>
</template>
```

- toolbar 没有作用域参数。list_action 接收 item，追加在默认操作列内。defaultAction 默认 true，关闭后整个操作列和这个插槽一起消失。只想隐藏内置编辑入口时用 :show-edit-btn="false"。
- showSearch 默认 true。showCreateBtn 和 showExportCvsBtn 默认 false。注意库中拼作 Cvs，模板写 show-export-cvs-btn。导出文件名为 Export data，仅当前页数据，排除操作列。导出值按原始字段核对，尤其注意价格单位。
- createRoute 和 editRoute 优先于内置表单。新建跳转到路径，编辑附加 ?id=行ID，目标页读取 route.query.id。路径需已注册。使用内置表单时去掉对应路由属性，在列表配置提供 bindingFormId。editBtnAsView 让内置编辑以只读模式打开。
- 内置弹窗和 `:modal-info="false"` 内嵌表单均支持新建、编辑和 [#customPicker 插槽](custom-picker.md)。跳转到独立页面时在目标 FormLoader 上提供插槽。
- 内置表单的[自定义按钮](custom-button.md)通过 ListLoader 的 `@button-click` 转发事件。列表工具栏按钮仍用 `#toolbar`，行操作用 `#list_action`。
- 可通过组件 ref 调用 getData()、onEdit(id)、onCreate()。在异步操作成功后刷新。使用内置删除前核对接口，当前实现去掉分页 URL 尾部 /page_no 后拼接 /{id} 并发送 DELETE。

## 列表配置示例

```json
{
  "page": 2,
  "bindingFormId": 101,
  "dataBinding": { "url": "/product/page_no" },
  "fields": [
    { "key": "name", "title": "商品", "isShow": true, "render": "raw" },
    { "key": "price", "title": "价格", "isShow": true, "align": "right", "render": "rmb_price", "useGrouping": true },
    { "key": "enabled", "title": "状态", "isShow": true, "render": "render", "isCode": false, "customRenderKV": [{"value":"1","name":"启用"},{"value":"0","name":"停用"}] }
  ]
}
```

ListLoader 按 dataBinding.url 发 GET，参数 pageNo、pageSize。响应示例：

```json
{"status":true,"data":{"list":[{"id":8,"name":"样品","price":123456,"enabled":1}],"totalCount":1}}
```

key 与行属性名一致。未设置 isShow 的列会被跳过。宽度用 width 或 minWidth，单行省略用 isOneLine。render 支持 raw、email、link、link_http、thumb、date、short_date、long_date、sex、stat、boolean_value、price、rmb_price。旧 price 将分转为两位小数，数字 0 可能留空。新配置优先用 rmb_price，选项见 [价格组件](controls.md)。自定义映射使用上例 render，isBorder 可加边框。既有脚本配置包括 isCode 配合 customRender，以及 clk_event 配合 clkEvent，默认按原文显示，确认来源可信后可在 ListLoader、ListMgr 或 ListInfo 上开启 allow-scripts，预览会继承该设置。
