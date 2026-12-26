import JsonEditorComponent from "./components/component/json-editor.vue";
import RmbPriceComponent from "./components/component/rmb-price.vue";
import RmbPriceInputComponent from "./components/component/rmb-price-input.vue";

export { default as ListLoader } from "./components/list/list-loader.vue";
export { default as FormLoader } from "./components/form/form-loader.vue";
export { default as ListMgr } from "./components/list/list.vue";
export { default as FormMgr } from "./components/form/list.vue";
export { default as ListInfo } from "./components/list/info.vue";
export { default as FormInfo } from "./components/form/info/info.vue";

/** JSON 文本编辑器，支持 v-model、语法高亮、校验和格式化。 */
export const JsonEditor: typeof JsonEditorComponent = JsonEditorComponent;

/** 人民币价格显示组件。接收以分为单位的整数金额，并按配置显示为元。 */
export const RmbPrice: typeof RmbPriceComponent = RmbPriceComponent;

/** 人民币价格输入框。始终按元显示和编辑，可配置绑定值以分为单位。 */
export const RmbPriceInput: typeof RmbPriceInputComponent = RmbPriceInputComponent;

export type { CustomPickerContext, CustomPickerField, CustomPickerOptions, PickerResult } from "./components/form/widgets/custom-picker";
export type { FormButtonContext, FormButtonField, FormButtonOptions } from "./components/form/widgets/custom-button";

export { cellRender } from "./components/list/cell-render";
export type * from "./types/list-widget";
export type * from "./types/form-widget";
