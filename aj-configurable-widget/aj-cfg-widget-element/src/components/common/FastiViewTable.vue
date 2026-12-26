<template>
  <div>

    <ElCard class="common-search-panel" style="text-align:left">
      <span style="float:right;">
        <ElButton type="primary" :icon="Search" @click="list.pageNo = 1; getData()">查询</ElButton>
        <ElButton style="margin-left:10px" @click="reset">重置</ElButton>
      </span>
      <ElInput v-model="list.search.name" @keyup.enter="list.pageNo = 1; getData()" clearable
        :placeholder="'请输入' + widgetName + '名称'" />
    </ElCard>

    <div>
      <ElCard>
        <div class="toolbar">
          <ElTooltip class="refresh" content="刷新" placement="top">
            <ElButton :icon="Refresh" circle @click="getData" style="cursor: pointer;" />
          </ElTooltip>

          <slot name="toolbar"></slot>
          <ElButton v-if="createRoute || showCreate" type="primary" :icon="Plus" @click="onCreate">新建{{ widgetName
            }}</ElButton>
        </div>

        <ElTable :data="list.data" v-loading="list.loading" stripe empty-text="暂无数据">
          <ElTableColumn v-for="(column,i) in columnsDef" :key="i" :prop="column.key" :label="column.title" :align="column.align" :width="column.width" :min-width="column.minWidth" :show-overflow-tooltip="column.ellipsis">
            <template #default="{row, $index}">
              <template v-if="$index >= 0 && column.slot === 'action'">
                <slot name="list_action" :item="row" />
                <ElButton v-if="pickup" link type="primary" @click="emit('on-select',row)">选择</ElButton>
                <template v-else>
                  <ElButton link type="primary" @click="onEdit(row.id)">编辑</ElButton>
                  <ElPopconfirm title="是否要删除此行？" @confirm="deleteInfo(row.id)"><template #reference><ElButton link type="danger">删除</ElButton></template></ElPopconfirm>
                </template>
              </template>
              <Cell v-else-if="$index >= 0 && column.render" :column="column" :row="row" :index="$index"/>
              <template v-else-if="$index >= 0">{{ row[column.key] }}</template>
            </template>
          </ElTableColumn>
        </ElTable>

        <ElPagination class="pager" :total="list.total" :page-size="list.pageSize" :current-page="list.pageNo" :page-sizes="[9,10,20,30,40,50,100]" layout="total, sizes, prev, pager, next" @update:current-page="onPageNoChange" @update:page-size="handleChangePageSize"/>
      </ElCard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ElCard, ElButton, ElInput, ElTooltip, ElTable, ElTableColumn, ElPopconfirm, ElPagination, ElMessage as Message, vLoading } from "element-plus";
import { Search, Refresh, Plus } from "@element-plus/icons-vue";

import { h, type PropType, onMounted, reactive } from "vue";
import { useRouter } from "vue-router";

import { requestResponse } from "../../api/http";

function Cell(props: Record<string, any>) { return props.column.render(h, props); }

defineOptions({ name: "FastViewTable" });

const props = defineProps({
  widgetName: String, // 按钮和查询框使用的名称
  columnsDef: Array as PropType<Record<string, any>[]>, // 表格列定义
  apiUrl: String, // 删除记录的接口地址
  listApiUrl: { type: String, required: true }, // 分页查询的接口地址
  createRoute: String, // 配置时直接跳转到新建页
  editRoute: String, // 配置时直接跳转到编辑页
  showCreate: Boolean, // 是否显示由父组件处理的新建按钮
  pickup: Boolean, // 是否启用记录选择模式
});

const emit = defineEmits<{
  create: []; // 请求父组件新建记录
  edit: [id: number]; // 请求父组件编辑记录
  "on-select": [row: unknown]; // 将选中的记录传给父组件
}>();

const router: ReturnType<typeof useRouter> = useRouter();
const list = reactive({
  data: [] as Record<string, unknown>[],
  total: 0,
  pageNo: 1,
  pageSize: 9,
  loading: false,
  search: { name: "" },
});

onMounted(getData);

async function getData(): Promise<void> {
  list.loading = true;

  try {
    const response = await requestResponse<{ list?: Record<string, unknown>[]; totalCount: number }>(props.listApiUrl, {
      params: { name: list.search.name || undefined, pageNo: list.pageNo, pageSize: list.pageSize },
    });

    if (!response.status)
      Message.warning(response.message || "获取列表失败");
    else {
      list.data = response.data.list ?? [];
      list.total = response.data.totalCount ?? 0;
    }
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "获取列表失败");
  } finally {
    list.loading = false;
  }
}

function onPageNoChange(pageNo: number): void {
  list.pageNo = pageNo;
  void getData();
}

function handleChangePageSize(pageSize: number): void {
  list.pageNo = 1;
  list.pageSize = pageSize;
  void getData();
}

function reset(): void {
  list.pageNo = 1;
  list.search.name = "";
  void getData();
}

function onCreate(): void {
  if (props.createRoute)
    void router.push({ path: props.createRoute });
  else
    emit("create");
}

function onEdit(id: number): void {
  if (props.editRoute)
    void router.push({ path: props.editRoute, query: { id } });
  else
    emit("edit", id);
}

async function deleteInfo(id: number): Promise<void> {
  list.loading = true;

  try {
    const response = await requestResponse(`${props.apiUrl}/${id}`, { method: "DELETE" });
    if (response.status) {
      // 删除后按服务端顺序补齐当前页，末页为空时退回上一页。
      if (list.pageNo > 1 && list.data.length === 1) list.pageNo--;
      await getData();
      Message.success("删除成功");
    } else
      Message.info("删除失败。" + response.message);
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "删除失败");
  } finally {
    list.loading = false;
  }
}
</script>

<style scoped>
.toolbar {
  margin-bottom: 20px;
  overflow: hidden;
}

.toolbar .refresh {
  float: right;

}

.pager {
  justify-content: flex-end;
  margin-top: 20px;
}

.common-search-panel .el-input {
  width: 280px;
  margin-right: 10px;
}
</style>
