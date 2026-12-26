# 自定义按钮（uiType 27）

表单需要生成编号、计算金额、打开业务弹窗等操作时使用。确认消费项目安装的组件库支持 `@button-click`。若只是选择关联记录并回填 ID 和名称，优先考虑[自定义选择器](custom-picker.md)。

## 配置字段

在表单详情选择「自定义按钮」，打开「更多」。以下为一个 fields 元素。JSON 保存外观和操作标识，业务逻辑写在调用页面。

```json
{
  "name": "generateCode",
  "label": "生成编号",
  "uiType": 27,
  "uiLayout": 1,
  "isShow": true,
  "ext_attribs": {
    "buttonKey": "generateCode",
    "buttonText": "生成编号",
    "buttonIcon": "ReloadOutlined",
    "buttonType": "primary",
    "buttonSize": "small",
    "hideLabel": true,
    "disabled": false,
    "showInView": false
  }
}
```

- buttonKey 默认取 name，buttonText 默认取 label，buttonIcon 可省略。多个操作用不同的 buttonKey 分发，避免依赖显示文字。
- buttonType 默认 default，还支持 primary、dashed、text、info、success、warning、error。buttonSize 默认 default，也支持 small、large。
- hideLabel 默认 false，启用后移除左侧标签及占位。disabled 或 isReadonly 为 true 时禁止点击。查看模式默认隐藏，需同时启用 isShow 和 showInView 才显示。
- 按钮不创建数据属性，不参与必填及长度校验，不自动提交。已有同名业务数据仍会提交。需要回填的 productCode 等字段单独配置。

## 监听事件

下例演示独立表单。编号接口及响应为示例，接入时换成消费项目的请求方法、鉴权和实际响应结构。

```vue
<script setup lang="ts">
import { FormLoader, type FormButtonContext } from '@ajax-js/configurable-widget-antd'
import { message as Message } from 'ant-design-vue'

async function onButtonClick(ctx: FormButtonContext): Promise<void> {
  if (ctx.buttonKey !== 'generateCode' || ctx.status === 0) return
  ctx.setLoading(true)
  try {
    const response = await fetch('/api/product/next-code', { method: 'POST' })
    if (!response.ok) throw new Error('编号接口请求失败')
    const result = await response.json()
    const code: unknown = result.data?.code
    if (!result.status || typeof code !== 'string' || !code.trim())
      throw new Error('未取得有效编号')
    ctx.data.productCode = code
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : '生成编号失败')
  } finally {
    ctx.setLoading(false)
  }
}
</script>

<template>
  <FormLoader :id="101" @button-click="onButtonClick" />
</template>
```

使用列表内置表单时，改为导入 ListLoader，模板使用 `<ListLoader :id="13" show-create-btn @button-click="onButtonClick" />`。列表配置的 bindingFormId 指向表单 101。弹窗和内嵌模式均会转发一次。若配置 createRoute 或 editRoute，在对应目标页的 FormLoader 上监听。

## 上下文与验证

事件只传一个 FormButtonContext。包根还导出 FormButtonOptions 和 FormButtonField。

- field 是按钮配置，buttonKey 是操作标识。formId 是表单配置 ID，entityId 是业务记录 ID（数字或字符串）。status 为 0 查看、1 新增、2 编辑。
- data 是当前表单的响应式对象。使用前端字段名修改，例如 ctx.data.productCode，保存时由组件库转换字段名。
- 需要整表通过校验的操作可先执行 `if (!await ctx.validate()) return`。按钮本身负责填充必填项时，提前整表校验可能阻止填充。
- setLoading 仅控制当前按钮。异步操作在 finally 恢复状态，测试失败后能重试，并确认加载期间不会重复触发。
- 在实际监听事件的页面验证回填、只读可见性和提交内容。设计器预览只渲染按钮，没有消费项目的业务回调。
