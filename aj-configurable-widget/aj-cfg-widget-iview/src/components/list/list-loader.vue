<template>
    <div>
        <span v-if="modalInfo || !isShowForm">
            <Card :bordered="false" dis-hover>
                <!-- 搜索表单 -->
                <div style="margin:20px 0;  overflow: hidden;">
                    <div class="common-search-panel" v-if="showSearch">
                        <span style="float:right;">
                            <Button type="primary" icon="ios-search" @click="search">查询</Button>
                            <Button style="margin-left:10px" @click="reset">重置</Button>
                        </span>
                        <Input suffix="ios-search" v-model="list.search.name" @on-enter="search" clearable
                            :placeholder="'请输入' + widgetName_ + '名称'" />
                    </div>
                    <div class="toolbar">

                        <Tooltip v-if="showExportCvsBtn" class="ivu-ml" content="导出 CSV" placement="top">
                            <button type="button" class="export-csv-button" aria-label="导出 CSV"
                                @click="exportCsv(list.columns, list.data)">
                                <Icon size="20" type="md-download" />
                            </button>
                        </Tooltip>

                        <Tooltip class="ivu-ml" content="刷新" placement="top">
                            <Icon size="20" type="ios-refresh" @click="getData" style="cursor: pointer;" />
                        </Tooltip>
                        <slot name="toolbar"></slot>
                        <Button v-if="showCreateBtn" type="primary" icon="md-add" @click="onCreate()">新建{{
                            widgetName_ }}</Button>
                    </div>
                </div>
                <Table stripe ref="table" style="clear:both" :columns="list.columns" :data="list.data"
                    :loading="list.loading">
                    <template v-slot:action="{ row }">
                        <slot name="list_action" :item="row"></slot>

                        <a style="color:green;" @click.stop="onEdit(row.id)" v-if="showEditBtn">{{ editBtnAsView ? '查看'
                            :
                            '编辑' }}</a>
                        <Divider type="vertical" v-if="showEditBtn" />
                        <Poptip confirm transfer title="是否要删除此行？" @on-ok="deleteInfo(row.id)">
                            <a style="color:red;">删除</a>
                        </Poptip>
                    </template>
                </Table>

                <Page class="ivu-mt ivu-text-right" :total="list.total" :model-value="list.pageNo" show-total show-sizer :page-size-opts="[9, 10, 20, 30, 40, 50, 100]"
                    :page-size="list.limit" @on-change="onPageNoChange" @on-page-size-change="handleChangePageSize" />
            </Card>
        </span>

        <Modal v-if="modalInfo" v-model="isShowForm" :title="widgetName_" width="800" footer-hide>
            <FormLoader ref="modalForm" @button-click="emit('button-click', $event)">
                <template v-if="$slots.customPicker" #customPicker="context">
                    <slot name="customPicker" v-bind="context" />
                </template>
            </FormLoader>
        </Modal>

        <span v-if="!modalInfo && isShowForm">
            <a href="#" @click.prevent="isShowForm = false">返回列表</a>
            <FormLoader ref="inlineForm" style="width:1200px;margin: 0 auto;" @button-click="emit('button-click', $event)">
                <template v-if="$slots.customPicker" #customPicker="context">
                    <slot name="customPicker" v-bind="context" />
                </template>
            </FormLoader>
        </span>
    </div>
</template>

<script lang="ts">
import { h as createVNode } from "vue";
import { Tooltip } from "view-ui-plus";
import RmbPrice from "../component/rmb-price.vue";
import type { iViewTableColumn, JsonParam, TableColumn } from "../../types/list-widget";

/**
 * 常见的单元格渲染器
 */
