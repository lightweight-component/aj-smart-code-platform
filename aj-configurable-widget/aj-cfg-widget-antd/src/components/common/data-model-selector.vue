<template>
  <div style="max-width:900px;margin:0 auto;">
    1、数据源 <ASelect v-model:value="datasource.id" style="width:200px;margin-right: 20px;" placeholder="请先选择一个数据源">
      <ASelectOption v-for="item in datasource.list" :key="item.id" :value="item.id">{{ item.name }}</ASelectOption>
    </ASelect>
    <span v-if="showDatabases">数据库 </span>
    <ASelect v-if="showDatabases" v-model:value="database.name" style="width:200px;margin-right: 20px;" placeholder="选择数据库">
      <ASelectOption v-for="(item, index) in database.list" :key="index" :value="item">{{ item }}</ASelectOption>
    </ASelect>

    <div class="columns">
      <div>
        <div>
          <ADivider>2、选择一张表</ADivider>
        </div>
        <ul class="box even">
          <li v-for="item in tables" :key="item.tableName"><span class="right">
              <div class="notTooLong">{{ item.comment }}</div> &nbsp;&nbsp;<a href="#"
                @click.prevent="selectedTableName = item.tableName; selectedTableComment = item.comment;">选择</a>
            </span>{{ item.tableName }}</li>
        </ul>
      </div>
      <div>
        <div>
          <ADivider>3、选择<span v-if="selectedTableName">表 [{{ selectedTableName }}] 的</span>{{ isSingleSelect
            ? '一个' : '' }}字段</ADivider>
        </div>
        <ul class="box odd" style="margin-bottom:10px">
          <li v-for="item in fields" :key="item.name">
            <label>
              <input type="checkbox" v-model="item.checked" />&nbsp;
              <span class="right notTooLong">{{ item.comment }}</span>{{ item.name }}: <span style="color:#777">{{
                item.type }}</span>
            </label>
          </li>
        </ul>

        <a v-if="!isSingleSelect" @click="selectAllField" style="padding-top:10px;">全选</a>

      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Select as ASelect, SelectOption as ASelectOption, Divider as ADivider, message as Message } from "ant-design-vue";
import type { CheckableDataBaseColumnMeta, SelectedTable } from "../../types/form-widget";


import { computed, onMounted, reactive, ref, watch, type ComputedRef, type Ref } from "vue";

import { requestResponse } from "../../api/http";

interface TableInfo {
  tableName: string;
  comment: string;
}

interface Datasource {
  id: number;
  name: string;
  crossDB?: boolean;
}

type ColumnMetadata = Omit<CheckableDataBaseColumnMeta, "isKey"> & {
  isKey?: boolean | string;
  default?: CheckableDataBaseColumnMeta["defaultValue"];
};

const props = defineProps({
  apiRoot: { type: String, required: true }, // 数据服务接口前缀
  isSingleSelect: { type: Boolean, default: false }, // 是否只允许选择一个字段
});

const datasourceApi: ComputedRef<string> = computed(() => `${props.apiRoot}/datasource`);
const datasource = reactive({ id: 0, list: [] as Datasource[] }); // 当前数据源和可选项
const selectedDatasource: ComputedRef<Datasource | undefined> = computed(() =>
  datasource.list.find(item => item.id === datasource.id),
);
const database = reactive({ name: "", list: [] as string[] }); // 当前数据库和可选项
const showDatabases: ComputedRef<boolean> = computed(() => Boolean(selectedDatasource.value?.crossDB));
const tables: Ref<TableInfo[]> = ref([]); // 当前数据源或数据库的表
const selectedTableName: Ref<string> = ref(""); // 当前选中的表名
const selectedTableComment: Ref<string> = ref(""); // 当前选中的表注释
const fields: Ref<CheckableDataBaseColumnMeta[]> = ref([]); // 当前表的字段及勾选状态

onMounted(async () => {
  try {
    const response = await requestResponse<Datasource[]>(datasourceApi.value, {
      params: { start: 0, limit: 999 },
    });

    if (response.status) {
      datasource.list = response.data;
      datasource.id = datasource.list[0]?.id ?? 0;
    } else
      Message.error("获取数据源失败");
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "请求失败");
  }
});

