<!-- RMB 价格输入框 -->
<template>
    <Input type="text" :model-value="displayValue" @input.capture="validateInput"
        @compositionend.capture="validateInput" @update:model-value="updateValue">
        <template v-if="showSymbol" #prepend>￥</template>
        <template v-if="showYuan" #append>{{ inputInCents ? "分" : "元" }}</template>
    </Input>
</template>

<script setup lang="ts">
import { computed, type ComputedRef } from "vue";
import { Input } from "view-ui-plus";

interface RmbPriceInputProps {
    modelValue: string;
    inputInCents: boolean;
    showYuan: boolean;
    showSymbol: boolean;
    integerOnly: boolean;
}

const props: Readonly<RmbPriceInputProps> = defineProps({
    /** 金额文本，单位随 inputInCents 切换，空字符串表示未填写。 */
    modelValue: { type: String, default: "" },
    /** 是否按分输入，默认按元输入。切换时不自动换算已有金额。 */
    inputInCents: { type: Boolean, default: false },
    /** 是否在右侧显示当前单位，默认显示。按分输入时显示「分」。 */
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

const displayValue: ComputedRef<string> = computed(() => {
    if (!decimalPattern.test(props.modelValue))
        return "";

    return props.integerOnly ? props.modelValue.split(".")[0] : props.modelValue;
});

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

function updateValue(value: string): void {
    if (isValid(value) && value !== displayValue.value)
        emit("update:modelValue", value);
}
</script>
