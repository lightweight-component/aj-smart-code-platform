import { requestResponse, type ApiResponse } from '../../api/http';
import { runtimeConfig } from '../../config/runtime';

type Common = {
    id: number | null,
    configVersion: number,
    initId?: number,
    initialConfigId?: number,
    name: string,
    cfg: { fields: unknown[]; dataBinding: { tableName?: string }; apiUrl?: string },
    widgetType: string,
    editIndex: number,
    isShowPerview: boolean,
    emptyData(): void,
    $refs: Record<string, { cfg: unknown }>,
    datasourceId: number,
    datasourceName: string,
    tableName: string,
    $route: any,
    $Message: { error(message: string): void; success(message: string): void; warning(message?: string): void },
    getData: () => void,
    switchConfig: (id: unknown, loadTemplate?: boolean) => void
};

type FieldEditor = {
    cfg: { fields: Record<string, unknown>[] },
    editIndex: number,
    $el: HTMLElement,
    $Message: { error(message: string): void }
};

export default {
    props: {
        apiRoot: { type: String, required: false },  // 接口前缀 API 选择器需要这个属性,
        api: { type: String, required: false },     // 完整的 API 地址。与 接口前缀 二选一
        initId: Number, // 有 id 表示编辑
        initialConfigId: Number, // 新建时可读取一份配置作为初始值
    },
    data(this: Common) {
        return {
            id: this.initId || 0,
            configVersion: 0,
            name: '',
            isShowPerview: false,
            datasourceId: 0,    // 关联的数据源 id。不是数据绑定，没什么约束力，只是参考用
            datasourceName: '', // 关联的数据源名称。不是数据绑定，没什么约束力，只是参考用
            tableName: '',      // 关联的表名。不是数据绑定，没什么约束力，只是参考用
            editIndex: -1,
            widgetType: '' // 组件类型
        };
    },
    mounted(this: Common): void {
        this.switchConfig(this.$route.query.id ?? this.initId, true);
    },
    beforeUnmount(this: Common) {
        this.configVersion++;
    },
    watch: {
        '$route.query.id'(this: Common, id: unknown) {
            this.switchConfig(id);
        },
    },
    methods: {
        switchConfig(this: Common, value: unknown, loadTemplate = false): void {
            const id = typeof value === 'string' || typeof value === 'number' ? Number(value) : 0;
            this.configVersion++;
            this.id = Number.isSafeInteger(id) && id !== 0 ? id : null;
            this.datasourceId = 0;
            this.datasourceName = '';
            this.tableName = '';
            this.editIndex = -1;
            this.isShowPerview = false;
            this.emptyData();

            if (this.id || (loadTemplate && this.initialConfigId))
                this.getData();
        },
        /**
         * 获取单个数据
         */
        getDataBase(this: Common, cb?: Function): void {
            const configId = this.id || this.initialConfigId;
            const version = this.configVersion;
            requestResponse<any>(`${runtimeConfig.adminApiRoot}/common_api/ds_widget_config/${configId}`).then((j: ApiResponse<any>) => {
                if (version !== this.configVersion)
                    return;
                let r: any = j.data;

                if (r) {
                    this.name = r.name;
                    this.datasourceId = r.datasourceId || 0;
                    this.datasourceName = r.datasourceName || 0;
                    this.tableName = r.tableName || 0;
                    this.cfg = r.config;
                    cb && cb(r);
                    this.$refs.LivePerview.cfg = this.cfg;
                } else
                    this.$Message.warning('获取配置失败');
            }).catch((error: unknown) => {
                if (version === this.configVersion)
                    this.$Message.error(error instanceof Error ? error.message : '请求失败');
            });
        },

        /**
         * 创建 api-> 持久化
         */
        saveOrUpdate(this: Common): void {
            let config: any = this.cfg;
            const version = this.configVersion;

            if (!this.name) {
                this.$Message.error('保存失败。请输入名称');
                return;
            }

            let valueObj: ConfigurableWidgetPO = {
                name: this.name,
                config: JSON.stringify(config, null, 1),
                type: this.widgetType
            };

            if (this.id) {
                valueObj.id = this.id;

                requestResponse<any>(`${runtimeConfig.adminApiRoot}/common_api/ds_widget_config`, { method: 'PUT', body: valueObj }).then((j: ApiResponse<any>) => {
                    if (j.status)
                        this.$Message.success('修改成功');
                    else
                        this.$Message.warning(j.message);
                }).catch((error: unknown) => { this.$Message.error(error instanceof Error ? error.message : '请求失败'); });
            } else
                requestResponse<any>(`${runtimeConfig.adminApiRoot}/common_api/ds_widget_config`, { method: 'POST', body: valueObj }).then((j: ApiResponse<any>) => {
                    if (j.status) {
                        this.$Message.success('创建成功');
                        if (version === this.configVersion)
                            this.id = j.data.newlyId;
                    } else
                        this.$Message.warning(j.message);
                }).catch((error: unknown) => { this.$Message.error(error instanceof Error ? error.message : '请求失败'); });
        },

        /**
         * 新增
         */
        addRow_(this: FieldEditor, row: Record<string, unknown>): void {
            this.cfg.fields.push(row);
            this.editIndex = this.cfg.fields.length - 1;
            const container = this.$el.querySelector('.content-panel');
            if (container)
                setTimeout(() => container.scrollTop = container.scrollHeight, 200); // 滚动到底部
        },

        /**
         * 保存新增
         */
        saveAddRow_(this: FieldEditor, s1: string, s2: string): void {
            const row = this.cfg.fields[this.editIndex];

            if (!row?.[s1] || !row[s2]) {
                this.$Message.error('请填写完整内容');
                return;
            }

            this.editIndex = -1;
        },

        cancelAddRow(this: FieldEditor): void {
            if (this.editIndex === -1)
                return;

            this.cfg.fields.splice(this.editIndex, 1);
            this.editIndex = -1;
        },

        syncData(this: FieldEditor, fields: FieldEditor["cfg"]["fields"]): void {
            if (this.editIndex !== -1)
                this.editIndex = fields.indexOf(this.cfg.fields[this.editIndex]);

            this.cfg.fields = fields;
        },

        /**
         * 默认的清空数据方法，用于新建的状态。子类可以覆盖
         */
        emptyData(this: Common): void {
            this.name = this.cfg.dataBinding.tableName = this.cfg.apiUrl = '';
            this.cfg.fields = [];
        },

        /**
         * 预览
         */
        perview(this: Common): void {
            this.$refs.preview.cfg = this.cfg;
            this.isShowPerview = true;
        }
    },
}
