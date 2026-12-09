import RmbPriceComponent from "./components/component/rmb-price.vue";
import RmbPriceInputComponent from "./components/component/rmb-price-input.vue";

export { default as ListLoader } from "./components/list/list-loader.vue";
export { default as FormLoader } from "./components/form/form-loader.vue";
export { default as ListMgr } from "./components/list/list.vue";
export { default as FormMgr } from "./components/form/list.vue";
export { default as ListInfo } from "./components/list/info.vue";
export { default as FormInfo } from "./components/form/info/info.vue";

/** 人民币价格显示组件。接收以分为单位的整数金额，并按配置显示为元。 */
export const RmbPrice: typeof RmbPriceComponent = RmbPriceComponent;

/** 人民币价格输入框。基于 View UI Plus Input，默认按元输入，也可切换为按分输入。 */
export const RmbPriceInput: typeof RmbPriceInputComponent = RmbPriceInputComponent;
