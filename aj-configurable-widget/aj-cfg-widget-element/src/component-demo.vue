<template>
  <Card header="JSON 编辑器" style="margin-bottom: 16px">
    <JsonEditor v-model="jsonText" />
  </Card>
  <Card header="人民币价格">
    <div class="demo">
      <div>
        <p>价格输入框 · RmbPriceInput</p>
        <RmbPriceInput v-model="cents" input-in-cents :show-yuan="showYuan" :show-symbol="showSymbol"
          :integer-only="integerOnly" />
        <small>绑定值（分） {{ cents || '未填写' }}</small>
      </div>
      <div>
        <p>价格显示 · RmbPrice</p>
        <strong v-if="cents && Number.isSafeInteger(Number(cents))">
          <RmbPrice :cents="Number(cents)" :show-yuan="showYuan" :show-symbol="showSymbol"
            :integer-only="integerOnly" :use-grouping="useGrouping" />
        </strong>
        <span v-else>{{ cents ? '请确保分值为安全整数' : '请输入金额' }}</span>
      </div>
    </div>
    <Divider />
    <Checkbox v-model="showYuan">显示「元」</Checkbox>
    <Checkbox v-model="showSymbol">显示「￥」</Checkbox>
    <Checkbox v-model="integerOnly">只显示整数元</Checkbox>
    <Checkbox v-model="useGrouping">千位分隔（仅显示组件）</Checkbox>
  </Card>
</template>

<script setup lang="ts">
import { ElCard as Card, ElDivider as Divider, ElCheckbox as Checkbox } from "element-plus";
import { ref, type Ref } from "vue";
import JsonEditor from "./components/component/json-editor.vue";
import RmbPrice from "./components/component/rmb-price.vue";
import RmbPriceInput from "./components/component/rmb-price-input.vue";

const jsonText: Ref<string> = ref('{"name":"商品价格","cents":123456,"tags":["人民币","元"]}'); // JSON 示例文本
const cents: Ref<string> = ref("123456"); // 输入框和显示组件共用的金额，单位为分
const showYuan: Ref<boolean> = ref(true); // 显示单位
const showSymbol: Ref<boolean> = ref(false); // 显示人民币符号
const integerOnly: Ref<boolean> = ref(false); // 只显示整数元
const useGrouping: Ref<boolean> = ref(false); // 显示千位分隔符
</script>

<style scoped>
.demo {
  display: flex;
  flex-wrap: wrap;
  gap: 24px 64px;
}

.demo p { margin-bottom: 10px; }
.demo small { display: block; margin-top: 8px; color: #657180; }
.demo strong { font-size: 24px; color: #17233d; }
</style>
