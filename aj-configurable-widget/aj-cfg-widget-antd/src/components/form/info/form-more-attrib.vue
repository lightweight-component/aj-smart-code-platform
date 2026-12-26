<template>
  <AForm class="more-attrib-form" :label-col="{ style: { width: '100px' } }" style="padding:0 10% 0 0">
    <ARow>
      <ACol :span="12">
      <AFormItem label="是否禁用">
        <ASwitch v-model:checked="extAttribs.disabled" />
        &nbsp;<ATooltip title="disabled 设置输入框为禁用状态" placement="right"><span>ⓘ</span></ATooltip>
      </AFormItem>
      </ACol>
      <ACol :span="12">
      <AFormItem label="是否只读">
        <ASwitch v-model:checked="extAttribs.isReadonly" />
        &nbsp;<ATooltip title="readonly 设置输入框为只读" placement="right"><span>ⓘ</span></ATooltip>
      </AFormItem>
      </ACol>
    </ARow>

    <ARow v-if="isInput">
      <ACol :span="12">
      <AFormItem label="最大长度">
        <AInput type="text" class="more-attrib input small" v-model:value="extAttribs.maxlength" placeholder="最大输入长度" /> &nbsp;
        <ATooltip title="maxlength 最大输入长度" placement="right"><span>ⓘ</span>
        </ATooltip>
      </AFormItem>
      </ACol>
      <ACol :span="12">
      </ACol>
    </ARow>

    <ARow v-if="isInput">
      <ACol :span="12">
      <AFormItem label="清空按钮">
        <ASwitch v-model:checked="extAttribs.clearable" />
        &nbsp;<ATooltip title="clearable 是否显示清空按钮" placement="right"><span>ⓘ</span></ATooltip>
      </AFormItem>
      </ACol>

      <ACol :span="12">
      <AFormItem label="显示边框">
        <ASwitch v-model:checked="extAttribs.border" />
        &nbsp;<ATooltip title="border 是否显示边框" placement="right"><span>ⓘ</span></ATooltip>
      </AFormItem>
      </ACol>
    </ARow>

    <ARow v-if="isInput">
      <ACol :span="12">
      <AFormItem label="头部图标">
        <IconSelector />
      </AFormItem>
      </ACol>
      <ACol :span="12">
      <AFormItem label="尾部图标">
        <IconSelector />
      </AFormItem>
      </ACol>
    </ARow>

    <AFormItem v-if="row.uiType == 18" label="允许显示/隐藏密码">
      <ASwitch v-model:checked="extAttribs.password" />
      &nbsp;<ATooltip title="开启属性 password 可以切换显示隐藏密码" placement="right"><span>ⓘ</span></ATooltip>
    </AFormItem>

    <AFormItem v-if="row.uiType == 6" label="行数/高度">
      <AInput type="number" class="more-attrib input small" v-model:value="extAttribs.rows" placeholder="文本域默认行数" />&nbsp;
      <ATooltip title="rows 文本域默认行数" placement="right"><span>ⓘ</span>
      </ATooltip>
    </AFormItem>

    <ARow v-if="row.uiType == 6">
      <ACol :span="12">
      <AFormItem label="字数统计">
        <ASwitch v-model:checked="extAttribs.showWordLimit" />&nbsp;
        <ATooltip title="show-word-limit 是否显示输入字数统计，可以配合 maxlength 使用" placement="right"><span>ⓘ</span></ATooltip>
      </AFormItem>
      </ACol>
      <ACol :span="12">
      <AFormItem label="自适应内容高度">
        <ASwitch v-model:checked="extAttribs.autosize" />&nbsp;
        <ATooltip title="autosize 自适应内容高度" placement="right"><span>ⓘ</span>
        </ATooltip>
      </AFormItem>
      </ACol>
    </ARow>

    <template v-if="row.uiType == 27">
      <AFormItem label="按钮文字">
        <AInput v-model:value="extAttribs.buttonText" :placeholder="row.label" />
      </AFormItem>
      <AFormItem label="按钮标识">
        <AInput v-model:value="extAttribs.buttonKey" :placeholder="row.name" />
      </AFormItem>
      <AFormItem label="按钮图标">
        <IconSelector :data="extAttribs.buttonIcon" placeholder="例如 ReloadOutlined" @on-change="extAttribs.buttonIcon = $event" />
      </AFormItem>
      <ARow>
        <ACol :span="12">
          <AFormItem label="按钮类型">
            <ASelect :value="extAttribs.buttonType || 'default'" @update:value="extAttribs.buttonType = $event">
              <ASelectOption v-for="(name, key) in buttonTypes" :key="key" :value="key">{{ name }}</ASelectOption>
            </ASelect>
          </AFormItem>
        </ACol>
        <ACol :span="12">
          <AFormItem label="按钮大小">
            <ASelect :value="extAttribs.buttonSize || 'default'" @update:value="extAttribs.buttonSize = $event">
              <ASelectOption value="small">小号</ASelectOption>
              <ASelectOption value="default">默认</ASelectOption>
              <ASelectOption value="large">大号</ASelectOption>
            </ASelect>
          </AFormItem>
        </ACol>
        <ACol :span="12">
          <AFormItem label="隐藏标签"><ASwitch v-model:checked="extAttribs.hideLabel" /></AFormItem>
        </ACol>
        <ACol :span="12">
          <AFormItem label="查看时显示"><ASwitch v-model:checked="extAttribs.showInView" /></AFormItem>
        </ACol>
      </ARow>
    </template>

    <template v-if="row.uiType == 26">
      <AFormItem label="选择器标识">
        <AInput v-model:value="extAttribs.pickerKey" :placeholder="'默认使用字段名 ' + row.name" />
      </AFormItem>
      <AFormItem label="外显名称字段">
        <AInput v-model:value="extAttribs.displayField" placeholder="如 userName，保存 ID 的字段仍为当前字段" />
      </AFormItem>
      <AFormItem label="弹窗标题">
        <AInput v-model:value="extAttribs.pickerTitle" :placeholder="'选择' + row.label" />
      </AFormItem>
      <AFormItem label="弹窗宽度">
        <AInputNumber v-model:value="extAttribs.pickerWidth" :min="1" placeholder="800" /> px
      </AFormItem>
      <AFormItem label="允许清空">
        <ASwitch :checked="extAttribs.clearable ?? true" @update:checked="extAttribs.clearable = $event" />
      </AFormItem>
      <AFormItem label="提交外显名称">
        <ASwitch v-model:checked="extAttribs.saveDisplayField" />
      </AFormItem>
    </template>

    <AFormItem v-if="row.uiType == 25" label="树状数据接口">
      <AInput v-model:value="extAttribs.treeApi" placeholder="例如 /api/category/tree" allow-clear />
      <div>节点使用 title、value 或 name、id，子节点放在 children 中。</div>
    </AFormItem>

    <ARow v-if="row.uiType == 22">
      <ACol :span="12">
      <AFormItem label="数据字典父 id">
        <AInput type="text" v-model:value="extAttribs.dataDictId" style="width: 80px;" />&nbsp;
        <ATooltip title="指定展示哪些数据字典，若不指定则展示全部" placement="right"><span>ⓘ</span></ATooltip>
      </AFormItem>
      </ACol>
      <ACol :span="12">
      <AFormItem label="保存 id 字段">
        <AInput type="text" v-model:value="extAttribs.dataDictIdField" style="width: 80px;" />&nbsp;
        <ATooltip title="数据字典的 id 保存在哪个字段" placement="right"><span>ⓘ</span>
        </ATooltip>
      </AFormItem>
      </ACol>
    </ARow>
    <ARow v-if="row.uiType == 9">
      <ACol :span="24">
      <AFormItem label="上传地址">
        <AInput type="text" placeholder="文件上传地址，必填" v-model:value="extAttribs.uploadUrl" style="width: 90%" />&nbsp;
        <ATooltip title="文件上传地址，必填" placement="right"><span>ⓘ</span></ATooltip>
      </AFormItem>
      </ACol>

    </ARow>

    <template v-if="row.uiType == 23">
      <AFormItem label="金额按分存储">
        <ASwitch v-model:checked="extAttribs.inputInCents" />
        &nbsp;<span>界面按元输入，表单值以分保存</span>
      </AFormItem>
      <AFormItem label="显示金额单位">
        <ASwitch :checked="extAttribs.showYuan ?? true" @update:checked="extAttribs.showYuan = $event" />
        &nbsp;<span>右侧显示「元」</span>
      </AFormItem>
      <AFormItem label="只允许整数">
        <ASwitch v-model:checked="extAttribs.integerOnly" />
        &nbsp;<span>开启后隐藏已有金额的小数部分</span>
      </AFormItem>
    </template>

    <AFormItem v-if="row.uiType == 2 || row.uiType == 3 || row.uiType == 4" label="候选数据">
      <CandidateData :ext-attribs="extAttribs" />
    </AFormItem>
  </AForm>
