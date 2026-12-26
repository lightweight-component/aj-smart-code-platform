<template>
  <div>

    <ACard class="common-search-panel" style="text-align:left">
      <span style="float:right;">
        <AButton type="primary" @click="list.pageNo = 1; getData()"><template #icon><SearchOutlined /></template>查询</AButton>
        <AButton style="margin-left:10px" @click="reset">重置</AButton>
      </span>
      <AInput v-model:value="list.search.name" @keyup.enter="list.pageNo = 1; getData()" allow-clear
        :placeholder="'请输入' + widgetName + '名称'" />
    </ACard>

    <div>
      <ACard>
        <div class="toolbar">
          <ATooltip class="refresh" title="刷新" placement="top">
            <AButton shape="circle" @click="getData" style="cursor: pointer;" ><template #icon><ReloadOutlined /></template></AButton>
          </ATooltip>

          <slot name="toolbar"></slot>
          <AButton v-if="createRoute || showCreate" type="primary" @click="onCreate"><template #icon><PlusOutlined /></template>新建{{ widgetName
            }}</AButton>
        </div>

        <DataTable :list="list" :definitions="columnsDef" @page="onPageNoChange" @size="handleChangePageSize">
          <template #action="{ row }">
            <slot name="list_action" :item="row" />
                <AButton v-if="pickup" type="link" @click="emit('on-select',row)">选择</AButton>
                <template v-else>
                  <AButton type="link" @click="onEdit(row.id)">编辑</AButton>
                  <APopconfirm title="是否要删除此行？" @confirm="deleteInfo(row.id)"><AButton type="link" danger>删除</AButton></APopconfirm>
                </template>
          </template>
        </DataTable>
      </ACard>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Card as ACard, Button as AButton, Input as AInput, Tooltip as ATooltip, Popconfirm as APopconfirm, message as Message } from "ant-design-vue";
import { SearchOutlined, ReloadOutlined, PlusOutlined } from "@ant-design/icons-vue";
import DataTable from "./data-table.vue";

import { type PropType, onMounted, reactive } from "vue";
import { useRouter } from "vue-router";

import { requestResponse } from "../../api/http";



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



.common-search-panel :deep(.ant-input-affix-wrapper) {
  width: 280px;
  margin-right: 10px;
}
</style>
