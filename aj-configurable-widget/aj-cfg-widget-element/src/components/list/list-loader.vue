<template>
  <div class="aj-list">
    <ElCard v-if="modalInfo || !isShowForm" shadow="never">
      <div class="controls">
        <form v-if="showSearch" @submit.prevent="search">
          <ElInput v-model="list.search.name" clearable :placeholder="'请输入' + widgetName_ + '名称'" />
          <ElButton native-type="submit" type="primary" :icon="Search">查询</ElButton>
          <ElButton @click="reset">重置</ElButton>
        </form>
        <div class="toolbar">
          <slot name="toolbar" />
          <ElButton v-if="showCreateBtn" type="primary" :icon="Plus" @click="onCreate()">新建{{ widgetName_ }}</ElButton>
          <ElButton :icon="Refresh" aria-label="刷新" title="刷新" circle @click="getData" :disabled="!listApiUrl_" />
          <ElButton v-if="showExportCvsBtn" :icon="Download" aria-label="导出 CSV" title="导出 CSV"
            circle @click="exportCsv(list.columns, list.data)" />
        </div>
      </div>
      <ElTable v-loading="list.loading" stripe :data="list.data" empty-text="暂无数据">
        <ElTableColumn v-for="(column, i) in list.columns" :key="column.slot || column.key + i"
          :prop="column.key" :label="column.title" :width="column.maxWidth ? Math.min(column.width || column.maxWidth, column.maxWidth) : column.width" :min-width="column.minWidth"
          :class-name="column.className" :sortable="column.sortable" :align="column.align"
          :show-overflow-tooltip="column.ellipsis">
          <template #default="{ row, $index }">
            <!-- Element Plus 解析嵌套列时会传入索引 -1 的空行。 -->
            <template v-if="$index >= 0">
              <div v-if="column.slot === 'action'" class="actions">
                <slot name="list_action" :item="row" />
                <ElButton v-if="showEditBtn" link type="primary" @click.stop="onEdit(row.id)">
                  {{ editBtnAsView ? "查看" : "编辑" }}
                </ElButton>
                <ElPopconfirm title="是否要删除此行？" confirm-button-text="确定" cancel-button-text="取消"
                  @confirm="deleteInfo(row.id)">
                  <template #reference><ElButton link type="danger">删除</ElButton></template>
                </ElPopconfirm>
              </div>
              <Cell v-else-if="column.render" :column="column" :row="row" :index="$index" />
              <template v-else>{{ row[column.key] }}</template>
            </template>
          </template>
        </ElTableColumn>
      </ElTable>
      <ElPagination class="pager" :total="list.total" :current-page="list.pageNo" :page-size="list.limit"
        :page-sizes="[9, 10, 20, 30, 40, 50, 100]" layout="total, sizes, prev, pager, next"
        @update:current-page="onPageNoChange" @update:page-size="handleChangePageSize" />
    </ElCard>
    <ElDialog destroy-on-close v-if="modalInfo" v-model="isShowForm" :title="widgetName_" width="min(800px, 95%)">
      <component :is="FormLoader" :use-route-id="false" @button-click="emit('button-click', $event)" ref="modalForm">
        <template v-if="$slots.customPicker" #customPicker="context"><slot name="customPicker" v-bind="context" /></template>
      </component>
    </ElDialog>
    <div v-if="!modalInfo && isShowForm">
      <ElButton link @click="isShowForm = false">返回列表</ElButton>
      <component :is="FormLoader" :use-route-id="false" @button-click="emit('button-click', $event)" ref="inlineForm">
        <template v-if="$slots.customPicker" #customPicker="context"><slot name="customPicker" v-bind="context" /></template>
      </component>
    </div>
  </div>
</template>

<script lang="ts">
export { cellRender } from "./cell-render";
</script>

<script setup lang="ts">
import { getCurrentInstance, nextTick, onMounted, reactive, ref, useTemplateRef, watch, type ComponentPublicInstance, type Ref } from "vue";
import { routerKey } from "vue-router";
import { cellRender } from "./cell-render";
import type { iViewTableColumn } from "../../types/list-widget";
import BuiltinFormLoader from "../form/form-loader.vue";
import type { FormButtonContext } from "../form/widgets/custom-button";
import { closeFormKey } from "../form/form-context";
import { inject, provide, h } from "vue";
import { ElButton, ElCard, ElDialog, ElInput, ElMessage as Message, ElPagination, ElPopconfirm,
    ElTable, ElTableColumn, vLoading } from "element-plus";
import { Download, Plus, Refresh, Search } from "@element-plus/icons-vue";
import { exportCsv } from "./csv";
import type { TableListConfig, ListRow } from "../../types/list-widget";
import { requestResponse } from "../../api/http";
import { runtimeConfig } from "../../config/runtime";
import type { ListFactory_ListConfig_New } from "../../types/list-widget";
import { getRealUrl } from "../common/utils";
function Cell({ column, row, index }: { column: iViewTableColumn; row: ListRow; index: number }) {
    return column.render?.(h, { row, column, index });
}

