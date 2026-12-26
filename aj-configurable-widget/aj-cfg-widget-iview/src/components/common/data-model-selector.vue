<template>
  <div style="width:900px;margin:0 auto;">
    1、数据源 <Select v-model="datasource.id" style="width:200px;margin-right: 20px;" placeholder="请先选择一个数据源">
      <Option v-for="item in datasource.list" :key="item.id" :value="item.id">{{ item.name }}</Option>
    </Select>
    <span v-if="showDatabases">数据库 </span>
    <Select v-if="showDatabases" v-model="database.name" style="width:200px;margin-right: 20px;" placeholder="选择数据库">
      <Option v-for="(item, index) in database.list" :key="index" :value="item">{{ item }}</Option>
    </Select>

    <div style="height:450px;margin: 20px auto">
      <div style="float:left">
        <div style="width:300px;">
          <Divider size="small">2、选择一张表</Divider>
        </div>
        <ul class="box even">
          <li v-for="item in tables" :key="item.tableName"><span class="right">
              <div class="notTooLong">{{ item.comment }}</div> &nbsp;&nbsp;<a href="javascript:void(9);"
                @click="selectedTableName = item.tableName; selectedTableComment = item.comment;">选择</a>
            </span>{{ item.tableName }}</li>
        </ul>
      </div>
      <img style="float:left;margin:180px 20px 0 20px"
        src="data:image/gif;base64,R0lGODlhNwBmANU/APLy8+7u7+jo6vDw8erq6/T09eLi4+zs7fLy9O/v8PDw8Ozr7Orq7OHh4////+Dg4v7+/uHh5P39/eTk5vb29+Dg4/z8/OLi5fv7+/n5+uHh4vr6+vb29vX19vr6++Xl5+Hg4/f39+bm5/n5+eHg4uPj5fj4+efn6ff3+Ojn6f39/ufn6Ozs7v7+/+bm6O3t7uXl5ujo6fj4+PX29/b19vv7/OLh5Pz7/Pz8/enp6uTk5+Xk5+Tj5ePj5OLi5P///yH/C1hNUCBEYXRhWE1QPD94cGFja2V0IGJlZ2luPSLvu78iIGlkPSJXNU0wTXBDZWhpSHpyZVN6TlRjemtjOWQiPz4gPHg6eG1wbWV0YSB4bWxuczp4PSJhZG9iZTpuczptZXRhLyIgeDp4bXB0az0iQWRvYmUgWE1QIENvcmUgNS4wLWMwNjAgNjEuMTM0MzQyLCAyMDEwLzAxLzEwLTE4OjA2OjQzICAgICAgICAiPiA8cmRmOlJERiB4bWxuczpyZGY9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkvMDIvMjItcmRmLXN5bnRheC1ucyMiPiA8cmRmOkRlc2NyaXB0aW9uIHJkZjphYm91dD0iIiB4bWxuczp4bXA9Imh0dHA6Ly9ucy5hZG9iZS5jb20veGFwLzEuMC8iIHhtbG5zOnhtcE1NPSJodHRwOi8vbnMuYWRvYmUuY29tL3hhcC8xLjAvbW0vIiB4bWxuczpzdFJlZj0iaHR0cDovL25zLmFkb2JlLmNvbS94YXAvMS4wL3NUeXBlL1Jlc291cmNlUmVmIyIgeG1wOkNyZWF0b3JUb29sPSJBZG9iZSBQaG90b3Nob3AgQ1M1IiB4bXBNTTpJbnN0YW5jZUlEPSJ4bXAuaWlkOjRGMjRCN0EyMzcwRDExRUNBMEIyQTM4MDcwNjA2OTY4IiB4bXBNTTpEb2N1bWVudElEPSJ4bXAuZGlkOjRGMjRCN0EzMzcwRDExRUNBMEIyQTM4MDcwNjA2OTY4Ij4gPHhtcE1NOkRlcml2ZWRGcm9tIHN0UmVmOmluc3RhbmNlSUQ9InhtcC5paWQ6NEYyNEI3QTAzNzBEMTFFQ0EwQjJBMzgwNzA2MDY5NjgiIHN0UmVmOmRvY3VtZW50SUQ9InhtcC5kaWQ6NEYyNEI3QTEzNzBEMTFFQ0EwQjJBMzgwNzA2MDY5NjgiLz4gPC9yZGY6RGVzY3JpcHRpb24+IDwvcmRmOlJERj4gPC94OnhtcG1ldGE+IDw/eHBhY2tldCBlbmQ9InIiPz4B//79/Pv6+fj39vX08/Lx8O/u7ezr6uno5+bl5OPi4eDf3t3c29rZ2NfW1dTT0tHQz87NzMvKycjHxsXEw8LBwL++vby7urm4t7a1tLOysbCvrq2sq6qpqKempaSjoqGgn56dnJuamZiXlpWUk5KRkI+OjYyLiomIh4aFhIOCgYB/fn18e3p5eHd2dXRzcnFwb25tbGtqaWhnZmVkY2JhYF9eXVxbWllYV1ZVVFNSUVBPTk1MS0pJSEdGRURDQkFAPz49PDs6OTg3NjU0MzIxMC8uLSwrKikoJyYlJCMiISAfHh0cGxoZGBcWFRQTEhEQDw4NDAsKCQgHBgUEAwIBAAAh+QQBAAA/ACwAAAAANwBmAAAG/8CfcEgcOjKsVADjKDqf0KhU6Cg0GpErZ8rtTk0Pn1jc2HjPaMinMfZdIisIej6lkNrjB4DOdzoObGMXbRh9hj8qO4F4Pg05TYd0GYx4Dx2RdByLlA0TEphoNJucAZCgXBSjnBmnXZOUeA0ucq1SKh8RsG16prV+LKqchb5QIWG6YheOvcRDECnBjJbNTxsayG2e1EUOCdGxL8zUEhPfbSQm20Wa2GQitOo/DgvmYxUA4s0W7WNl8UMAjmFrECMfsWf13Dwo8E+Ih4RjPv3rBrEBC4O+JMDI1e5BuoYhKvBrIMJCwz8gRg7AWGsfx4EeGv4oIBBZgxQsW0HI8RLZQv+ZHviJKTEsnoMBIrEpYwFPnZqKFGTKqPjB5MQXEEEkyHlKQo+KrBp2qChAolECEEkgkImhJzKiJwfU1NXgQNNtT0duaWgCYgRtVyE+KNXQq1tYDYrGmwGxwgCZDtC2g9OCrQGhMU8GbNcghMwfEE7UaxBVZosco0s3pMlZdTwLBg5TMjPxQFKbLlQ0RNGYcDwI5UaOmDggJecFXDF5kA3LqlPRg7D9/Meac467zXDEHplZ3byKCpJHsjPyg9lt5CqimOgtus2L/zJcmwz4ueBL/xDMRfzoH2yhiU1Ez0j4/MOBBu7R9c4/6Y0kA3vzDRTOPyNUVB9eKwjm2jYA3IakTAQEiHeIBQ0kqIsBNUwkWUd7GLgfJ7MwyENFwxkVQIQ2bUUhjnRNoNtvImg40WacMSCiITckw49z2ziAGj8PrEVhRXGw9yIjDYQFZEIN6PjPBiPpgB01ISRUwXoyjTXQAUeOlxCT8Ukn5WcNUhLBCWN6NyAntH0mRAcvarCSn86U4FYDMOTZEAXG2fMRoUZ0mIsNIBQIKREOhBBDCTmgUJk6QQAAOw==" />
      <div style="float:left">
        <div style="width:300px;">
          <Divider size="small">3、选择<span v-if="selectedTableName">表 [{{ selectedTableName }}] 的</span>{{ isSingleSelect
            ? '一个' : '' }}字段</Divider>
        </div>
        <ul class="box odd" style="margin-bottom:10px">
          <li v-for="item in fields" :key="item.name">
            <label>
              <input type="checkbox" v-model="item.checked" />&nbsp;
              <span class="right notTooLong">{{ item.comment }}</span>{{ item.name }}: <span style="color:lightgray">{{
                item.type }}</span>
            </label>
          </li>
        </ul>

        <a v-if="!isSingleSelect" @click="selectAllField" style="padding-top:10px;">全选</a>
        <!-- | <a href="#" @click="getSelected">Test</a> -->
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch, type ComputedRef, type Ref } from "vue";
import { Message } from "view-ui-plus";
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

.box {
  width: 400px;
  height: 400px;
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