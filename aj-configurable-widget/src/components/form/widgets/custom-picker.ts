import type { InjectionKey } from "vue";

export interface PickerResult {
  value: string | number; // 关联记录的 ID
  label: string; // 输入框显示的名称
}

export interface CustomPickerOptions {
  pickerKey?: string; // 业务选择器标识
  displayField?: string; // 表单中存放名称的字段
  pickerTitle?: string; // 弹窗标题
  pickerWidth?: number; // 弹窗宽度，默认 800px
  clearable?: boolean; // 默认允许清空
  saveDisplayField?: boolean; // 默认不提交外显名称
  disabled?: boolean;
  isReadonly?: boolean;
}

export interface CustomPickerField {
  name: string;
  label: string;
  ext_attribs?: CustomPickerOptions;
  [key: string]: unknown;
}

export interface CustomPickerContext {
  pickerKey: string;
  field: CustomPickerField;
  value: string | number | null;
  label: string;
  data: Readonly<Record<string, unknown>>;
  select: (result: PickerResult) => void;
  close: () => void;
}

export const openPickerKey: InjectionKey<(request: Omit<CustomPickerContext, "close">) => void> = Symbol("openPicker");

export function displayKey(field: CustomPickerField): string {
  const key: string = field.ext_attribs?.displayField?.trim() ?? "";
  return key === field.name ? "" : key;
}
