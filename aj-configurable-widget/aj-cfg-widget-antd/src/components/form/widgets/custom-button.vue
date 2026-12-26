<template>
  <AFormItem :label="options.hideLabel ? undefined : field.label" :label-col="options.hideLabel ? { span: 0 } : undefined">
    <AButton html-type="button" :type="buttonType" :danger="options.buttonType === 'error'" :class="options.buttonType" :size="options.buttonSize === 'default' ? 'middle' : options.buttonSize"
       :disabled="locked" :loading="loading" @click="click">
      <template v-if="buttonIcon" #icon><component :is="buttonIcon" /></template>
      {{ options.buttonText || field.label }}
    </AButton>
  </AFormItem>
</template>

<script setup lang="ts">
import { FormItem as AFormItem, Button as AButton } from "ant-design-vue";

import { resolveIcon } from "../../common/icons";
import { computed, inject, ref, watch, type ComputedRef, type Ref } from "vue";

import { formButtonKey, type FormButtonField, type FormButtonOptions } from "./custom-button";

const props = defineProps<{
  field: FormButtonField; // 当前按钮字段
  data: Record<string, unknown>; // 与表单共用的响应式数据
}>();

const dispatch = inject(formButtonKey, null);
const loading: Ref<boolean> = ref(false); // 当前按钮的异步操作状态
const options: ComputedRef<FormButtonOptions> = computed(() => props.field.ext_attribs ?? {});
const buttonIcon = computed(() => resolveIcon(options.value.buttonIcon));
const buttonType = computed(() => {
  const type = options.value.buttonType;
  return type === 'primary' || type === 'text' || type === 'dashed' ? type : 'default';
});
const locked: ComputedRef<boolean> = computed(() => !!(loading.value || options.value.disabled || options.value.isReadonly));

watch([() => props.data, () => props.field], () => { loading.value = false; });

function click(): void {
  if (locked.value || !dispatch)
    return;

  const { field, data } = props;
  dispatch({
    buttonKey: options.value.buttonKey?.trim() || field.name,
    field,
    data,
    setLoading(value) {
      if (props.data === data && props.field === field)
        loading.value = value;
    },
  });
}
</script>

<style scoped>.success { color: #389e0d; border-color: currentColor; } .warning { color: #ad6800; border-color: currentColor; } .info { color: #1677ff; border-color: currentColor; }</style>
