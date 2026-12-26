<template>
  <pre v-if="readonly" style="white-space: pre-wrap; overflow-wrap: anywhere;">{{ source }}</pre>
  <div v-else class="json-editor">
    <div class="editor-row">
      <Codemirror :model-value="source" @update:model-value="edit" :extensions="extensions"
        :style="{ height: '240px' }" />
      <div class="actions">
        <AButton size="small" html-type="button" @click="checkJson(false)">校验</AButton>
        <AButton size="small" html-type="button" type="primary" @click="checkJson(true)">格式化</AButton>
      </div>
    </div>
    <p role="status" :class="{ error: result?.error }">{{ result?.text === source ? result.message : "" }}</p>
  </div>
</template>

<script setup lang="ts">
import { Button as AButton } from "ant-design-vue";

import { json } from "@codemirror/lang-json";
import type { Extension } from "@codemirror/state";
import { basicSetup } from "codemirror";
import { ref, toRaw, watch, type Ref } from "vue";
import { Codemirror } from "vue-codemirror";

type JsonContainer = Record<string, unknown> | unknown[];
defineProps<{ readonly?: boolean }>(); // 查看模式只显示原文
const model = defineModel<string | JsonContainer | null>(); // 按传入类型回写，空值按字符串处理
const source: Ref<string> = ref(""); // 保留编辑中的原文和缩进
const pending: Ref<boolean> = ref(false); // 对象或数组草稿尚不能写回
let lastEmitted: JsonContainer | undefined;
const extensions: Extension[] = [basicSetup, json()];
const result: Ref<{ text: string; message: string; error: boolean } | undefined> = ref(); // 仅对匹配的原文显示操作结果

defineExpose({ pending });

watch(model, value => {
  // 父组件回传刚写入的对象时保留光标和排版。
  const ownUpdate: boolean = !!lastEmitted && toRaw(value) === lastEmitted;
  lastEmitted = undefined;

  if (ownUpdate || (typeof value === "string" && value === source.value && !pending.value))
    return;

  source.value = value == null ? "" : typeof value === "string" ? value : JSON.stringify(value, null, 2);
  pending.value = false;
  result.value = undefined;
}, { immediate: true, deep: true });

function parse(text: string): unknown {
  const value: unknown = JSON.parse(text);

  if (model.value != null && typeof model.value === "object") {
    if (Array.isArray(model.value) && !Array.isArray(value))
      throw new Error("请输入 JSON 数组");

    if (!Array.isArray(model.value) && (!value || typeof value !== "object" || Array.isArray(value)))
      throw new Error("请输入 JSON 对象");
  }

  return value;
}

function edit(text: string): void {
  if (text === source.value)
    return;

  source.value = text;
  result.value = undefined;

  if (model.value == null || typeof model.value === "string") {
    model.value = text;
    return;
  }

  try {
    lastEmitted = parse(text) as JsonContainer;
    pending.value = false;
    model.value = lastEmitted;
  } catch {
    pending.value = true;
  }
}

function checkJson(format: boolean): void {
  try {
    const value: unknown = parse(source.value);
    const text: string = format ? JSON.stringify(value, null, 2) : source.value;

    if (format)
      edit(text);

    result.value = { text, message: format ? "JSON 已格式化" : "JSON 校验通过", error: false };
  } catch (error: unknown) {
    const message: string = !source.value.trim() ? "请输入 JSON" :
      error instanceof Error ? `JSON 格式错误：${error.message}` : "JSON 格式错误";
    result.value = { text: source.value, message, error: true };
  }
}
</script>

<style scoped>
.editor-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 12px;
}

.editor-row :deep(.cm-editor) {
  border: 1px solid #dcdee2;
  border-radius: 4px;
  text-align: left;
}

.actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

p {
  color: #16834b;
  overflow-wrap: anywhere;
  line-height: 24px;
}

.error {
  color: #c82c25;
}
</style>
