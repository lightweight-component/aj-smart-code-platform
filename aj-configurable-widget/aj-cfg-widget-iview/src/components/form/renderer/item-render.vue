<template>
  <CustomButton v-if="item.uiType == 27" :field="item" :data="data" />
  <FormItem v-else :label="item.label" :prop="item.name" :rules="validationRules">
    <!--      <Row>
        <Col span="18"> -->
    <!-- 查看模式（只读） -->
    <span v-if="status === 0">
      <span v-if="item.uiType == 8" v-html="data[item.name]" class="html-content"></span>
      <span v-else-if="item.uiType == 6" style="word-wrap: break-word;">{{ data[item.name] }}</span>
      <JsonEditor v-else-if="item.uiType == 24" :model-value="data[item.name]" readonly />
      <CustomPicker v-else-if="item.uiType == 26" :field="item" :data="data" readonly />
      <span v-else-if="item.uiType == 5 || item.uiType == 21">{{ formattedDate }}</span>
      <span v-else-if="item.uiType == 19">{{ entityStatusLabel }}</span>
      <span v-else>{{ data[item.name] }}</span>
    </span>

    <!-- 可写模式 -->
    <span v-if="status !== 0">
      <Input v-if="item.uiType == 1" type="text" v-model="data[item.name]" :placeholder="item.comment"
        :readonly="item.ext_attribs && item.ext_attribs.isReadonly" />

      <Input v-if="item.uiType == 6" type="textarea" v-model="data[item.name]" :placeholder="item.comment"
        style="width:100%;" />

      <JsonEditor v-if="item.uiType == 24" ref="jsonEditor" v-model="data[item.name]" />

      <!-- <HtmlEditor v-if="item.uiType == 8" :v-model="data[item.name]" @on-change="data[item.name] = $event" :is-ionicons="true" style="height:360px;"></HtmlEditor> -->

      <Input v-if="item.uiType == 11" type="number" v-model="data[item.name]" :placeholder="item.comment" />
      <RmbPriceInput v-if="item.uiType == 23" :model-value="priceValue" :placeholder="item.comment"
        :readonly="item.ext_attribs?.isReadonly" :disabled="item.ext_attribs?.disabled"
        :input-in-cents="item.ext_attribs?.inputInCents" :show-yuan="item.ext_attribs?.showYuan"
        :integer-only="item.ext_attribs?.integerOnly"
        @update:model-value="handleModelUpdate($event, item.name)" />
      <Input v-if="item.uiType == 18" type="password" v-model="data[item.name]" :placeholder="item.comment" />
      <Input v-if="item.uiType == 12" type="email" v-model="data[item.name]" :placeholder="item.comment" />

      <DatePicker v-if="item.uiType == 5" type="date" v-model="data[item.name]" placeholder="选择日期" style="width: 200px">
      </DatePicker>

      <Slider v-if="item.uiType == 10" v-model="data[item.name]" range />

      <span v-if="item.uiType == 7">
        <i-Switch v-model="switchValue" size="default" /> &nbsp;
        <Tooltip v-if="item.comment" :content="item.comment" placement="right"><i
            class="ivu-icon ivu-icon-ios-help-circle-outline" /></Tooltip>
      </span>

      <Select v-if="item.uiType == 2" v-model="data[item.name]">
        <Option v-for="(_item, index) in candidateOptions" :key="index" :value="_item.value">{{ _item.name }}</Option>
      </Select>

      <RadioGroup v-if="item.uiType == 3" v-model="data[item.name]">
        <Radio v-for="(_item, index) in candidateOptions" :key="index" :label="_item.value">
          <span>{{ _item.name }}</span>
        </Radio>
      </RadioGroup>

      <RadioGroup v-if="item.uiType == 15" v-model="data[item.name]">
        <Radio label="1">
          <span>男</span>
        </Radio>
        <Radio label="2">
          <span>女</span>
        </Radio>
        <Radio label="0">
          <span>未知</span>
        </Radio>
      </RadioGroup>

      <RadioGroup v-if="item.uiType == 19" v-model="data[item.name]">
        <Radio v-for="option in entityStatuses" :key="option.value" :label="option.value">
          <span>{{ option.name }}</span>
        </Radio>
      </RadioGroup>

      <span v-if="item.uiType == 21">{{ formattedDate }}</span>

      <TreeSelect v-if="item.uiType == 22" v-model="data[item.name]" :data="dataDictData" />
      <CustomPicker v-if="item.uiType == 26" :field="item" :data="data" />
      <RemoteTreeSelect v-if="item.uiType == 25" v-model="data[item.name]" :api="item.ext_attribs?.treeApi"
        :disabled="item.ext_attribs?.disabled || item.ext_attribs?.isReadonly" />

      <div v-if="item.uiType == 17">
        <img :src="data[item.name]" alt="图片" style="max-width: 90%;">
      </div>

      <CheckboxGroup v-if="item.uiType == 4" v-model="data[item.name]">
        <Checkbox v-for="(_item, index) in candidateOptions" :key="index" :label="_item.value">{{
          _item.name }}
        </Checkbox>
      </CheckboxGroup>

      <FileUpload v-if="item.uiType == 9" :upload-url="item.ext_attribs.uploadUrl" :value="data[item.name]"
        @update:model-value="handleModelUpdate($event, item.name)" />
    </span>
    <!--    </Col> <Col span="4" offset="1">
         <Button @click="handleRemove(index)">Delete</Button> 
        </Col> -->
    <!--      </Row> -->
  </FormItem>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch, type ComputedRef, type PropType, type Ref, type WritableComputedRef } from "vue";
