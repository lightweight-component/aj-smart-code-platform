<template>
  <ElForm class="more-attrib-form" :label-width="100" style="padding:0 10% 0 0">
    <ElRow>
      <ElCol :span="12">
      <ElFormItem label="是否禁用">
        <ElSwitch v-model="extAttribs.disabled" />
        &nbsp;<ElTooltip content="disabled 设置输入框为禁用状态" placement="right"><span>ⓘ</span></ElTooltip>
      </ElFormItem>
      </ElCol>
      <ElCol :span="12">
      <ElFormItem label="是否只读">
        <ElSwitch v-model="extAttribs.isReadonly" />
        &nbsp;<ElTooltip content="readonly 设置输入框为只读" placement="right"><span>ⓘ</span></ElTooltip>
      </ElFormItem>
      </ElCol>
    </ElRow>

    <ElRow v-if="isInput">
      <ElCol :span="12">
      <ElFormItem label="最大长度">
        <ElInput type="text" class="more-attrib input small" v-model="extAttribs.maxlength" placeholder="最大输入长度" /> &nbsp;
        <ElTooltip content="maxlength 最大输入长度" placement="right"><span>ⓘ</span>
        </ElTooltip>
      </ElFormItem>
      </ElCol>
      <ElCol :span="12">
      </ElCol>
    </ElRow>

    <ElRow v-if="isInput">
      <ElCol :span="12">
      <ElFormItem label="清空按钮">
        <ElSwitch v-model="extAttribs.clearable" />
        &nbsp;<ElTooltip content="clearable 是否显示清空按钮" placement="right"><span>ⓘ</span></ElTooltip>
      </ElFormItem>
      </ElCol>

      <ElCol :span="12">
      <ElFormItem label="显示边框">
        <ElSwitch v-model="extAttribs.border" />
        &nbsp;<ElTooltip content="border 是否显示边框" placement="right"><span>ⓘ</span></ElTooltip>
      </ElFormItem>
      </ElCol>
    </ElRow>

    <ElRow v-if="isInput">
      <ElCol :span="12">
      <ElFormItem label="头部图标">
        <IconSelector />
      </ElFormItem>
      </ElCol>
      <ElCol :span="12">
      <ElFormItem label="尾部图标">
        <IconSelector />
      </ElFormItem>
      </ElCol>
    </ElRow>

    <ElFormItem v-if="row.uiType == 18" label="允许显示/隐藏密码">
      <ElSwitch v-model="extAttribs.password" />
      &nbsp;<ElTooltip content="开启属性 password 可以切换显示隐藏密码" placement="right"><span>ⓘ</span></ElTooltip>
    </ElFormItem>

    <ElFormItem v-if="row.uiType == 6" label="行数/高度">
      <ElInput type="number" class="more-attrib input small" v-model="extAttribs.rows" placeholder="文本域默认行数" />&nbsp;
      <ElTooltip content="rows 文本域默认行数" placement="right"><span>ⓘ</span>
      </ElTooltip>
    </ElFormItem>

    <ElRow v-if="row.uiType == 6">
      <ElCol :span="12">
      <ElFormItem label="字数统计">
        <ElSwitch v-model="extAttribs.showWordLimit" />&nbsp;
        <ElTooltip content="show-word-limit 是否显示输入字数统计，可以配合 maxlength 使用" placement="right"><span>ⓘ</span></ElTooltip>
      </ElFormItem>
      </ElCol>
      <ElCol :span="12">
      <ElFormItem label="自适应内容高度">
        <ElSwitch v-model="extAttribs.autosize" />&nbsp;
        <ElTooltip content="autosize 自适应内容高度" placement="right"><span>ⓘ</span>
        </ElTooltip>
      </ElFormItem>
      </ElCol>
    </ElRow>

    <template v-if="row.uiType == 27">
      <ElFormItem label="按钮文字">
        <ElInput v-model="extAttribs.buttonText" :placeholder="row.label" />
      </ElFormItem>
      <ElFormItem label="按钮标识">
        <ElInput v-model="extAttribs.buttonKey" :placeholder="row.name" />
      </ElFormItem>
      <ElFormItem label="按钮图标">
        <IconSelector :data="extAttribs.buttonIcon" placeholder="例如 md-refresh" @on-change="extAttribs.buttonIcon = $event" />
      </ElFormItem>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="按钮类型">
            <ElSelect :model-value="extAttribs.buttonType || 'default'" @update:model-value="extAttribs.buttonType = $event">
              <ElOption v-for="(name, key) in buttonTypes" :key="key" :value="key" :label="name" />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="按钮大小">
            <ElSelect :model-value="extAttribs.buttonSize || 'default'" @update:model-value="extAttribs.buttonSize = $event">
              <ElOption value="small" label="小号" />
              <ElOption value="default" label="默认" />
              <ElOption value="large" label="大号" />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="隐藏标签"><ElSwitch v-model="extAttribs.hideLabel" /></ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="查看时显示"><ElSwitch v-model="extAttribs.showInView" /></ElFormItem>
        </ElCol>
      </ElRow>
    </template>

    <template v-if="row.uiType == 26">
      <ElFormItem label="选择器标识">
        <ElInput v-model="extAttribs.pickerKey" :placeholder="'默认使用字段名 ' + row.name" />
      </ElFormItem>
      <ElFormItem label="外显名称字段">
        <ElInput v-model="extAttribs.displayField" placeholder="如 userName，保存 ID 的字段仍为当前字段" />
      </ElFormItem>
      <ElFormItem label="弹窗标题">
        <ElInput v-model="extAttribs.pickerTitle" :placeholder="'选择' + row.label" />
      </ElFormItem>
      <ElFormItem label="弹窗宽度">
        <ElInputNumber v-model="extAttribs.pickerWidth" :min="1" placeholder="800" /> px
      </ElFormItem>
      <ElFormItem label="允许清空">
        <ElSwitch :model-value="extAttribs.clearable ?? true" @update:model-value="extAttribs.clearable = $event" />
      </ElFormItem>
      <ElFormItem label="提交外显名称">
        <ElSwitch v-model="extAttribs.saveDisplayField" />
      </ElFormItem>
    </template>

    <ElFormItem v-if="row.uiType == 25" label="树状数据接口">
      <ElInput v-model="extAttribs.treeApi" placeholder="例如 /api/category/tree" clearable />
      <div>节点使用 title、value 或 name、id，子节点放在 children 中。</div>
    </ElFormItem>

    <ElRow v-if="row.uiType == 22">
      <ElCol :span="12">
      <ElFormItem label="数据字典父 id">
        <ElInput type="text" v-model="extAttribs.dataDictId" style="width: 80px;" />&nbsp;
        <ElTooltip content="指定展示哪些数据字典，若不指定则展示全部" placement="right"><span>ⓘ</span></ElTooltip>
      </ElFormItem>
      </ElCol>
      <ElCol :span="12">
      <ElFormItem label="保存 id 字段">
        <ElInput type="text" v-model="extAttribs.dataDictIdField" style="width: 80px;" />&nbsp;
        <ElTooltip content="数据字典的 id 保存在哪个字段" placement="right"><span>ⓘ</span>
        </ElTooltip>
      </ElFormItem>
      </ElCol>
    </ElRow>
    <ElRow v-if="row.uiType == 9">
      <ElCol :span="24">
      <ElFormItem label="上传地址">
        <ElInput type="text" placeholder="文件上传地址，必填" v-model="extAttribs.uploadUrl" style="width: 90%" />&nbsp;
        <ElTooltip content="文件上传地址，必填" placement="right"><span>ⓘ</span></ElTooltip>
      </ElFormItem>
      </ElCol>

    </ElRow>

    <template v-if="row.uiType == 23">
      <ElFormItem label="金额按分存储">
        <ElSwitch v-model="extAttribs.inputInCents" />
        &nbsp;<span>界面按元输入，表单值以分保存</span>
      </ElFormItem>
      <ElFormItem label="显示金额单位">
        <ElSwitch :model-value="extAttribs.showYuan ?? true" @update:model-value="extAttribs.showYuan = $event" />
        &nbsp;<span>右侧显示「元」</span>
      </ElFormItem>
      <ElFormItem label="只允许整数">
        <ElSwitch v-model="extAttribs.integerOnly" />
        &nbsp;<span>开启后隐藏已有金额的小数部分</span>
      </ElFormItem>
    </template>

    <ElFormItem v-if="row.uiType == 2 || row.uiType == 3 || row.uiType == 4" label="候选数据">
      <CandidateData :ext-attribs="extAttribs" />
    </ElFormItem>
  </ElForm>
</template>

<script setup lang="ts">
import { ElForm, ElRow, ElCol, ElFormItem, ElSwitch, ElTooltip, ElInput, ElSelect, ElOption, ElInputNumber } from "element-plus";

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

.more-attrib-form :deep(.el-form-item__content) {
  color: gray;
}
</style>
