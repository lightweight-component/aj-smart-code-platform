# 自定义选择器（uiType 26）

用户要在表单点击加号选择已有用户、组织、商品等记录时使用。若需求是新建一条关联记录后回填，见 [FormLoader 的 @created](form.md)。先确认消费项目安装的版本已提供 customPicker 插槽。

## 字段配置

在表单详情选择「自定义选择器」，打开「更多」。以下为单个 fields 元素。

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

- name 保存 ID。pickerKey 区分业务选择器，默认取 name。多个字段可共用 pickerKey，分别配置各自的 name 和 displayField。pickerTitle 默认「选择」加字段标题，pickerWidth 默认 800 像素。
- displayField 指向详情对象中的名称键，避免与 ID 字段同名。回显优先用名称，缺失时显示 ID，组件不会自动请求名称。不配置时新选名称仅临时显示。
- clearable 默认 true，清空将 ID 设为 null，名称设为空字符串。isNull 为 true 时按 ID 校验必填。disabled 或 isReadonly 会禁止选择和清空，查看模式只显示文本。
- saveDisplayField 默认 false。示例通常提交 user_id，开启后也提交 user_name。若名称已独立配置为表单字段，或是记录主键 id，提交过滤会保留它。检查实际请求体，勿将主键或无关业务字段用作 displayField。

## 插槽接入

组件库已提供输入框、加号、弹窗和回填。通过 Vue 单文件组件中的 `#customPicker` 提供内容，下例用一条候选记录演示。

```vue
<script setup lang="ts">
import { FormLoader } from '@ajax-js/configurable-widget-element'
</script>

<template>
  <FormLoader :id="101">
    <template #customPicker="{ pickerKey, value, select, close }">
      <button v-if="pickerKey === 'user'" type="button" @click="select({ value: 7, label: '张三' })">
        张三 {{ value === 7 ? '（当前）' : '' }}
      </button>
      <button type="button" @click="close()">取消</button>
    </template>
  </FormLoader>
</template>
```

列表的内置弹窗与内嵌表单均直接将同一插槽放在 ListLoader 内，列表配置的 bindingFormId 指向表单。配置了 createRoute 或 editRoute 时，在对应目标页的 FormLoader 上提供插槽。

插槽上下文类型为 CustomPickerContext。除上例参数，还可读取 field、label 和只读 data，例如按 data.orgId 过滤候选人。选择器若发出业务行 `{ id, name }`，在父层转换为 `select({ value: row.id, label: row.name })`。value 保留字符串或数字类型，0 有效。select 接收一个 PickerResult 对象并关闭弹窗，close 只取消。库根还导出 CustomPickerOptions 和 CustomPickerField 类型。

验收时检查重复打开、同类字段互不覆盖、取消不改值、清空及必填校验、编辑和只读回显、提交字段。出现默认提示时检查插槽位置，弹窗空白时检查 pickerKey 分支是否命中。
