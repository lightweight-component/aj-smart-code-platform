<template>
  <ElFormItem :label="options.hideLabel ? undefined : field.label" :label-width="options.hideLabel ? 0 : undefined">
    <ElButton native-type="button" :type="buttonType" :text="options.buttonType === 'text'" :class="{ dashed: options.buttonType === 'dashed' }" :size="options.buttonSize || 'default'"
      :icon="resolveIcon(options.buttonIcon)" :disabled="locked" :loading="loading" @click="click">
      {{ options.buttonText || field.label }}
    </ElButton>
  </ElFormItem>
</template>

<script setup lang="ts">
import { ElFormItem, ElButton } from "element-plus";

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
const buttonType = computed(() => {
  const type = options.value.buttonType;
  return type === 'error' ? 'danger' : type === 'dashed' || type === 'text' ? 'default' : type;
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

<style scoped>.dashed { border-style: dashed; }</style>