import { Message } from "view-ui-plus";
import { requestResponse } from "../../../api/http";
import { runtimeConfig } from "../../../config/runtime";
import type { CandidateOption } from "../../../types/candidate-data";
import RmbPriceInput from "../../component/rmb-price-input.vue";
import JsonEditor from "../../component/json-editor.vue";
import { formatDate } from "../../common/utils";
import FileUpload from "../widgets/file-upload.vue";
import RemoteTreeSelect from "../widgets/remote-tree-select.vue";
import CustomPicker from "../widgets/custom-picker.vue";
import CustomButton from "../widgets/custom-button.vue";

type CandidateRow = Record<string, unknown>;

interface FieldValidationRule {
  required?: true;
  message: string;
  validator: (rule: unknown, value: unknown) => boolean;
}

interface CandidateApiConfig {
  api: string;
  keyField: string;
  valueField: string;
}

const props = defineProps({
  item: { type: Object as PropType<FormFactory_ItemConfig & { dataWidth?: number }>, required: true }, // 当前字段的渲染和校验配置
  data: { type: Object, required: true }, // 与外层 Form 共用的表单数据
  status: Number, // 0=查看，1=新增，2=修改
});

const dataDictData: Ref<Array<Record<string, unknown> & { name: string }>> = ref([]); // 树形数据字典
const remoteCandidateOptions: Ref<CandidateOption[]> = ref([]); // 接口返回的候选项
const jsonEditor: Ref<{ pending: boolean } | null> = ref(null); // 校验尚未写回表单的 JSON 草稿

const priceValue: ComputedRef<string> = computed(() => {
  const value: unknown = props.data[props.item.name];
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
});

// Switch 只接收布尔值，写回时保留接口原有的值类型。
const switchValue: WritableComputedRef<boolean> = computed({
  get(): boolean {
    const value: unknown = props.data[props.item.name];
    return value === true || value === 1 || value === "1" || value === "true";
  },
  set(checked: boolean): void {
    const name: string = props.item.name;
    const value: unknown = props.data[name];
    if (typeof value === "number")
      props.data[name] = Number(checked);
    else if (value === "0" || value === "1")
      props.data[name] = checked ? "1" : "0";
    else if (value === "true" || value === "false")
      props.data[name] = String(checked);
    else
      props.data[name] = checked;
  },
});