</template>

<script setup lang="ts">
import { Form as AForm, Row as ARow, Col as ACol, FormItem as AFormItem, Switch as ASwitch, Tooltip as ATooltip, Input as AInput, Select as ASelect, SelectOption as ASelectOption, InputNumber as AInputNumber } from "ant-design-vue";

import { computed, type ComputedRef } from "vue";
import IconSelector from "../../common/icon-select.vue";
import CandidateData from "./candidate-data.vue";

const buttonTypes = {
  default: "默认", primary: "主按钮", dashed: "虚线", text: "文字",
  info: "信息", success: "成功", warning: "警告", error: "错误",
} as const;

const props = defineProps({
  row: { type: Object, default: () => ({ ext_attribs: {} }) }, // 当前字段配置
  extAttribs: { type: Object, required: true, default: () => ({ ext_attribs: {} }) }, // 字段的扩展属性
});

const isInput: ComputedRef<boolean> = computed(() =>
  [1, 18, 11, 6, 16, 12, 13].includes(Number(props.row.uiType)),
);
</script>

<style lang="less" scoped>
.more-attrib.input {
  width: 260px;
}

.more-attrib.input.small {
  width: 100px;
}

.more-attrib-form :deep(.ant-form-item-control-input-content) {
  color: gray;
}
</style>