watch(() => datasource.id, async (id, _previous, onCleanup) => {
  database.name = "";
  database.list = [];
  if (!id || !showDatabases.value)
    return;

  const controller: AbortController = new AbortController();
  onCleanup(() => controller.abort());

  try {
    const response = await requestResponse<string[]>(`${props.apiRoot}/data_service/getDatabases`, {
      params: { datasourceId: id },
      signal: controller.signal,
    });

    if (controller.signal.aborted)
      return;

    if (response.status) {
      database.list = response.data;
      database.name = database.list[0] ?? "";
    } else
      Message.warning("获取数据库名失败");
  } catch (error: unknown) {
    if (!controller.signal.aborted)
      Message.error(error instanceof Error ? error.message : "请求失败");
  }
});

watch([() => datasource.id, () => database.name], async ([id, dbName], _previous, onCleanup) => {
  tables.value = [];
  selectedTableName.value = "";
  selectedTableComment.value = "";
  fields.value = [];
  if (!id || (showDatabases.value && !dbName))
    return;

  const controller: AbortController = new AbortController();
  onCleanup(() => controller.abort());

  try {
    const response = await requestResponse<TableInfo[]>(`${datasourceApi.value}/${id}/all_tables_comment`, {
      params: showDatabases.value ? { dbName } : undefined,
      signal: controller.signal,
    });

    if (controller.signal.aborted)
      return;

    if (response.status) {
      tables.value = response.data.sort((a, b) => {
        if (a.tableName === b.tableName)
          return 0;

        return a.tableName > b.tableName ? 1 : -1;
      });
      selectedTableName.value = tables.value[0]?.tableName ?? "";
      selectedTableComment.value = tables.value[0]?.comment ?? "";
    } else
      Message.error("获取表失败");
  } catch (error: unknown) {
    if (!controller.signal.aborted)
      Message.error(error instanceof Error ? error.message : "请求失败");
  }
});

watch([() => datasource.id, () => database.name, selectedTableName], async ([id, dbName, tableName], _previous, onCleanup) => {
  fields.value = [];
  if (!id || !tableName)
    return;

  const controller: AbortController = new AbortController();
  onCleanup(() => controller.abort());

  try {
    const response = await requestResponse<ColumnMetadata[]>(`${datasourceApi.value}/${id}/table_all_column/${encodeURIComponent(tableName)}`, {
      params: showDatabases.value ? { dbName } : undefined,
      signal: controller.signal,
    });

    if (controller.signal.aborted)
      return;

    if (response.status) {
      fields.value = response.data.map(item => ({
        ...item,
        isKey: item.isKey === true || item.isKey === "true",
        defaultValue: item.default ?? item.defaultValue,
        checked: false,
      }));
    } else
      Message.error("获取字段列表失败");
  } catch (error: unknown) {
    if (!controller.signal.aborted)
      Message.error(error instanceof Error ? error.message : "请求失败");
  }
});

function getSelected(): SelectedTable | null {
  const checkedFields: CheckableDataBaseColumnMeta[] = fields.value.filter(item => item.checked);
  const selected: SelectedTable = {
    datasourceId: datasource.id,
    datasourceName: selectedDatasource.value?.name ?? "",
    tableName: selectedTableName.value,
    comment: selectedTableComment.value,
  };

  if (!props.isSingleSelect) {
    selected.fields = checkedFields;
    return selected;
  }

  if (checkedFields.length > 1) {
    Message.warning("请只选择一个字段");
    return null;
  }

  selected.field = checkedFields[0];
  return selected;
}

function selectAllField(): void {
  fields.value.forEach(item => item.checked = true);
}

defineExpose({ getSelected });
</script>

<style lang="less" scoped>
.notTooLong {
  display: inline-block;
  color: gray;
  overflow: hidden;
  text-overflow: ellipsis;
  max-width: 190px;
  white-space: nowrap;
  vertical-align: middle;
}

.columns { display: grid; gap: 24px; grid-template-columns: repeat(2, minmax(0,1fr)); margin-top: 14px; }
.columns a { color: #1677ff; cursor: pointer; }
.columns :deep(.ant-divider-inner-text) { white-space: nowrap; max-width: 90%; overflow: hidden; text-overflow: ellipsis; }
@media (max-width: 640px) { .columns { grid-template-columns: 1fr; gap: 0; } }
.box {
  padding: 0;
  margin: 0;
  height: min(38vh, 360px);
  // margin: 30px 0;
  border: 1px solid lightgray;
  overflow-x: auto;

  li {
    list-style: none;
    padding: 5px 15px;

    // background-color: #e3e3e3;
    &:hover {
      color: black;
    }

    span.right {
      float: right;
    }

    label {
      cursor: pointer;
    }
  }
}

.box.even {
  li:nth-child(even) {
    background-color: #f0f0f0;
  }
}

.box.odd {
  li:nth-child(odd) {
    background-color: #f0f0f0;
  }
}
</style>
