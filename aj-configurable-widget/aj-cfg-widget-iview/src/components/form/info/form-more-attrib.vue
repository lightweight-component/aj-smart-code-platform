<template>
  <Form class="more-attrib-form" :label-width="100" style="padding:0 10% 0 0" label-colon>
    <Row>
      <Col span="12">
      <FormItem label="是否禁用">
        <i-Switch v-model="extAttribs.disabled" />
        &nbsp;<Tooltip content="disabled 设置输入框为禁用状态" placement="right"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
      </FormItem>
      </Col>
      <Col span="12">
      <FormItem label="是否只读">
        <i-Switch v-model="extAttribs.isReadonly" />
        &nbsp;<Tooltip content="readonly 设置输入框为只读" placement="right"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
      </FormItem>
      </Col>
    </Row>

    <!-- 输入框 -->
    <Row v-if="isInput">
      <Col span="12">
      <FormItem label="最大长度">
        <Input type="text" class="more-attrib input small" v-model="extAttribs.maxlength" placeholder="最大输入长度" /> &nbsp;
        <Tooltip content="maxlength 最大输入长度" placement="right"><i class="ivu-icon ivu-icon-ios-help-circle-outline"></i>
        </Tooltip>
      </FormItem>
      </Col>
      <Col span="12">
      </Col>
    </Row>

    <Row v-if="isInput">
      <Col span="12">
      <FormItem label="清空按钮">
        <i-Switch v-model="extAttribs.clearable" />
        &nbsp;<Tooltip content="clearable 是否显示清空按钮" placement="right"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
      </FormItem>
      </Col>

      <Col span="12">
      <FormItem label="显示边框">
        <i-Switch v-model="extAttribs.border" />
        &nbsp;<Tooltip content="border 是否显示边框" placement="right"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
      </FormItem>
      </Col>
    </Row>

    <Row v-if="isInput">
      <Col span="12">
      <FormItem label="头部图标">
        <IconSelector />
      </FormItem>
      </Col>
      <Col span="12">
      <FormItem label="尾部图标">
        <IconSelector />
      </FormItem>
      </Col>
    </Row>

    <!-- 密码输入框 -->
    <FormItem v-if="row.uiType == 18" label="允许显示/隐藏密码">
      <Switch v-model="extAttribs.password" />
      &nbsp;<Tooltip content="开启属性 password 可以切换显示隐藏密码" placement="right"><i
          class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
    </FormItem>

    <!-- 多行文本 -->
    <FormItem v-if="row.uiType == 6" label="行数/高度">
      <Input type="number" class="more-attrib input small" v-model="extAttribs.rows" placeholder="文本域默认行数" />&nbsp;
      <Tooltip content="rows 文本域默认行数" placement="right"><i class="ivu-icon ivu-icon-ios-help-circle-outline"></i>
      </Tooltip>
    </FormItem>

    <Row v-if="row.uiType == 6">
      <Col span="12">
      <FormItem label="字数统计">
        <Switch v-model="extAttribs.showWordLimit" />&nbsp;
        <Tooltip content="show-word-limit 是否显示输入字数统计，可以配合 maxlength 使用" placement="right" :transfer="true"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
      </FormItem>
      </Col>
      <Col span="12">
      <FormItem label="自适应内容高度">
        <Switch v-model="extAttribs.autosize" />&nbsp;
        <Tooltip content="autosize 自适应内容高度" placement="right"><i class="ivu-icon ivu-icon-ios-help-circle-outline"></i>
        </Tooltip>
      </FormItem>
      </Col>
    </Row>

    <template v-if="row.uiType == 27">
      <FormItem label="按钮文字">
        <Input v-model="extAttribs.buttonText" :placeholder="row.label" />
      </FormItem>
      <FormItem label="按钮标识">
        <Input v-model="extAttribs.buttonKey" :placeholder="row.name" />
      </FormItem>
      <FormItem label="按钮图标">
        <IconSelector :data="extAttribs.buttonIcon" placeholder="例如 md-refresh" @on-change="extAttribs.buttonIcon = $event" />
      </FormItem>
      <Row>
        <Col span="12">
          <FormItem label="按钮类型">
            <Select :model-value="extAttribs.buttonType || 'default'" transfer @update:model-value="extAttribs.buttonType = $event">
              <Option v-for="(name, key) in buttonTypes" :key="key" :value="key">{{ name }}</Option>
            </Select>
          </FormItem>
        </Col>
        <Col span="12">
          <FormItem label="按钮大小">
            <Select :model-value="extAttribs.buttonSize || 'default'" transfer @update:model-value="extAttribs.buttonSize = $event">
              <Option value="small">小号</Option>
              <Option value="default">默认</Option>
              <Option value="large">大号</Option>
            </Select>
          </FormItem>
        </Col>
        <Col span="12">
          <FormItem label="隐藏标签"><i-Switch v-model="extAttribs.hideLabel" /></FormItem>
        </Col>
        <Col span="12">
          <FormItem label="查看时显示"><i-Switch v-model="extAttribs.showInView" /></FormItem>
        </Col>
      </Row>
    </template>

    <template v-if="row.uiType == 26">
      <FormItem label="选择器标识">
        <Input v-model="extAttribs.pickerKey" :placeholder="'默认使用字段名 ' + row.name" />
      </FormItem>
      <FormItem label="外显名称字段">
        <Input v-model="extAttribs.displayField" placeholder="如 userName，保存 ID 的字段仍为当前字段" />
      </FormItem>
      <FormItem label="弹窗标题">
        <Input v-model="extAttribs.pickerTitle" :placeholder="'选择' + row.label" />
      </FormItem>
      <FormItem label="弹窗宽度">
        <InputNumber v-model="extAttribs.pickerWidth" :min="1" placeholder="800" /> px
      </FormItem>
      <FormItem label="允许清空">
        <i-Switch :model-value="extAttribs.clearable ?? true" @update:model-value="extAttribs.clearable = $event" />
      </FormItem>
      <FormItem label="提交外显名称">
        <i-Switch v-model="extAttribs.saveDisplayField" />
      </FormItem>
    </template>

    <FormItem v-if="row.uiType == 25" label="树状数据接口">
      <Input v-model="extAttribs.treeApi" placeholder="例如 /api/category/tree" clearable />
      <div>节点使用 title、value 或 name、id，子节点放在 children 中。</div>
    </FormItem>

    <Row v-if="row.uiType == 22">
      <Col span="12">
      <FormItem label="数据字典父 id">
        <Input type="text" v-model="extAttribs.dataDictId" style="width: 80px;" />&nbsp;
        <Tooltip content="指定展示哪些数据字典，若不指定则展示全部" placement="right" :transfer="true"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
      </FormItem>
      </Col>
      <Col span="12">
      <FormItem label="保存 id 字段">
        <Input type="text" v-model="extAttribs.dataDictIdField" style="width: 80px;" />&nbsp;
        <Tooltip content="数据字典的 id 保存在哪个字段" placement="right"><i class="ivu-icon ivu-icon-ios-help-circle-outline"></i>
        </Tooltip>
      </FormItem>
      </Col>
    </Row>
    <Row v-if="row.uiType == 9">
      <Col span="24">
      <FormItem label="上传地址">
        <Input type="text" placeholder="文件上传地址，必填" v-model="extAttribs.uploadUrl" style="width: 90%" />&nbsp;
        <Tooltip content="文件上传地址，必填" placement="right" :transfer="true"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline"></i></Tooltip>
      </FormItem>
      </Col>

    </Row>

    <FormItem v-if="row.uiType == 6" label="行数/高度">
      <Input type="number" class="more-attrib input small" v-model="extAttribs.rows" placeholder="文本域默认行数" />&nbsp;
      <Tooltip content="rows 文本域默认行数" placement="right"><i class="ivu-icon ivu-icon-ios-help-circle-outline"></i>
      </Tooltip>
    </FormItem>

    <template v-if="row.uiType == 23">
      <FormItem label="金额按分存储">
        <i-Switch v-model="extAttribs.inputInCents" />
        &nbsp;<span>界面按元输入，表单值以分保存</span>
      </FormItem>
      <FormItem label="显示金额单位">
        <i-Switch :model-value="extAttribs.showYuan ?? true" @update:model-value="extAttribs.showYuan = $event" />
        &nbsp;<span>右侧显示「元」</span>
      </FormItem>
      <FormItem label="只允许整数">
        <i-Switch v-model="extAttribs.integerOnly" />
        &nbsp;<span>开启后隐藏已有金额的小数部分</span>
      </FormItem>
    </template>

    <FormItem v-if="row.uiType == 2 || row.uiType == 3 || row.uiType == 4" label="候选数据">
      <CandidateData :ext-attribs="extAttribs" />
    </FormItem>
  </Form>
</template>

<script setup lang="ts">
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

.more-attrib-form :deep(.ivu-form-item-content) {
  color: gray;
}
</style>
