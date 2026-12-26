import type { InjectionKey } from "vue";

export interface FormButtonOptions {
  buttonKey?: string; // 事件标识，默认使用字段名
  buttonText?: string; // 按钮文字，默认使用字段标题
  buttonIcon?: string;
  buttonType?: "default" | "primary" | "dashed" | "text" | "info" | "success" | "warning" | "error";
  buttonSize?: "small" | "default" | "large";
  disabled?: boolean;
  isReadonly?: boolean;
  hideLabel?: boolean;
  showInView?: boolean;
}

export interface FormButtonField {
  name: string;
  label: string;
  uiType: number;
  ext_attribs?: FormButtonOptions;
  [key: string]: unknown;
}

export interface FormButtonContext {
  buttonKey: string; // 调用方按此标识区分操作
  field: FormButtonField; // 当前按钮配置
  data: Record<string, unknown>; // 当前表单数据，修改后控件同步更新
  status: 0 | 1 | 2; // 查看、新增、编辑
  entityId: string | number; // 业务记录 ID
  formId: number; // 表单配置 ID
  validate: () => Promise<boolean>; // 手动触发表单校验
  setLoading: (loading: boolean) => void; // 仅控制当前按钮
}

type ButtonClick = Pick<FormButtonContext, "buttonKey" | "field" | "data" | "setLoading">;
export const formButtonKey: InjectionKey<(click: ButtonClick) => void> = Symbol("formButton");
