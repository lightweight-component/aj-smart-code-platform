
<template>

    <AInput v-validate-price :key="`${showSymbol}-${showYuan}`" type="text" :value="displayValue"  @update:value="updateValue">
        <template v-if="showSymbol" #addonBefore>￥</template>
        <template v-if="showYuan" #addonAfter>元</template>
    </AInput>
</template>

<script setup lang="ts">
import { Input as AInput } from "ant-design-vue";

import { computed, shallowRef, watch, type ComputedRef, type ShallowRef } from "vue";

interface RmbPriceInputProps {
    modelValue: string;
    inputInCents: boolean;
    showYuan: boolean;
    showSymbol: boolean;
    integerOnly: boolean;
}

const props: Readonly<RmbPriceInputProps> = defineProps({
    /** 绑定的金额文本，空字符串表示未填写。 */
    modelValue: { type: String, default: "" },
    /** 是否以分接收和回传绑定值。输入框内始终显示元。 */
    inputInCents: { type: Boolean, default: false },
    /** 是否在右侧显示「元」，默认显示。 */
    showYuan: { type: Boolean, default: true },
    /** 是否在左侧显示「￥」，默认隐藏。 */
    showSymbol: { type: Boolean, default: false },
    /** 是否只允许整数。启用时隐藏已有金额的小数部分，默认允许小数。 */
    integerOnly: { type: Boolean, default: false },
});

const emit = defineEmits<{
    "update:modelValue": [value: string];
}>();

const decimalPattern: RegExp = /^\d*(?:\.\d*)?$/;
const integerPattern: RegExp = /^\d*$/;
const draft: ShallowRef<{ text: string; modelValue: string } | null> = shallowRef(null); // 保留输入中的小数点和末尾零

const displayValue: ComputedRef<string> = computed(() => {
    if (!decimalPattern.test(props.modelValue))
        return "";

    if (props.inputInCents && draft.value?.modelValue === props.modelValue)
        return draft.value.text;

    const yuan: string = props.inputInCents ? shiftDecimal(props.modelValue, -2) : props.modelValue;
    return props.integerOnly ? yuan.split(".")[0] : yuan;
});

watch(() => props.modelValue, value => {
    if (draft.value?.modelValue !== value)
        draft.value = null;
});
watch([() => props.inputInCents, () => props.integerOnly], () => { draft.value = null; });

function shiftDecimal(value: string, places: -2 | 2): string {
    if (!value || value === ".")
        return "";

    const [whole, fraction = ""] = value.split(".");
    const digits: string = whole + fraction;
    const point: number = whole.length + places;
    const integer: string = (point <= 0 ? "0" : digits.slice(0, point).padEnd(point, "0")).replace(/^0+(?=\d)/, "");
    const decimal: string = (point < 0 ? "0".repeat(-point) + digits : digits.slice(point)).replace(/0+$/, "");
    return decimal ? integer + "." + decimal : integer;
}

function isValid(value: string): boolean {
    return (props.integerOnly ? integerPattern : decimalPattern).test(value);
}

function validateInput(event: Event): void {
    if (event instanceof InputEvent && event.isComposing)
        return;

    const input: EventTarget | null = event.target;
    if (input instanceof HTMLInputElement && !isValid(input.value))
        input.value = displayValue.value;
}

const vValidatePrice = {
    mounted(root: HTMLElement) {
        root.addEventListener("input", validateInput, true);
        root.addEventListener("compositionend", validateInput, true);
    },
    beforeUnmount(root: HTMLElement) {
        root.removeEventListener("input", validateInput, true);
        root.removeEventListener("compositionend", validateInput, true);
    },
};

function updateValue(value: string): void {
    if (!isValid(value) || value === displayValue.value)
        return;

    const modelValue: string = props.inputInCents ? shiftDecimal(value, 2) : value;
    if (props.inputInCents)
        draft.value = { text: value, modelValue };

    if (modelValue !== props.modelValue)
        emit("update:modelValue", modelValue);
}
</script>
