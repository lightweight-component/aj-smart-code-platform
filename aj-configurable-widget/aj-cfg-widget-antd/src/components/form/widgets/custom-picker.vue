<template>
  <span v-if="readonly">{{ label }}</span>
  <AInput v-else :value="label" readonly :disabled="options.disabled">
    <template #suffix><AButton v-if="label && !locked && options.clearable !== false" type="link" title="清空" @click="clear">×</AButton></template>
    <template #addonAfter>
      <AButton html-type="button" :aria-label="options.pickerTitle || '选择' + field.label"
        :disabled="locked || !openPicker" @click="open" ><template #icon><PlusOutlined /></template></AButton>
    </template>
  </AInput>
</template>

<script setup lang="ts">
import { Input as AInput, Button as AButton } from "ant-design-vue";
import { PlusOutlined } from "@ant-design/icons-vue";

import { computed, inject, readonly as readOnlyData, ref, watch, type ComputedRef, type Ref } from "vue";

import { displayKey, openPickerKey, type CustomPickerField, type CustomPickerOptions } from "./custom-picker";

const props = defineProps<{
  field: CustomPickerField; // 当前选择器字段配置
  data: Record<string, unknown>; // 与表单校验共用的数据
  readonly?: boolean; // 查看模式只输出名称
}>();

const openPicker = inject(openPickerKey, null);
const options: ComputedRef<CustomPickerOptions> = computed(() => props.field.ext_attribs ?? {});
const locked: ComputedRef<boolean> = computed(() => !!(props.readonly || options.value.disabled || options.value.isReadonly));
const key: ComputedRef<string> = computed(() => displayKey(props.field));
const value = computed(() => props.data[props.field.name]);
const localLabel: Ref<string> = ref(""); // 未配置外显字段时，仅在本次选择后显示名称
const label: ComputedRef<string> = computed(() => {
  const name = key.value ? props.data[key.value] : localLabel.value;
  return String(name || (value.value ?? ""));
});

watch([() => props.data, () => props.field, value], () => { localLabel.value = ""; }, { flush: "sync" });

function open(): void {
  if (locked.value || !openPicker)
    return;

  const id: unknown = value.value;
  openPicker({
    pickerKey: options.value.pickerKey?.trim() || props.field.name,
    field: props.field,
    value: typeof id === "string" || typeof id === "number" ? id : null,
    label: label.value,
    data: readOnlyData(props.data),
    select(result) {
      props.data[props.field.name] = result.value;
      if (key.value)
        props.data[key.value] = result.label;
      else
        localLabel.value = result.label;
    },
  });
}

function clear(): void {
  if (locked.value || options.value.clearable === false)
    return;
  props.data[props.field.name] = null;
  if (key.value)
    props.data[key.value] = "";
  localLabel.value = "";
}
</script>
