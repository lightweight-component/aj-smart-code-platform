<template>
  <ElTreeSelect v-model="selected" :data="nodes" :props="{ label: 'title' }" check-strictly :disabled="disabled || !api?.trim()" />
</template>

<script setup lang="ts">
import { ElTreeSelect, ElMessage as Message } from "element-plus";

import { ref, watch, type Ref } from "vue";

import { request } from "../../../api/http";

interface TreeNode {
  title: string;
  value: string | number;
  children?: TreeNode[];
}

const props = defineProps<{
  api?: string; // 树状数据接口，使用可直接请求的 URL
  disabled?: boolean; // 禁用或只读时禁止选择
}>();
const selected = defineModel<string | number | null>(); // 表单只保存节点值
const nodes: Ref<TreeNode[]> = ref([]); // TreeSelect 使用的树形选项

function toTree(rows: unknown): TreeNode[] {
  if (!Array.isArray(rows))
    throw new Error("树状数据接口应返回节点数组");

  return rows.map(row => {
    const title: unknown = row?.title ?? row?.name;
    const value: unknown = row?.value ?? row?.id;
    if (title == null || (typeof value !== "number" && typeof value !== "string"))
      throw new Error("树节点缺少有效的 title/value 或 name/id");

    const node: TreeNode = { ...row, title: String(title), value };
    if (row.children != null)
      node.children = toTree(row.children);
    return node;
  });
}

watch(() => props.api?.trim(), async (url, _, onCleanup) => {
  nodes.value = [];
  if (!url)
    return;

  const controller: AbortController = new AbortController();
  const signal: AbortSignal = controller.signal;
  onCleanup(() => controller.abort());
  try {
    const data = await request<unknown[] | { list: unknown[] }>(url, { signal });
    if (!signal.aborted)
      nodes.value = toTree(Array.isArray(data) ? data : data?.list);
  } catch (error: unknown) {
    if (!signal.aborted)
      Message.error(error instanceof Error ? error.message : "树状数据加载失败");
  }
}, { immediate: true });
</script>