export function cellRender(rendererColDef: iViewTableColumn, item: TableColumn): void {
    if (item.isOneLine) {
        rendererColDef.ellipsis = true;
        rendererColDef.tooltip = true;
    }

    if (item.render && item.render != 'raw') {
        if (item.render === 'email' || item.render === 'link' || item.render === 'link_http') {
            rendererColDef.render = renderLink(item.render);
            if (item.render === 'link_http')
                rendererColDef.minWidth = item.minWidth ?? 150;
        }

        if (item.render == 'sex')
            rendererColDef.render = sex;

        if (item.render == 'date')
            rendererColDef.render = date;

        if (item.render == 'short_date')
            rendererColDef.render = short_date;

        if (item.render == 'long_date')
            rendererColDef.render = long_date;

        if (item.render == 'thumb')
            rendererColDef.render = thumb;

        if (item.render == 'stat')
            rendererColDef.render = state;

        if (item.render == 'boolean_value')
            rendererColDef.render = booleanValue;

        if (item.render == 'price')
            rendererColDef.render = price;

        if (item.render === 'rmb_price') {
            rendererColDef.render = (_h: unknown, { row }: { row: Record<string, unknown> }) => {
                const value: unknown = row[item.key];
                const cents: unknown = typeof value === 'string' && /^-?\d+$/.test(value.trim()) ? Number(value) : value;
                if (typeof cents !== 'number' || !Number.isSafeInteger(cents))
                    return '';

                return createVNode(RmbPrice, {
                    cents, showYuan: item.showYuan, showSymbol: item.showSymbol,
                    integerOnly: item.integerOnly, useGrouping: item.useGrouping,
                });
            };
        }

        if (item.render == 'clk_event' && item.clkEvent)
            try {
                rendererColDef.render = clk_event(eval(item.clkEvent));
            } catch (e) {
                alert('eval 代码错误，请检查配置 code: ' + item.clkEvent);
            }

        if (item.render == 'render') {
            if (item.isCode && item.customRender)
                rendererColDef.render = eval(item.customRender);

            if (!item.isCode && item.customRenderKV)
                rendererColDef.render = customRender(item.customRenderKV as unknown as JsonParam[], item.isBorder);
        }
    }
}

/**
 * 渲染 状态 单元格
 * 
 * @param h 
 * @param params 
 * @returns 
 */
function state(h: (a: string, b: object, c: string) => any, params: any) {
    const value = params.row[params.column.key]; // 取出当前值
    const dot: string = '•';

    switch (value) {
        case 0:
            return h('div', {
                style: { color: '#52c41a', fontSize: '20px' },
                attrs: { title: '正常' }
            }, dot);
        case -1:
            return h('div', {
                style: { color: 'red', fontSize: '20px' },
                attrs: { title: '已删除' }
            }, dot);
        default:
            return h('div', {
                style: { color: 'yellow', fontSize: '20px' },
                attrs: { title: '已禁用/已下线' }
            }, dot);
    }
}

// function sex(h: (a: string, b: string) => any, params: any) {
//     const value: number = params.row[params.column.key]; // 取出当前值
//     let str = '';

//     switch (value) {
//         case 1:
//             str = '男';
//             break;
//         case 2:
//             str = '女';
//             break;
//         case 0:
//         default:
//             str = '未知';
//     }

//     return h('span', str);
// }

function sex(h: (a: string, b: string) => any, params: any) {
    const value: string = params.row[params.column.key]; // 取出当前值
    let str: string = '';

    switch (value) {
        case 'MALE':
            str = '男';
            break;
        case 'FEMALE':
            str = '女';
            break;
        case 'UNKONWN':
        default:
            str = '未知';
    }

    return h('span', str);
}

function renderLink(type: 'email' | 'link' | 'link_http') {
    return (h: typeof createVNode, { row, column }: { row: Record<string, string>; column: iViewTableColumn }) => {
        const value: string = row[column.key];
        if (!value)
            return '';

        const label: string = type === 'link' ? '超链接' : value;
        const attrs = type === 'email' ? { href: 'mailto:' + value } : { href: value, target: '_blank' };
        if (!column.tooltip)
            return h('a', attrs, label);

        // View UI Plus 的自定义 render 列需要自行渲染 Tooltip。
        return h(Tooltip, {
            class: 'ivu-table-cell-tooltip', content: value, transfer: true, maxWidth: 320,
        }, {
            default: () => h('a', { ...attrs, class: 'ivu-table-cell-tooltip-content' }, label),
        });
    };
}

