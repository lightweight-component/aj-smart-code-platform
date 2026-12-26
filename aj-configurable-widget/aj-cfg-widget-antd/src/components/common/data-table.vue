<template>
  <ATable :columns="columns" :data-source="list.data" :loading="list.loading" :pagination="false"
    :row-key="rowKey" :scroll="{ x: 'max-content' }" :locale="{ emptyText: '暂无数据' }" size="middle">
    <template #bodyCell="{ column, record, index }">
      <slot v-if="column.key === 'action'" name="action" :row="record" :index="index" />
    </template>
  </ATable>
  <APagination v-if="showPage !== false" class="aj-pager" :total="list.total" :current="list.pageNo" :page-size="list.pageSize"
    :locale="{ items_per_page: '/ 页' }" show-size-changer :page-size-options="['9', '10', '20', '30', '40', '50', '100']"
    :show-total="total => '共 ' + total + ' 条'" @change="change" />
</template>

<script setup lang="ts">
import { computed, h } from "vue";
import { Table as ATable, Pagination as APagination, type TableColumnsType } from "ant-design-vue";
import type { ListRow } from "../../types/list-widget";

const props = withDefaults(defineProps<{
  showPage?: boolean;
  definitions?: Record<string, any>[];
  list: { data: ListRow[]; total: number; pageNo: number; pageSize: number; loading: boolean };
}>(), {showPage:true});
const emit = defineEmits<{ page: [page: number]; size: [size: number] }>();
function change(page: number, size: number) {
  if (size !== props.list.pageSize) emit("size", size);
  else if (page !== props.list.pageNo) emit("page", page);
}

const keys = new WeakMap<object, number>();
let sequence = 0;
function rowKey(row: ListRow) {
  if (row.id != null) return row.id;
  if (!keys.has(row)) keys.set(row, ++sequence);
  return "aj-row-" + keys.get(row);
}

const columns = computed<TableColumnsType<ListRow>>(() => (props.definitions ?? []).map((column, i) => {
  const key = column.key;
  return {
    key: column.slot ?? "field-" + i,
    title: column.title,
    dataIndex: key,
    width: column.width || undefined,
    customCell: () => ({ style: { minWidth: column.minWidth ? column.minWidth + "px" : undefined,
      maxWidth: column.maxWidth ? column.maxWidth + "px" : undefined } }),
    align: column.align,
    className: column.className,
    ellipsis: column.ellipsis,
    sorter: column.sortable ? (a: ListRow, b: ListRow) =>
      String(a[key] ?? "").localeCompare(String(b[key] ?? ""), "zh-CN", { numeric: true }) : undefined,
    customRender: column.render ? ({ record, index }: { record: ListRow; index: number }) =>
      column.render(h, { row: record, column, index }) : undefined,
  };
}));
</script>

<style scoped>
.aj-pager { display: flex; flex-wrap: wrap; justify-content: flex-end; margin-top: 18px; }
</style>