export interface DataBinding { url: string; httpMethod?: string; beforeRequest?: string; baseParams?: string }
/* FORM */
/**
 * 表单生成器的配置
 */
export type FormFactory_Config = {
  /**
   * label 宽度
   */
  labelWidth?: number;
  infoApi?: string;

  /**
   * 数据绑定配置（创建）
   */
  createApi?: DataBinding | string;

  /**
   * 数据绑定配置（修改）
   */
  updateApi?: DataBinding | string;
  editApi?: DataBinding | string;

  /**
   * 是否创新/修改同一个接口，只是 HTTP 方法不同
   */
  isRESTful_writeApi?: boolean;

  jsonBased?: JsonBased;

  /**
   * 是否显示表单按钮
   */
  isShowBtns?: boolean;

  /**
   * 各个字段的配置
   */
  fields: FormFactory_ItemConfig[];
};

/**
 * JSON 表单的配置
 */
export type JsonBased = {
  /**
   * 是否基于 JSON  新建的
   */
  isJsonBased: boolean;

  /**
   * JSON 为多层结构，须指定某个对象，这里指定一个字段
   */
  key: string;
};

/**
 * JSON 值类型
 */
export type JsonType = "string" | "long_string" | "number" | "boolean" | undefined;

export type BaseModel = {
  name: string;

  label: string;

  isKey?: boolean;

  /**
   * 是否必填的
   */
  isNull?: boolean;

  comment?: string;

  length?: number;
  /** 兼容数据库字段宽度，校验时优先于 length。 */
  dataWidth?: number;

  defaultValue?: any;

  ext_attribs?: any;
};

/**
 * 表单生成器各个字段的配置
 */
export type FormFactory_ItemConfig = BaseModel & {
  /**
   * 是否显示
   */
  isShow: boolean;
  hideOnView?: boolean;
  hideOnCreate?: boolean;
  hideOnEdit?: boolean;

  /**
   * JSON 类型
   */
  jsonType?: JsonType;

  /**
   * UI 类型
   */
  uiType: number;

  /**
   * UI 布局
   */
  uiLayout?: number;

  /**
   * 校验的正则表达式
   */
  regexp?: string;

  /**
   * 验证错误时的信息
   */
  validMsg?: string;
};

/** 列表和表单共用的配置记录。 */
export type ConfigurableWidgetPO = {
  id?: number;

  name: string;

  config: string;

  // type: 'LIST' | 'FORM' | 'LIST_DEF' | 'FOR'
  type: string;
};


/**
 * JDBC 返回的数据库列的元数据
 */
export type CheckableDataBaseColumnMeta = {
    /**
     * 是否主键
     */
     isKey?: boolean;

     /**
      *默认值
     */
    defaultValue?: string | number | boolean | null;

    /**
     * 列名称
     */
    name: string;

    /**
     * 数据类型
     */
    type: string;

    /**
     * 数据长度
     */
    length?: number;

    /**
     * 字段说明
     */
    comment: string;

    /**
     * 是否非空
     */
    null: "YES" | "NO";


    /**
     * 可否选择的
     */
    checked?: boolean;
};

/**
 * 选择了的表及其模型（各字段）
 */
export type SelectedTable = {
    /**
     * 数据源 id
     */
    datasourceId: number;

    /**
     * 避免关联表查询，直接给出
     */
    datasourceName?: string;

    /**
     * 表名
     */
    tableName: string;

    /**
     * 表注释
     */
    comment?: string;

    /**
     * 多个字段
     */
    fields?: CheckableDataBaseColumnMeta[];

    /**
     * 单个字段
     */
    field?: CheckableDataBaseColumnMeta;
};