defineOptions({ name: "ListLoader" });

const props = defineProps({
    allowScripts: Boolean,
    createRoute: String, // 新建时直接跳转的路由
    editRoute: String, // 编辑时直接跳转的路由
    defaultAction: { type: Boolean, default: true }, // 是否追加操作列
    id: { type: Number, default: 0 }, // 列表配置 ID
    showSearch: { type: Boolean, default: true }, // 是否显示搜索区
    modalInfo: { type: Boolean, default: true }, // 是否在弹窗中显示表单
    showCreateBtn: { type: Boolean, default: false }, // 是否显示新建按钮
    showEditBtn: { type: Boolean, default: true }, // 是否显示编辑或查看按钮
    showExportCvsBtn: { type: Boolean, default: false }, // 是否显示 CSV 导出按钮
    editBtnAsView: { type: Boolean, default: false }, // 点击编辑入口时是否以只读模式打开
});

const router = inject(routerKey, null);
const instance = getCurrentInstance(); // 兼容原有父组件的列表操作回调
// 可通过 app.component("FormLoader", ...) 注册兼容的关联表单。
const FormLoader = instance?.appContext.components.FormLoader ?? BuiltinFormLoader;
const emit = defineEmits<{ "button-click": [context: FormButtonContext] }>();
provide(closeFormKey, () => { isShowForm.value = false; });
type FormApi = { formId: number; entityId: number; load(readOnly: boolean): unknown };
const modalForm = useTemplateRef<FormApi>("modalForm");
const inlineForm = useTemplateRef<FormApi>("inlineForm");

const widgetName_: Ref<string> = ref(""); // 列表标题
const cfg: Ref<ListFactory_ListConfig_New> = ref({ page: 1, fields: [], dataBinding: { url: "" } }); // 外部可写入的预览配置
const listApiUrl_: Ref<string> = ref(""); // 分页数据接口
const colDefId: Ref<number> = ref(props.id); // 当前列表配置 ID
const isShowForm: Ref<boolean> = ref(false); // 是否正在显示关联表单
const bindingFormId: Ref<number> = ref(0); // 绑定的表单配置 ID
const list: TableListConfig = reactive({
    columns: [],
    data: [],
    total: 0,
    start: 0,
    limit: 9,
    pageNo: 1,
    pageSize: 9,
    loading: false,
    search: { name: "" },
});

onMounted(() => {
    if (props.id)
        void getRemoteColDef();
});

watch(() => props.id, id => { colDefId.value = id; });
watch(colDefId, id => {
    if (id) void getRemoteColDef();
    else renderConfig(cfg.value);
});
watch(cfg, renderConfig, { deep: true });
watch(isShowForm, visible => {
    if (!visible && listApiUrl_.value) void getData();
});

async function getRemoteColDef(): Promise<void> {
    const configId: number = colDefId.value;
    try {
        const response = await requestResponse<{ name: string; config: ListFactory_ListConfig_New }>(
            `${runtimeConfig.adminApiRoot}/common_api/ds_widget_config/${configId}`,
        );

        if (configId !== colDefId.value)
            return;

        if (response.status) {
            widgetName_.value = response.data.name;
            renderConfig(response.data.config);
        } else
            Message.warning(response.message || "获取列表失败");
    } catch (error: unknown) {
        if (configId === colDefId.value)
            Message.error(error instanceof Error ? error.message : "请求失败");
    }
}

function renderConfig(config: ListFactory_ListConfig_New): void {
    list.pageNo = 1;
    bindingFormId.value = config.bindingFormId || 0;
    listApiUrl_.value = config.dataBinding?.url ? getRealUrl(config.dataBinding.url) : "";
    activeConfig = config;
    rebuildColumns();
    void getData();
}

let activeConfig: ListFactory_ListConfig_New | undefined;
watch([() => props.defaultAction, () => props.allowScripts], rebuildColumns);
function rebuildColumns(): void {
    if (!activeConfig) return;
    const config = activeConfig;
    list.columns = [];

    for (const item of config.fields) {
        if (!item.isShow)
            continue;

        const column: iViewTableColumn = {
            title: item.title, key: item.key, width: item.width, minWidth: item.minWidth, maxWidth: item.maxWidth, align: item.align, sortable: item.sortable, className: item.className,
        };
        cellRender(column, item, props.allowScripts);
        list.columns.push(column);
    }

    if (props.defaultAction)
        list.columns.push({ key: "", title: "操作", slot: "action", align: "center", width: 200 });
}