const validationRules: ComputedRef<FieldValidationRule[]> = computed(() => {
  if (props.status === 0)
    return [];

  const rules: FieldValidationRule[] = [];
  const label: string = props.item.label || props.item.name;

  if (props.item.uiType == 24) {
    rules.push({
      message: `${label}的 JSON 尚未写回，请校验并修正格式或类型`,
      validator: () => !jsonEditor.value?.pending,
    });
  }

  if (props.item.isNull === true) {
    rules.push({
      required: true,
      message: `${label}为必填项`,
      validator(_rule: unknown, value: unknown): boolean {
        if (typeof value === "string")
          return value.trim().length > 0;

        if (Array.isArray(value))
          return value.length > 0;

        return value != null;
      },
    });
  }

  const maxLength: number = Number(props.item.dataWidth ?? props.item.length);
  if (Number.isSafeInteger(maxLength) && maxLength > 0) {
    rules.push({
      message: `${label}不能超过 ${maxLength} 个字符`,
      validator(_rule: unknown, value: unknown): boolean {
        return typeof value !== "string" || Array.from(value).length <= maxLength;
      },
    });
  }

  return rules;
});

const candidateOptions: ComputedRef<CandidateOption[]> = computed(() => {
  const ext = props.item.ext_attribs;
  return Number(ext?.type) === 1 ? remoteCandidateOptions.value : (ext?.candidateData ?? []);
});

const candidateApiConfig: ComputedRef<CandidateApiConfig | null> = computed(() => {
  if (props.status === 0 || ![2, 3, 4].includes(Number(props.item.uiType)))
    return null;

  const ext = props.item.ext_attribs;
  if (Number(ext?.type) !== 1)
    return null;

  const { api, keyField, valueField } = ext;
  return api && keyField && valueField ? { api, keyField, valueField } : null;
});

const entityStatuses: readonly CandidateOption[] = [
  { value: -1, name: "草稿" },
  { value: 0, name: "正常" },
  { value: 1, name: "已删除" },
  { value: 2, name: "已禁用" },
];

const entityStatusLabel: ComputedRef<string> = computed(() => {
  const value: string = String(props.data[props.item.name] ?? "");
  return entityStatuses.find(option => String(option.value) === value)?.name ?? value;
});

const formattedDate: ComputedRef<string> = computed(() => {
  const value = props.data[props.item.name];
  if (value == null || value === "")
    return "";

  const dateOnly: boolean = Number(props.item.uiType) === 5;
  if (dateOnly && typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value))
    return value;

  const date: Date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : formatDate.call(date, dateOnly ? "yyyy-MM-dd" : "yyyy-MM-dd hh:mm:ss");
});

watch(candidateApiConfig, async (config, _previous, onCleanup) => {
  remoteCandidateOptions.value = [];
  if (!config)
    return;

  const controller: AbortController = new AbortController();
  const { signal } = controller;
  onCleanup(() => controller.abort());

  const { api, keyField, valueField } = config;
  try {
    const response = await requestResponse<CandidateRow[] | { list: CandidateRow[] }>(api, { signal });
    if (signal.aborted)
      return;

    if (!response.status)
      throw new Error(response.message || "获取候选数据失败");

    const rows = Array.isArray(response.data) ? response.data : response.data?.list;
    if (!Array.isArray(rows))
      throw new Error("候选数据接口未返回列表");

    remoteCandidateOptions.value = rows.flatMap(row => {
      const name = row?.[keyField];
      const value = row?.[valueField];

      if (name == null || (typeof value !== "string" && typeof value !== "number"))
        return [];

      return [{ name: String(name), value }];
    });
  } catch (error: unknown) {
    if (!signal.aborted)
      Message.error(error instanceof Error ? error.message : "获取候选数据失败");
  }
}, { immediate: true });

onMounted(async () => {
  if (Number(props.item.uiType) !== 22)
    return;

  const selectedId = props.data[props.item.name];
  const { dataDictId } = props.item.ext_attribs ?? {};

  try {
    const response = await requestResponse<Array<Record<string, unknown> & { name: string }>>(
      `${runtimeConfig.adminApiRoot}/data_dict/${dataDictId}`,
      { params: selectedId ? { selectedId } : undefined },
    );

    if (response.status) {
      dataDictData.value = response.data.map(item => ({
        ...item,
        title: item.name,
        expand: true,
      }));
    }
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "请求失败");
  }
});

function handleModelUpdate(value: string, name: string): void {
  props.data[name] = value;
}
</script>
