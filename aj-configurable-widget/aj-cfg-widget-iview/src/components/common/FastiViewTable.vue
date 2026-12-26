<template>
  <div>
    <!-- 搜索表单 -->
    <Card :bordered="false" dis-hover class="common-search-panel" style="text-align:left">
      <span style="float:right;">
        <Button type="primary" icon="ios-search" @click="list.pageNo = 1; getData()">查询</Button>
        <Button style="margin-left:10px" @click="reset">重置</Button>
      </span>
      <Input suffix="ios-search" v-model="list.search.name" @on-enter="list.pageNo = 1; getData()" clearable
        :placeholder="'请输入' + widgetName + '名称'" />
    </Card>

    <div>
      <Card :bordered="false" dis-hover>
        <div class="toolbar">
          <Tooltip class="ivu-ml" content="刷新" placement="top">
            <Icon size="20" type="ios-refresh" @click="getData" style="cursor: pointer;" />
          </Tooltip>

          <slot name="toolbar"></slot>
          <Button v-if="createRoute || showCreate" type="primary" icon="md-add" @click="onCreate">新建{{ widgetName
            }}</Button>
        </div>

        <Table :columns="columnsDef || []" :data="list.data" :loading="list.loading" height="500">
          <template #action="{ row }">
            <slot name="list_action" :item="row"></slot>
            <a v-if="pickup" style="color:green;" @click.stop="$emit('on-select', row)">选择</a>

            <span v-if="!pickup">
              <a style="color:green;" @click.stop="onEdit(row.id)">编辑</a>
              <Divider type="vertical" />
              <Poptip confirm transfer title="是否要删除此行？" @on-ok="deleteInfo(row.id)">
                <a style="color:red;">删除</a>
              </Poptip>
            </span>
          </template>
        </Table>

        <Page class="ivu-mt ivu-text-right" :total="list.total" :page-size="list.pageSize" :model-value="list.pageNo"
          show-total show-sizer :page-size-opts="[9, 10, 20, 30, 40, 50, 100]" @on-change="onPageNoChange" @on-page-size-change="handleChangePageSize" />
      </Card>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive } from "vue";
import { useRouter } from "vue-router";
import { Message } from "view-ui-plus";
import { requestResponse } from "../../api/http";

defineOptions({ name: "FastViewTable" });

const props = defineProps({
  widgetName: String, // 按钮和查询框使用的名称
  columnsDef: Array, // 表格列定义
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
  data: [] as unknown[],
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
    const response = await requestResponse<{ list?: unknown[]; totalCount: number }>(props.listApiUrl, {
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

.toolbar .ivu-ml {
  float: right;
  padding-top: 10px;
}

/* 分页控件有点问题，修改下 */
.ivu-mt.ivu-text-right {
  text-align: right;
  margin-top: 20px;
}

.common-search-panel .ivu-input-type-text {
  width: 280px;
  margin: 0 10px 16px 0;
}
</style>
