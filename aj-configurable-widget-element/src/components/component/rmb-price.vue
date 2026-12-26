<!-- RMB 价格显示器，输入分，转换元显示 -->
<template>
    <span>{{ displayPrice }}</span>
</template>

<script setup lang="ts">
import { computed, type ComputedRef } from "vue";

interface RmbPriceProps {
    cents: number;
    showYuan: boolean;
    showSymbol: boolean;
    integerOnly: boolean;
    useGrouping: boolean;
}

const props: Readonly<RmbPriceProps> = defineProps({
    /** 人民币金额，单位为分。必填，须传入整数，例如 1234 表示 12.34 元。 */
    cents: { type: Number, required: true },
    /** 是否在金额右侧显示「元」，默认显示。 */
    showYuan: { type: Boolean, default: true },
    /** 是否在金额左侧显示「￥」，默认隐藏。 */
    showSymbol: { type: Boolean, default: false },
    /** 是否只显示整数元。启用后直接舍去角、分，默认保留两位小数。 */
    integerOnly: { type: Boolean, default: false },
    /** 是否用逗号分隔千位，例如 1000 显示为 1,000。默认关闭。 */
    useGrouping: { type: Boolean, default: false },
});

const yuanFormatter: Intl.NumberFormat = new Intl.NumberFormat("zh-CN");

const displayPrice: ComputedRef<string> = computed(() => {
    if (!Number.isSafeInteger(props.cents)) {
        console.warn(`非法格式输入 ${props.cents}`);
        return "";
    }

    const absoluteCents: number = Math.abs(props.cents);
    const remainder: number = absoluteCents % 100;
    const yuan: number = (absoluteCents - remainder) / 100;
    const whole: string = props.useGrouping ? yuanFormatter.format(yuan) : String(yuan);
    const fraction: string = props.integerOnly ? "" : "." + String(remainder).padStart(2, "0");
    const sign: string = props.cents < 0 && (!props.integerOnly || yuan > 0) ? "-" : "";
    const symbol: string = props.showSymbol ? "￥" : "";
    const unit: string = props.showYuan ? "元" : "";

    return sign + symbol + whole + fraction + unit;
});
</script>