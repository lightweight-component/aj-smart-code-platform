# 用自定义选择器选择业务员并保存用户 ID

本教程以订单表单为例。点击「业务员」右侧的 **＋**，在弹窗中选中张三，输入框显示「张三」，保存订单时提交 `user_id: 1001`。点击取消会保留原有选择。

示例适用于已经注册 Vue Router 和 View UI Plus、已加载组件库样式的 Vue 3 项目。请确认安装的 `@ajax-js/configurable-widget` 导出 `PickerResult` 类型并支持 `#customPicker`。示例中的表单配置 ID 为 101，列表配置 ID 为 13，使用时替换成实际值。

## 1. 配置业务员字段

打开「表单详情」，新增字段，字段名填写 `userId`，标题填写「业务员」。在「渲染器」中选择「自定义选择器 CustomPicker」，再点击「操作 → 更多」。

| 面板选项 | 示例值 | 用途及默认行为 |
| --- | --- | --- |
| 选择器标识 | `user` | 对应插槽的 pickerKey，留空时使用字段名 |
| 外显名称字段 | `userName` | 保存显示文字，编辑时从详情接口的同名属性回显 |
| 弹窗标题 | 选择业务员 | 默认在字段标题前加「选择」 |
| 弹窗宽度 | 800 | 单位为像素，默认 800 |
| 允许清空 | 开启 | 默认开启，清空时 ID 变为 null，名称变为空字符串 |
| 提交外显名称 | 关闭 | 默认关闭，适合订单表只存用户 ID 的情况 |

如果直接维护 JSON，把以下对象放进表单配置的 `fields` 数组。

```json
{
  "name": "userId",
  "label": "业务员",
  "uiType": 26,
  "uiLayout": 1,
  "isShow": true,
  "isNull": true,
  "ext_attribs": {
    "pickerKey": "user",
    "displayField": "userName",
    "pickerTitle": "选择业务员",
    "pickerWidth": 800,
    "clearable": true,
    "saveDisplayField": false
  }
}
```

这里 `isNull: true` 表示必填，校验的是 `userId`。如果业务员可以留空，将它改为 `false`。为 `displayField` 选一个专门存放名称的键，避免覆盖记录主键或其他业务数据。

## 2. 编写弹窗里的 UserPicker.vue

组件库负责输入框、加号按钮、弹窗、关闭和回填。业务项目只需提供弹窗里的内容。将下面的文件和业务页面放在同一目录。示例先用本地数组，可以直接试选，再把数组替换为项目的用户接口数据。

```vue
<script setup lang="ts">
import type { PickerResult } from '@ajax-js/configurable-widget'

interface User {
  id: number
  name: string
}

const props = defineProps<{ value: string | number | null }>()
const emit = defineEmits<{
  select: [result: PickerResult]
  cancel: []
}>()

const users: User[] = [
  { id: 1001, name: '张三' },
  { id: 1002, name: '李四' }
]
</script>

<template>
  <ul>
    <li v-for="user in users" :key="user.id">
      <button type="button" @click="emit('select', { value: user.id, label: user.name })">
        {{ user.name }}（{{ user.id }}）{{ props.value === user.id ? '已选' : '' }}
      </button>
    </li>
  </ul>
  <button type="button" @click="emit('cancel')">取消</button>
</template>
```

选择结果是一个对象，`value` 是 ID，`label` 是显示文字。如果接口返回字符串 ID，保留字符串类型，并让详情接口和候选列表的 ID 类型一致。

## 3. 在业务页面接入

根据页面打开表单的方式，选择下面一种写法。

### 独立表单页面

```vue
<script setup lang="ts">
import { FormLoader } from '@ajax-js/configurable-widget'
import UserPicker from './UserPicker.vue'
</script>

<template>
  <FormLoader :id="101">
    <template #customPicker="{ pickerKey, value, select, close }">
      <UserPicker v-if="pickerKey === 'user'" :value="value"
        @select="select" @cancel="close" />
      <p v-else>尚未配置选择器 {{ pickerKey }}</p>
    </template>
  </FormLoader>
</template>
```

