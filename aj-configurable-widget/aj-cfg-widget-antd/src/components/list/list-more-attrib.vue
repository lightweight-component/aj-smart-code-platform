<template>
  <AForm :label-col="{ style: { width: '120px' } }" style="padding:0 10% 0 0">
    <AFormItem label="人民币价格" v-if="row.render === 'rmb_price'">
      <div>原始金额以分为单位，按元显示。</div>
      <ACheckbox :checked="row.showYuan ?? true" @update:checked="row.showYuan = Boolean($event)">显示「元」</ACheckbox>
      <ACheckbox v-model:checked="row.showSymbol">显示「￥」</ACheckbox>
      <ACheckbox v-model:checked="row.integerOnly">只显示整数元</ACheckbox>
      <ACheckbox v-model:checked="row.useGrouping">千位分隔</ACheckbox>
    </AFormItem>

    <AFormItem label="自定义渲染" v-if="row.render == 'render'">

      <label>
        <input type="radio" v-model="row.isCode" :value="false" /> 自定义键值对
      </label>

      <div ref="mappingBox" :class="{ box: true }">
        <ul>
          <li>
            <div class="id"><b>值</b></div>
            <div class="name"><b>外显名称</b></div>
            <div class="isChecked"><b>删除</b></div>
          </li>
          <li v-for="(item, index) in row.customRenderKV" :key="index">
            <div class="id">
              <input v-model="item.value" />
            </div>
            <div class="name"><input v-model="item.name" /></div>
            <div class="isChecked">

              <div><a title="删除数据" @click="del(index)">⨯</a></div>
            </div>
          </li>
        </ul>
        <div class="plus" title="添加数据" @click="add">✚</div>
      </div>

      <label>
        <input type="radio" v-model="row.isCode" :value="true" /> 自定义渲染函数
      </label>

      <ATextarea v-model:value="row.customRender" :rows="5" :disabled="!row.isCode" />

      <label>
        <ASwitch v-model:checked="row.isBorder" /> 边框样式
      </label>
    </AFormItem>

    <AFormItem label="自定义点击事件" v-if="row.render == 'clk_event'">
      <ATextarea v-model:value="row.clkEvent" :rows="5" />
    </AFormItem>
  </AForm>
</template>

<script setup lang="ts">
import { Form as AForm, FormItem as AFormItem, Checkbox as ACheckbox, Textarea as ATextarea, Switch as ASwitch } from "ant-design-vue";

import { nextTick, useTemplateRef, type PropType } from "vue";
import type { TableColumn } from "../../types/list-widget";

const props = defineProps({
  row: { type: Object as PropType<Partial<TableColumn>>, default: () => ({}) }, // 当前正在编辑的列配置
});

const mappingBox = useTemplateRef<HTMLDivElement>("mappingBox"); // 新增键值对后用于聚焦输入框

async function add(): Promise<void> {
  props.row.customRenderKV ??= [];
  props.row.customRenderKV.push({ value: "", name: "" });

  await nextTick();
  const inputs = mappingBox.value?.querySelectorAll<HTMLInputElement>(".id input");
  inputs?.[inputs.length - 1]?.focus();
}

function del(index: number): void {
  props.row.customRenderKV?.splice(index, 1);
}
</script>

<style lang="less" scoped>
.more-attrib.input {
  width: 260px;
}

.more-attrib.input.small {
  width: 100px;
}

ul {
  width: 350px;
  max-height: 400px;
  // margin: 30px 0;
  border: 1px solid lightgray;
  overflow-x: auto;
}

li {
  list-style: none;

  &:hover {
    color: black;

    .isChecked {
      a {
        display: inline;
      }
    }
  }

  &:nth-child(odd) {
    background-color: #f0f0f0;
  }

  &>div {
    display: inline-block;
    width: 33%;
    text-align: center;

    div {
      width: 20px;
      display: inline-block;
    }

    input {
      border: none;
      text-align: center;
      width: 90%;
      background-color: transparent;
      outline: none;
    }
  }

  .isChecked {
    a {
      // display: none;
      color: red;
    }
  }
}

.box {
  position: relative;

  .plus {
    color: green;
    position: absolute;
    right: 0;
    bottom: 0;
    cursor: pointer;
  }

  &.disabled {
    filter: grayscale(1) opacity(0.4);
  }
}
</style>