function date(h: (a: string, c: object, b: string) => any, params: any) {
    const value: string = params.row[params.column.key]; // 取出当前值

    if (value) {
        if (value.indexOf(':') != -1) {
            const arr: string[] = value.split(':');
            arr.pop();
            arr.pop();

            return value ? arr.join('').replace(/\s\d+$/, '').replaceAll('T0000', '') : '';
        } else
            return value;
    } else
        return '';
}

function long_date(h: (a: string, b: string) => any, params: any) {
    const value: string = params.row[params.column.key]; // 取出当前值

    if (value && isoDateTimeRegex.test(value)) // 先判断是否 ISO 8601 格式的日期和时间 的字符串
        return h('span', convertDateLong(value));

    return value ? h('span', value) : '';
}

const isoDateTimeRegex = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2}(?:.\d*)?)$/;

function convertDate(isoDate: any): string {
    const date = new Date(isoDate);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();
    const minute = date.getMinutes() === 0 ? '00' : date.getMinutes();

    return `${year}-${month}-${day} ${hour}:${minute}`;
}

function convertDateLong(isoDate: any): string {
    const date = new Date(isoDate);
    const year = date.getFullYear();
    const month = date.getMonth() + 1;
    const day = date.getDate();
    const hour = date.getHours();
    const minute = date.getMinutes() === 0 ? '00' : date.getMinutes();
    const seconds = date.getSeconds();

    return `${year}-${month}-${day} ${hour}:${minute}:${seconds}`;
}

function short_date(h: (a: string, b: string) => any, params: any): string {
    const value: string = params.row[params.column.key]; // 取出当前值

    if (value) {
        if (isoDateTimeRegex.test(value)) // 先判断是否 ISO 8601 格式的日期和时间 的字符串
            return h('span', convertDate(value));

        const arr: string[] = value.split(':');
        arr.pop();

        return value ? h('span', arr.join(':')) : '';
    } else
        return '';
}

function thumb(h: (a: string, b: object, c?: any[]) => any, params: any) {
    const value: string = params.row[params.column.key]; // 取出当前值
    // console.log(value)

    // return value ? h('a', {
    //     attrs: {
    //         href: value, target: '_blank', title: value
    //     }
    // }, [
    //     h('img', {
    //         attrs: {
    //             src: 'https://picx.zhimg.com/3b9d1cb5b_l.jpg?source=172ae18b', style: 'max-width:100px;max-height:50px;'
    //         }
    //     })
    // ]) : '';

    if (!value)
        return '';

    const isBase64Image: boolean = value.startsWith('iVBOR') || value.startsWith('/9j');
    const a: any = isBase64Image ?
        { href: 'javascript:void(0);' } :
        { href: value, target: '_blank', title: value };

    return h('a', a, [
        h('img', {
            src: isBase64Image ? 'data:image/*;base64,' + value : value,
            // 对于内联样式，可以直接传递字符串或对象
            style: 'max-width:100px;max-height:50px;margin-top:5px'
        })
    ]);
}

function clk_event(clk: (a: any) => any): (h: (a: string, b: object, c: string) => any, params: any) => any {
    return (h: (a: string, b: object, c: string) => any, params: any) => {
        const value: string = params.row[params.column.key]; // 取出当前值

        return value ? h('a', {
            on: { 'click': () => clk(params.row) }
        }, value) : '';
    };
}

function booleanValue(h: (a: string, b: string) => any, params: any): string {
    const value: boolean = params.row[params.column.key]; // 取出当前值

    return value ? '是' : '否';
}

function price(h: (a: string, b: string) => any, params: any): string {
    const value: number | null = params.row[params.column.key]; // 取出当前值

    if (!value)
        return '';

    const amountInYuan: number = value / 100;

    return amountInYuan.toFixed(2);
}