let requestId = 0;
async function getData(): Promise<void> {
    const current = ++requestId;
    if (!listApiUrl_.value) {
        list.loading = false;
        list.data = [];
        list.total = 0;
        return;
    }

    list.loading = true;
    try {
        const response = await requestResponse<{ zero?: boolean; list: ListRow[]; totalCount: number }>(listApiUrl_.value, {
            params: { pageNo: list.pageNo, pageSize: list.pageSize, name: list.search.name || undefined },
        });

        if (current !== requestId) return;
        if (!response.status)
            Message.warning(response.message || "获取列表失败");
        else if (response.data.zero) {
            list.data = [];
            list.total = 0;
        }
        else {
            list.data = response.data.list;
            list.total = response.data.totalCount;
        }
    } catch (error: unknown) {
        if (current === requestId) Message.error(error instanceof Error ? error.message : "请求失败");
    } finally {
        if (current === requestId) list.loading = false;
    }
}

function onPageNoChange(pageNo: number): void {
    list.pageNo = pageNo;
    void getData();
}

function handleChangePageSize(pageSize: number): void {
    list.pageNo = 1;
    list.limit = list.pageSize = pageSize;
    void getData();
}

function reset(): void {
    list.pageNo = 1;
    list.search.name = "";
    void getData();
}

type LegacyListParent = ComponentPublicInstance & {
    getData?: () => void;
    onCreate?: () => void;
    onEdit?: (id: number) => void;
    edit?: (id?: number) => void;
};

function legacyParent(): LegacyListParent | null | undefined {
    return instance?.proxy?.$parent as LegacyListParent | null | undefined;
}

function search(): void {
    list.pageNo = 1;
    const parent = legacyParent();

    if (parent?.getData)
        parent.getData();
    else
        void getData();
}

function onCreate(id?: number): void {
    if (props.createRoute) {
        if (!router) { Message.warning("请先安装 Vue Router"); return; }
        void router.push({ path: props.createRoute });
        return;
    }

    const parent = legacyParent();

    if (parent?.onCreate) {
        if (parent.edit)
            parent.edit(id);
        else
            parent.onCreate();
    } else
        void openForm(0);
}

function onEdit(id: number): void {
    if (props.editRoute) {
        if (!router) { Message.warning("请先安装 Vue Router"); return; }
        void router.push({ path: props.editRoute, query: { id } });
        return;
    }

    const parent = legacyParent();

    if (parent?.onEdit) {
        if (parent.edit)
            parent.edit(id);
        else
            parent.onEdit(id);
    } else
        void openForm(id, props.editBtnAsView);
}

async function openForm(id: number, readOnly = false): Promise<void> {

    isShowForm.value = true;
    await nextTick();
    const form = props.modalInfo ? modalForm.value : inlineForm.value;
    if (!form)
        return;

    form.formId = bindingFormId.value;
    form.entityId = id;
    void form.load(readOnly);
}

async function deleteInfo(id: number): Promise<void> {
    if (!listApiUrl_.value) {
        Message.error("未配置列表接口，无法删除");
        return;
    }

    list.loading = true;
    try {
        // 分页接口 /resource/page_no 对应的删除接口为 /resource/{id}。
        const resourceUrl: string = listApiUrl_.value.split(/[?#]/, 1)[0].replace(/\/+$/, "").replace(/\/page_no$/, "");
        const response = await requestResponse(`${resourceUrl}/${encodeURIComponent(id)}`, { method: "DELETE" });

        if (response.status) {
            const index: number = list.data.findIndex(row => row && typeof row === "object" && "id" in row && row.id === id);
            if (index !== -1) {
                list.data.splice(index, 1);
                list.total--;
                if (list.pageNo > 1 && list.total <= (list.pageNo - 1) * list.pageSize) {
                    list.pageNo--;
                    await getData();
                } else if (list.total >= list.pageNo * list.pageSize) {
                    await getData();
                }
            }
            Message.success("删除成功");
        } else
            Message.info("删除失败。" + response.message);
    } catch (error: unknown) {
        Message.error(error instanceof Error ? error.message : "删除失败");
    } finally {
        list.loading = false;
    }
}

defineExpose({
    cfg, list, colDefId, widgetName_, listApiUrl_, isShowForm, bindingFormId,
    getRemoteColDef, renderConfig, getData, onCreate, onEdit, deleteInfo, exportCsv,
    onPageNoChange, handleChangePageSize, reset,
});
</script>

<style scoped>
.controls, form, .toolbar, .actions {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
}
.controls { margin-bottom: 18px; }
.toolbar { margin-left: auto; }
.actions { justify-content: center; }
.el-input { width: 210px; }
.el-button + .el-button { margin-left: 0; }
.pager { margin-top: 18px; justify-content: flex-end; flex-wrap: wrap; }
.aj-list :deep(a) { color: var(--el-color-primary); }
</style>
