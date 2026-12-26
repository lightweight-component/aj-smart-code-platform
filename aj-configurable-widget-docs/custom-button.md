# 用自定义按钮生成商品编号

本教程给商品表单添加一个「生成编号」按钮。点击后，业务页面生成编号并回填到「商品编号」输入框，用户确认后再点表单的「创建」或「保存」。先用本地示例验证回填，再接入实际接口。

示例使用 Vue 3、TypeScript 和 `@ajax-js/configurable-widget`，假设项目已注册 Vue Router 和 View UI Plus。请把表单配置 ID `101`、列表配置 ID `13` 换成实际值。

## 1. 在表单详情配置按钮

在【表单详情】中添加两个字段。第一个字段保存编号，第二个字段负责触发操作。

| 字段名 | 标题 | 渲染器 | 布局 |
| --- | --- | --- | --- |
| `productCode` | 商品编号 | 文本输入框 | 双列 |
| `generateCode` | 生成编号 | 自定义按钮 CustomButton | 双列 |

将两个字段相邻排列。在按钮行点击【操作】→【更多】，勾选「隐藏标签」，避免左侧标题和按钮文字重复。选择主按钮样式，并配置图标 `md-refresh`。

若直接编辑 JSON，将以下两个对象加入表单的 `fields` 数组。已有 `productCode` 字段时只需添加按钮。

```json
[
  {
    "name": "productCode",
    "label": "商品编号",
    "uiType": 1,
    "uiLayout": 2,
    "isShow": true
  },
  {
    "name": "generateCode",
    "label": "生成编号",
    "uiType": 27,
    "uiLayout": 2,
    "isShow": true,
    "ext_attribs": {
      "buttonKey": "generateCode",
      "buttonText": "生成编号",
      "buttonType": "primary",
      "buttonSize": "small",
      "buttonIcon": "md-refresh",
      "hideLabel": true,
      "disabled": false,
      "showInView": false
    }
  }
]
```

### 【更多】配置项

| 选项 | 属性 | 默认值及用途 |
| --- | --- | --- |
| 按钮文字 | `buttonText` | 留空时显示字段标题 `label` |
| 按钮标识 | `buttonKey` | 留空时使用字段名 `name`。调用方用它区分不同按钮 |
| 按钮图标 | `buttonIcon` | 默认无图标，可以用图标选择器指定 |
| 按钮类型 | `buttonType` | 默认 `default`。还可选 `primary`、`dashed`、`text`、`info`、`success`、`warning`、`error` |
| 按钮大小 | `buttonSize` | 默认 `default`，也可用 `small` 或 `large` |
| 隐藏标签 | `hideLabel` | 默认关闭。开启后隐藏左侧标题及其占位 |
| 查看时显示 | `showInView` | 默认关闭。开启后可在查看模式提供「查看历史」等操作 |
| 是否禁用、是否只读 | `disabled`、`isReadonly` | 默认均为 false，任一开启都会禁止点击 |

以上属性放在 `ext_attribs` 内。外层 `isShow` 控制整个字段的可见性，设为 false 时，开启 `showInView` 也不会显示。

## 2. 在 FormLoader 上监听点击

在业务页面监听 `@button-click`。以下示例使用固定编号，方便在没有编号接口的情况下验证。请勿用固定值给真实商品分配编号。

```vue
<script setup lang="ts">
import { FormLoader, type FormButtonContext } from '@ajax-js/configurable-widget'

function onButtonClick(ctx: FormButtonContext): void {
  if (ctx.buttonKey !== 'generateCode' || ctx.status === 0) return
  ctx.data.productCode = 'P20260001'
}
</script>

<template>
  <FormLoader :id="101" @button-click="onButtonClick" />
</template>
```

点击「生成编号」后，输入框应立即显示 `P20260001`。写入 `ctx.data` 时使用表单中的字段名 `productCode`。按组件库默认保存规则，提交时该字段转换为 `product_code`。