这里的 101 指向表单配置。默认从路由查询参数 `?id=8` 读取待编辑的订单 ID。若在另一条记录的详情页中嵌入独立新增表单，可为 FormLoader 添加 `:use-route-id="false"`。

### 列表内置表单

在列表配置中设置 `bindingFormId: 101`，让列表 13 使用上面的表单。把插槽直接写在 ListLoader 内。

```vue
<script setup lang="ts">
import { ListLoader } from '@ajax-js/configurable-widget'
import UserPicker from './UserPicker.vue'
</script>

<template>
  <ListLoader :id="13" show-create-btn>
    <template #customPicker="{ pickerKey, value, select, close }">
      <UserPicker v-if="pickerKey === 'user'" :value="value"
        @select="select" @cancel="close" />
      <p v-else>尚未配置选择器 {{ pickerKey }}</p>
    </template>
  </ListLoader>
</template>
```

默认以弹窗打开表单。添加 `:modal-info="false"` 即可切换为内嵌表单，插槽保持不变。若使用 `create-route` 或 `edit-route` 跳转到独立页面，应在目标页的 FormLoader 上提供对应插槽。

## 4. 核对回显与提交

选中张三后，弹窗自动关闭。表单内的两个字段如下。

```json
{ "userId": 1001, "userName": "张三" }
```

按本例配置，保存时请求体中的关联字段如下。其他订单字段照常提交。

```json
{ "user_id": 1001 }
```

若后台也需要名称，打开「提交外显名称」，请求中会增加 `user_name`。如果 `userName` 已单独定义为一个表单字段，组件会保留这个独立字段，即使提交外显名称开关关闭也会提交。

再次打开订单时，详情接口应在 `data` 中返回业务员名称。例如，后台可以在查询订单时关联用户表获取名称，无须在订单表重复存储。

```json
{
  "status": true,
  "data": { "id": 8, "userId": 1001, "userName": "张三" }
}
```

编辑和查看模式优先显示名称，缺少名称时显示 ID。组件不会自动请求用户接口补全名称。未配置 `displayField` 时，本次选择仍会显示名称，重新加载后只能根据 ID 回显。

## 5. 扩展到多字段和业务联动

`#customPicker` 的上下文类型为 `CustomPickerContext`。组件库还导出 `PickerResult`、`CustomPickerOptions` 和 `CustomPickerField` 类型。

| 插槽参数 | 使用方法 |
| --- | --- |
| `pickerKey` | 区分用户、部门、商品等不同选择器 |
| `field` | 当前字段配置，使用 field.name 区分业务员和审核人 |
| `value` | 当前 ID，类型为 string、number 或 null，数字 0 有效 |
| `label` | 当前显示的文字 |
| `data` | 只读表单数据，例如读取 data.orgId 限制候选用户范围 |
| `select` | 调用 select({ value, label }) 回填当前字段并关闭弹窗 |
| `close` | 取消选择并关闭弹窗，不修改原值 |

如果同一张订单还要选择审核人，可新增字段 `reviewerId`，外显名称字段设为 `reviewerName`，选择器标识仍用 `user`。两处共用同一个 UserPicker，组件库会将结果写入当前打开的字段。

## 排查常见问题

| 现象 | 检查方法 |
| --- | --- |
| 弹窗提示需要提供插槽 | 核对调用页面是否提供了 `#customPicker`。表单设计器预览没有业务项目的选择器 |
| 弹窗提示尚未配置选择器 | 检查「更多」中的标识与模板里的 `pickerKey` 是否完全一致 |
| 编辑时只显示数字 | 核对详情接口的名称属性与 `displayField`，注意大小写 |
| 加号或清空不可用 | 查看模式只显示文字。检查 disabled、isReadonly 和 clearable |
| 选中后没有回填 | 检查业务组件是否发出单个 `{ value, label }` 对象。若发出的是用户行数据，先转换字段再调用 select |
