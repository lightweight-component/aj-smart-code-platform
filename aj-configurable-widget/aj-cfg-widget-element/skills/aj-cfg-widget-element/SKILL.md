---
name: aj-cfg-widget-element
description: 在 Vue 3 项目中使用或排查 @ajax-js/configurable-widget-element（aj-configurable-widget、aj-cfg-widget-element）。适用于 ListLoader、FormLoader 接入，列表和表单 JSON 配置、渲染器、CustomButton 自定义按钮与 @button-click 事件、customPicker 自定义选择器、工具栏与编辑跳转，以及 RmbPrice、RmbPriceInput 和 JsonEditor 的绑定。仅在项目已使用该库或用户指定该库时采用。
---

# AJ Element Plus 可配置组件

先查看调用项目的 package.json、实际安装包、相邻页面和路由。沿用已有 API 前缀、配置 ID、鉴权和组件注册方式。示例 ID 和 URL 仅作演示，缺少真实值时标出待替换项。区分用户要改的业务页面、服务端配置与组件库源码。

按任务读取相应参考：

- [列表接入与列配置](references/list.md) 包含工具栏、行操作、CSV、路由与分页。
- [表单接入与字段配置](references/form.md) 包含布局、校验、控件编号、保存约定，以及用 FormLoader 的 useRouteId 和 @created 实现弹窗新增与回填。
- [自定义选择器](references/custom-picker.md) 用于 uiType 26，通过 #customPicker 选择关联记录、显示名称并保存 ID。
- [自定义按钮](references/custom-button.md) 用于 uiType 27，通过 @button-click 处理表单操作、回填数据和控制加载状态。
- [人民币与 JSON 组件](references/controls.md) 包含独立组件、表单和列表中的类型转换。

## 接入入口

从包根命名导入。业务页面使用 ListLoader、FormLoader。维护配置时使用 ListMgr、FormMgr，详情组件为 ListInfo、FormInfo。按需核对已安装版本的导出和类型声明。

```ts
import 'element-plus/dist/index.css'
import '@ajax-js/configurable-widget-element/style.css'
import { ListLoader, FormLoader } from '@ajax-js/configurable-widget-element'
```

样式在应用入口加载一次。管理页面及路由跳转需要 Vue Router 4。组件内部按需引入 Element Plus。浏览器环境中，库初始化时读取 window.__AJ_DATASERVICE_CONFIG__?.adminApiRoot，默认根路径通常为 /api。需要覆盖时在加载组件库前设置，例如在入口模块之前的 HTML 脚本中设置。不要假设业务项目的 Axios 拦截器会作用于库内的 fetch。

## 请求与验证

- 两个 Loader 的 id 都指向配置记录。GET {根路径}/common_api/ds_widget_config/{配置ID}，响应 data.config 是对象，列表还读取 data.name。管理端保存时可能将配置序列化为字符串，加载接口应返回解码后的配置。
- 业务 URL 推荐使用以 / 开头的资源路径或 {project_prefix} 占位符。{iam_prefix} 依赖 window.config.iamApi。检查最终请求，避免重复拼接前缀。
- 内置请求携带 credentials: include，要求 JSON 响应。顶层 status 为 true 或 1 表示成功，false 或 0 表示失败，错误描述放 message。不要与数据行的 stat 字段混淆。
- 排查时先查配置请求，再查业务请求及绑定类型。对照实际安装的 target/npm/index.js 和类型声明。若本地改动未出现，核对消费项目的依赖来源和 Vite 预构建缓存。同版本重新打包不会自动更新消费项目。优先使用项目已有同步脚本，必要时用 Vite --force 重建缓存。
- 用目标页面或组件测试验证回填、编辑、提交载荷与只读效果。未实际访问后端时说明验证范围。配置中的可执行脚本只用于可信来源，优先使用具名插槽或静态映射。
