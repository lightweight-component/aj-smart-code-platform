# AJ 可配置组件库

`@ajax-js/configurable-widget` 是一套基于 Vue 3 和 iView UI（View UI Plus）的可配置组件，主要用于快速搭建后台管理页面中的数据列表和表单。定义好列表列、表单字段和数据接口后，就可以用同一套组件渲染不同的业务页面，减少重复编写表格、分页和表单的工作。

## 组件

| 组件 | 用途 |
| --- | --- |
| `ListLoader` | 按配置加载并渲染数据列表。可配置显示列、列格式、分页数据接口，以及新建和编辑入口。 |
| `FormLoader` | 按配置渲染表单。可配置字段标签、控件类型、布局，以及用于读取详情和保存数据的接口。 |
| `ListMgr` | 查看和预览列表配置，提供新建和编辑入口。 |
| `FormMgr` | 查看和预览表单配置，提供新建和编辑入口。 |
| `ListInfo` | 新建或编辑列表配置。 |
| `FormInfo` | 新建或编辑表单配置。 |

例如，搭建一个商品管理页面时，可以为列表配置商品名称、价格和状态列，并绑定分页接口。表单复用同一业务数据，按字段配置文本框、数字输入框和下拉框，并绑定商品详情和保存接口。

## 在项目中使用

在本库根目录执行 `npm install` 和 `npm pack`，再到接入项目中安装生成的包：

```sh
npm install /path/to/ajax-js-configurable-widget-1.0.0.tgz
```

在接入应用中注册 View UI Plus 和 Vue Router，并引入 View UI Plus 和组件库各自的样式。已在后端保存列表和表单配置后，将配置 ID 传给对应组件：

```vue
<script setup lang="ts">
import { ListLoader, FormLoader } from "@ajax-js/configurable-widget";
import "view-ui-plus/dist/styles/viewuiplus.css";
import "@ajax-js/configurable-widget/style.css";
</script>

<template>
  <ListLoader :id="101" />
  <FormLoader :id="201" />
</template>
```

这里的 `101` 和 `201` 分别是列表和表单的**配置 ID**。配置、管理和数据接口统一使用 `runtimeConfig.adminApiRoot`。可在应用加载前设置 `window.__AJ_DATASERVICE_CONFIG__.adminApiRoot`，或在构建时设置 `VITE_DS_API_ROOT`；两者都未设置时默认为 `/api`。若接口配置使用了 `{iam_prefix}`，还需设置 `window.config.iamApi`。

使用管理页的新建和编辑入口时，在宿主应用中注册配置编辑路由：

```ts
import { ListInfo, FormInfo } from "@ajax-js/configurable-widget";

const routes = [
  { path: "/list-info", component: ListInfo },
  { path: "/form-info", component: FormInfo },
];
```

Vue、Vue Router 和 View UI Plus 由接入应用提供，并在包中声明为 `peerDependencies`。组件库构建将第三方依赖保留为外部引用。

## 自定义按钮

在表单详情中选择「自定义按钮」（uiType 27），点击「更多」配置按钮。以下是一个字段示例。

```json
{
  "name": "calculate", "label": "计算总价", "uiType": 27, "uiLayout": 1, "isShow": true,
  "ext_attribs": {
    "buttonKey": "calculateTotal", "buttonText": "计算总价", "buttonType": "primary",
    "buttonIcon": "md-refresh", "buttonSize": "default", "hideLabel": true,
    "disabled": false, "showInView": false
  }
}
```

按钮标识默认使用字段名，文字默认使用字段标题。按钮不创建模型属性，不参与字段校验。以下示例假设金额以整数分存储，数量为整数。

```vue
<script setup lang="ts">
import { FormLoader, type FormButtonContext } from "@ajax-js/configurable-widget";

function onButtonClick(ctx: FormButtonContext): void {
  if (ctx.buttonKey !== "calculateTotal") return;
  const { price, quantity } = ctx.data;
  if (price == null || quantity == null || price === "" || quantity === "") return;
  const total = Number(price) * Number(quantity);
  if (Number.isSafeInteger(total)) ctx.data.totalPrice = String(total);
}
</script>

<template>
  <FormLoader :id="201" @button-click="onButtonClick" />
</template>
```

使用列表内置弹窗或内嵌表单时，在 `ListLoader` 上监听同一个 `@button-click` 事件即可。路由跳转时在目标页的 FormLoader 上监听。

上下文还提供 field、formId、entityId、status（0 查看、1 新增、2 编辑）。需要校验时调用 `await ctx.validate()`。异步操作开始时调用 `ctx.setLoading(true)`，在 finally 中调用 `ctx.setLoading(false)`。加载状态仅影响当前按钮。查看模式默认隐藏按钮，开启 showInView 后请为查看模式提供合适的操作。

## 自定义选择器

在表单详情中选择「自定义选择器」，通过「更多」配置选择器标识和外显名称字段。例如，以下字段使用用户选择器，关联 ID 存入 `userId`，名称回填到 `userName`。

```json
{
  "name": "userId", "label": "业务员", "uiType": 26, "uiLayout": 1, "isShow": true,
  "ext_attribs": {
    "pickerKey": "user", "displayField": "userName",
    "pickerTitle": "选择用户", "pickerWidth": 800,
    "clearable": true, "saveDisplayField": false
  }
}
```

`FormLoader` 负责弹窗，调用方通过 `#customPicker` 提供弹窗内容。以下示例用按钮模拟一条候选记录，可替换成业务项目的用户列表。

```vue
<FormLoader :id="201">
  <template #customPicker="{ pickerKey, value, select, close }">
    <button v-if="pickerKey === 'user'" type="button"
      @click="select({ value: 1001, label: '张三' })">
      张三 {{ value === 1001 ? '（已选）' : '' }}
    </button>
    <button type="button" @click="close()">取消</button>
  </template>
</FormLoader>
```

在 `ListLoader` 的内置弹窗或内嵌表单中，把相同的模板放入 `<ListLoader :id="101">` 即可。跳转到独立编辑页时，在目标页的 `FormLoader` 上提供插槽。

- 插槽还提供 `field`（当前字段）、`label`（外显文字）和 `data`（只读表单数据）。未配置 `pickerKey` 时使用字段名。选择后自动关闭，取消时保留原值。
- 详情接口返回 `userName` 时可直接回显，缺少名称时显示 ID。未配置外显字段时，选中名称仅临时显示。清空会同时清除 ID 和名称。必填校验以 ID 为准。
- 默认只提交关联 ID，沿用表单的下划线命名规则。若要提交名称，打开「提交外显名称」。已独立配置为表单字段的名称仍按业务字段提交。

## 本地开发与构建

```sh
npm install
npm run dev
```

开发网站提供列表和表单管理页面，便于联调和预览。开发环境默认将 `/api` 请求代理到 `http://localhost:8080`，代理设置见 `.env.development`，运行时接口地址仍需按上文设置。

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 检查类型并构建网站。 |
| `npm run build:lib` | 生成 ESM、CSS 和 TypeScript 声明，输出到 `target/npm`。 |
| `npm pack` | 自动构建组件库并生成可本地安装的 `.tgz`。 |