按钮本身不会提交表单，不参与必填和长度校验，也不会自动生成 `generateCode` 数据属性。如果服务器已返回同名业务数据，组件会保留它。

## 3. 在 ListLoader 的内置表单中使用

假设列表配置 13 中的 `bindingFormId` 为 101。在列表页面直接监听同一个事件，使用同样的处理函数。

```vue
<script setup lang="ts">
import { ListLoader, type FormButtonContext } from '@ajax-js/configurable-widget'

function onButtonClick(ctx: FormButtonContext): void {
  if (ctx.buttonKey === 'generateCode' && ctx.status !== 0) {
    ctx.data.productCode = 'P20260001'
  }
}
</script>

<template>
  <ListLoader :id="13" show-create-btn @button-click="onButtonClick" />
</template>
```

默认的弹窗表单和 `:modal-info="false"` 的内嵌表单都会转发此事件。若用 `create-route` 或 `edit-route` 跳转到独立页面，请在目标页的 `FormLoader` 上监听事件。

## 4. 接入异步编号接口

把前面任一示例的处理函数替换为下面的实现，并在同一个 `<script setup>` 中引入 `Message`。示例假设项目提供 `POST /api/product/next-code`，成功时返回 `{"status":true,"data":{"code":"P20260001"}}`。请按业务项目实际接口调整 URL、鉴权和响应解析。

```ts
import { Message } from 'view-ui-plus'

async function onButtonClick(ctx: FormButtonContext): Promise<void> {
  if (ctx.buttonKey !== 'generateCode' || ctx.status === 0) return

  ctx.setLoading(true)
  try {
    const response = await fetch('/api/product/next-code', { method: 'POST' })
    if (!response.ok) throw new Error('编号接口请求失败')

    const result = await response.json()
    const code: unknown = result.data?.code
    if (!result.status || typeof code !== 'string' || !code.trim()) {
      throw new Error(result.message || '未取得有效编号')
    }
    ctx.data.productCode = code
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : '生成编号失败')
  } finally {
    ctx.setLoading(false)
  }
}
```

`setLoading(true)` 只锁定当前按钮。务必在 `finally` 中恢复，这样接口失败后也可以重试。对于生成编号这类负责填充必填字段的按钮，先校验整个表单可能会阻止操作。需要完整表单的操作可以先执行 `if (!await ctx.validate()) return`。

## 5. 事件参数速查

`@button-click` 只传递一个 `FormButtonContext` 对象。组件库还导出了 `FormButtonOptions` 和 `FormButtonField` 类型。

| 属性或方法 | 含义 |
| --- | --- |
| `ctx.buttonKey` | 按钮标识。多个按钮可以在同一处理函数中用 switch 分发 |
| `ctx.field` | 当前按钮的字段配置，可读取 name、label 和 ext_attribs |
| `ctx.data` | 当前表单的响应式数据，可直接读取和修改 |
| `ctx.status` | 0 查看、1 新增、2 编辑 |
| `ctx.entityId` | 当前业务记录 ID，可能是字符串或数字。新增时通常为 0 |
| `ctx.formId` | 表单配置 ID。在列表内打开时也是表单 ID |
| `ctx.validate()` | 返回 Promise<boolean>，异步取得整张表单的校验结果 |
| `ctx.setLoading(boolean)` | 控制当前按钮的加载状态，加载期间阻止重复点击 |

## 常见问题

- **设计器中能看到按钮，点击没有业务效果。** 配置只决定外观和事件标识，处理函数由业务页面提供。请在实际挂载 Loader 的页面测试。
- **按钮点击后输入框没有变化。** 检查事件中的 `buttonKey` 是否与配置一致，并确认写入的属性名是输入框的 `name`。
- **查看模式下找不到按钮。** 检查外层 `isShow` 与 `ext_attribs.showInView`。需要在查看模式执行的操作还应检查事件处理函数是否提前返回。
- **需要弹窗选择用户并回填 ID 和姓名。** 可直接使用[自定义选择器](custom-picker.md)，组件库已提供弹窗和回填逻辑。