function customRender(arr: JsonParam[], isBorder?: boolean): (h: (a: string, b: any, c: any) => any, params: any) => any {
    // arr to map
    const map: { [key: string]: any } = {};
    arr.forEach(item => map[(item.value) + ""] = item);

    return (h: (a: string, b: any, c: any) => any, params: any) => {
        const value: string = params.row[params.column.key]; // 取出当前值
        const _value: any = map[value].name;
        let style: any = undefined;

        if (isBorder) {
            style = {
                style: {
                    border: '1px solid',
                    borderColor: 'gray',
                    padding: '2px 5px',
                    fontSize: '13px',
                    color: 'gray',
                    borderRadius: '4px'
                }
            };

            if (map[value]) {
                const color: string | undefined = map[value].color;

                if (color) {
                    style.style.borderColor = color;
                    style.style.color = color;
                }
            }
        }

        return (value == '0' || value) ? h('span', style, _value) : '';
    };
}
</script>

<script setup lang="ts">
import { closeFormKey } from "../form/form-context";
import { provide, getCurrentInstance, nextTick, onMounted, reactive, ref, useTemplateRef, watch, type ComponentPublicInstance, type Ref } from "vue";
import { useRouter } from "vue-router";
import { Message } from "view-ui-plus";
import { requestResponse } from "../../api/http";
import { runtimeConfig } from "../../config/runtime";
import type { ListFactory_ListConfig_New } from "../../types/list-widget";
import { getRealUrl } from "../common/utils";
import FormLoader from "../form/form-loader.vue";

import type { FormButtonContext } from "../form/widgets/custom-button";

defineOptions({ name: "ListLoader" });

const emit = defineEmits<{
    "button-click": [context: FormButtonContext]; // 转发内置表单的自定义按钮点击事件
}>();

const props = defineProps({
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

const router: ReturnType<typeof useRouter> = useRouter();
const instance = getCurrentInstance(); // 兼容原有父组件的列表操作回调
const table = useTemplateRef<{
    exportCsv(options: { filename: string; columns: unknown[]; data: unknown[] }): void;
}>("table"); // 当前 View UI Plus 表格
const modalForm = useTemplateRef<InstanceType<typeof FormLoader>>("modalForm"); // 弹窗表单
const inlineForm = useTemplateRef<InstanceType<typeof FormLoader>>("inlineForm"); // 内嵌表单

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

watch(colDefId, () => void getRemoteColDef());
watch(cfg, renderConfig, { deep: true });
provide(closeFormKey, () => { isShowForm.value = false; });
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
    bindingFormId.value = config.bindingFormId || 0;
    listApiUrl_.value = config.dataBinding?.url ? getRealUrl(config.dataBinding.url) : "";
    list.columns = [];

    for (const item of config.fields) {
        if (!item.isShow)
            continue;

        const column: iViewTableColumn = {
            title: item.title, key: item.key, width: item.width, minWidth: item.minWidth, align: item.align,
        };
        cellRender(column, item);
        list.columns.push(column);
    }

    if (props.defaultAction)
        list.columns.push({ title: "操作", slot: "action", align: "center", width: 200 });

    void getData();
}

async function getData(): Promise<void> {
    if (!listApiUrl_.value) {
        list.data = [];
        list.total = 0;
        return;
    }

    list.loading = true;
    try {
        const response = await requestResponse<{ zero?: boolean; list: unknown[]; totalCount: number }>(listApiUrl_.value, {
            params: { name: list.search.name || undefined, pageNo: list.pageNo, pageSize: list.pageSize },
        });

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
        Message.error(error instanceof Error ? error.message : "请求失败");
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
    list.limit = list.pageSize = pageSize;
    void getData();
}

function reset(): void {
    list.pageNo = 1;
    list.search.name = "";
    void getData();
}

function exportCsv(columns: unknown[], data: unknown[]): void {
    table.value?.exportCsv({
        filename: "Export data",
        columns: columns.filter(column => (column as { slot?: string }).slot !== "action"),
        data,
    });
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
.export-csv-button {
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    cursor: pointer;
}

.toolbar {
    margin-bottom: 20px;
    overflow: hidden;
    float: right;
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

.common-search-panel {
    width: 380px;
    float: left;
}

.common-search-panel .ivu-input-type-text {
    width: 200px;
    margin: 0 10px 16px 0;
}
</style>
