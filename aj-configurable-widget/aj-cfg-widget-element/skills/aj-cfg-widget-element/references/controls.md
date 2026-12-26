# 人民币与 JSON 组件

```vue
<script setup lang="ts">
import { ref } from 'vue'
import { RmbPrice, RmbPriceInput, JsonEditor } from '@ajax-js/configurable-widget-element'

const cents = ref('123456')
const settings = ref<Record<string, unknown>>({ showPrice: true })
</script>

<template>
  <RmbPriceInput v-model="cents" input-in-cents />
  <RmbPrice v-if="cents && Number.isSafeInteger(Number(cents))" :cents="Number(cents)" use-grouping />
  <JsonEditor v-model="settings" />
</template>
```

## 价格

- RmbPrice 的 cents 必填，类型为安全整数，单位分。示例显示 1,234.56元。showYuan 默认 true，showSymbol、integerOnly、useGrouping 默认 false。integerOnly 截去角分。列表列配置 render 为 rmb_price 时，这四项直接放在列上，整数文本也可回显。
- RmbPriceInput 用字符串绑定，只输入非负金额。界面始终以元编辑。默认模型单位为元，inputInCents 开启后绑定值 "123456" 显示 1234.56，输入 45.7 回写 "4570"。不要再乘除 100。整数元限制用 integerOnly，不能用它保证整数分。后台要求整数分时，提交前按接口约定检查小数位和数值范围，空值不要转成 0。
- 表单 uiType 23 的 inputInCents、showYuan、integerOnly 放在 ext_attribs。金额按分存储时显式启用 inputInCents。回填数字后，编辑产生字符串，检查后端接收类型。

## JSON

JsonEditor 使用 CodeMirror。表单 uiType 24 会直接绑定字段，建议 uiLayout 为 1。单独查看用 readonly。

| 初值 | 编辑时的模型行为 |
| --- | --- |
| 字符串 | 原样回写文本，允许暂时无效的 JSON |
| null 或 undefined | 初始为空，首次编辑后绑定字符串 |
| 普通对象 | 仅合法 JSON 对象可写回 |
| 数组 | 仅合法 JSON 数组可写回 |

新增记录若要求提交对象或数组，初始化为 {} 或 []。对象和数组模式下，无效或根类型不符的内容留在编辑器，模型保留上一次合法值。独立使用时保存前检查组件 ref 的 pending，表单渲染器已在校验时拦截未写回草稿。字符串模式需要强制合法时另做提交校验。校验按钮使用 JSON.parse，格式化以两个空格缩进。超出 JS 安全整数范围的编号建议使用字符串，避免解析和格式化时丢失精度。
