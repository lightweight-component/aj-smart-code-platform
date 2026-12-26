# 表单

## 加载与保存

```vue
<script setup lang="ts">
import { FormLoader } from '@ajax-js/configurable-widget-antd'
</script>

<template>
  <FormLoader :id="101" />
</template>
```

101 是表单配置 ID。挂载时读取 route.query.id 作为业务记录 ID。新建页省略该查询参数，编辑页例如 /product/edit?id=8。复用同一页面切换记录时，可用路由作为 key 重新挂载，或通过组件 ref 写入 entityId 后调用 load()。load(true) 为只读，loadInfo() 按已加载配置重新取记录。status 为 0 查看、1 新增、2 编辑。隐藏内置按钮用 :is-show-btns="false"，自定义按钮可通过 ref 调用 create()、update()、goBack()。

FormLoader 默认使用 infoApi。GET /product/8 回填 data 对象，POST /product 创建，PUT /product 更新。创建前移除 id。单独设置写入地址时，POST 优先使用 createApi，PUT 依次使用 editApi、updateApi，未指定时回退到 infoApi。写入地址支持字符串或带 url 的对象，读取详情仍使用 infoApi。

设计器中“从JSON新建”的对象路径可留空以导入根对象，也可填写 data.product 等嵌套路径。导入会跳过已有同名字段。

提交时表单键由 camelCase 转为 snake_case，移除 creator、creatorId、createDate、updater、updaterId、updateDate。JSON 编辑器内部键名保留原样。若消费项目使用旧版，核对实际提交载荷。

## 弹窗新增并回填宿主表单

FormLoader 的 `useRouteId` 默认为 `true`。在已有记录的编辑页现场新增关联记录时，传入 `:use-route-id="false"`，让组件挂载时忽略宿主 URL 的 `?id=8`。保留冒号以传入布尔值。该属性不影响表单配置 ID，也不清空已有实例的数据。用 `v-if` 在每次打开弹窗时创建新实例。

```vue
<script setup lang="ts">
import { Button as AButton, Input as AInput, Modal as AModal } from "ant-design-vue"
import { ref, type Ref } from 'vue'
import { FormLoader } from '@ajax-js/configurable-widget-antd'

const visible: Ref<boolean> = ref(false)
const customerId: Ref<number | string> = ref('')
const customerName: Ref<string> = ref('')

function onCreated(newlyId: number | string, entity: Record<string, unknown>): void {
  customerId.value = newlyId
  customerName.value = String(entity.name ?? '')
  visible.value = false
}
</script>

<template>
  <AInput v-model:value="customerName" readonly style="width: 200px" />
  <AButton @click="visible = true">添加客户</AButton>
  <AModal :footer="null" v-model:open="visible" title="新增客户">
    <FormLoader v-if="visible" :id="101" :use-route-id="false" @created="onCreated" />
  </AModal>
</template>
```

- 将 101 替换成客户表单配置 ID，将 entity.name 换成实际名称字段。将 customerId 绑定到宿主表单的关联字段。弹窗由调用方关闭。
- 直接在 FormLoader 上监听 `@created="onCreated"`。回调按顺序接收两个独立参数。第一个是 `response.data.newlyId`（安全整数或非空白字符串），保留原类型。第二个是提交时的表单数据快照，使用前端字段名，且 `entity.id === newlyId`。如需服务端生成的其他字段，按 ID 另查详情。
- POST 成功且 ID 有效时，组件先回填 entityId 和表单 id，切换到编辑模式，再触发事件。校验失败、请求失败或 PUT 更新均不触发。创建成功但 ID 无效时会提示并进入只读模式，避免重复创建。

## 表单配置示例

```json
{
  "infoApi": "/product",
  "labelWidth": 110,
  "fields": [
    {"name":"name","label":"商品名","isShow":true,"uiType":1,"uiLayout":1,"isNull":true,"length":80},
    {"name":"price","label":"售价","isShow":true,"uiType":23,"uiLayout":2,"ext_attribs":{"inputInCents":true,"showYuan":true}},
    {"name":"enabled","label":"启用","isShow":true,"uiType":7,"uiLayout":2},
    {"name":"category","label":"分类","isShow":true,"uiType":2,"uiLayout":1,"ext_attribs":{"candidateData":[{"name":"普通","value":1},{"name":"特殊","value":2}]}},
    {"name":"settings","label":"设置","isShow":true,"uiType":24,"uiLayout":1}
  ]
}
```

- name 对应回填对象的属性，label 为标题，comment 可用作提示。显式设置 isShow 和 uiLayout。布局 1、2、3 分别占整行、半行、三分之一行。相同布局尽量连续排满，剩余半行或三分之一行会被收集到末尾。
- **isNull 为布尔 true 表示必填**。文本最大长度取 dataWidth ?? length，编辑器保存 length。正整数才启用，按 Unicode 码点计数，一个普通汉字算一个。只读模式跳过规则。
- 下拉、单选、复选的静态候选项见示例。接口候选用 ext_attribs 配置 type 为数字 1、api 为可直接请求的 URL、keyField 为显示字段、valueField 为值字段。请求直接使用 api，响应 data 可为数组或带 list 的对象。匹配时区分数字和字符串。
- Switch 兼容布尔值、数字 0/1、字符串 "0"/"1" 和 "true"/"false"，切换后按原类型写回，空值首次切换产生布尔值。检查接口类型时同时验证开与关。

## uiType 对照

| 编号 | 当前控件 |
| --- | --- |
| 1、6、11、12、18 | 文本、多行文本、数字输入、邮箱、密码 |
| 2、3、4、7 | 下拉、单选、复选组、开关 |
| 5、10 | 日期、区间滑块 |
| 9、17 | 文件上传（ext_attribs.uploadUrl）、图片预览 |
| 13、16 | 身份证文本和手机号码 |
| 14 | 级联选择，ext_attribs.options 提供 Ant Design Vue 的 value、label、children 树 |
| 20 | 只读短日期 |
| 15、19 | 性别、实体状态 |
| 21、22 | 格式化日期时间、数据字典树（ext_attribs.dataDictId） |
| 23、24 | [人民币输入、JSON 编辑器](controls.md) |
| 25 | 下拉树选择 TreeSelect，树状数据接口填在 ext_attribs.treeApi |
| 26 | [自定义选择器 CustomPicker](custom-picker.md)，由业务页面提供弹窗内容 |
| 27 | [自定义按钮 CustomButton](custom-button.md)，业务页面通过 @button-click 接收 FormButtonContext |

不要只按编辑器下拉标签推断实际支持。当前 8 在编辑模式提供多行文本，在查看模式渲染 HTML，避免使用不可信 HTML。18 实际为密码。配置新类型前核对 item-render.vue 中的实现。

设计器的状态控制将隐藏选项保存为可选字段 hideOnView、hideOnCreate、hideOnEdit。未设置时沿用原有 isShow 和按钮 showInView 规则。
