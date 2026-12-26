<template>
    <span>
        <Input readonly placeholder="请上传文件" :model-value="fileUrl">
        <template #append>
            <Space split :size="0">
                <Upload :action="uploadUrl" :show-upload-list="false" :on-success="onSuccess">
                    <Button icon="ios-cloud-upload" title="上传文件">上传文件</Button>
                </Upload>
                <Button icon="ios-cloud-download" title="下载文件" :disabled="!fileUrl" @click="downloadFile">下载文件</Button>
            </Space>
        </template>
        </Input>
        <div class="msg"></div>
    </span>
</template>

<script setup lang="ts">
import { computed, type ComputedRef } from "vue";
import { Message } from "view-ui-plus";

interface UploadResponse {
    status: boolean;
    data?: { url: string };
    message?: string;
}

const props = defineProps<{
    value: unknown; // 当前文件地址，空值表示尚未上传
    uploadUrl: string; // 接收文件上传的接口地址
}>();

const emit = defineEmits<{
    "update:modelValue": [url: string]; // 上传成功后将文件地址同步到表单
}>();

const fileUrl: ComputedRef<string> = computed(() => typeof props.value === "string" ? props.value : "");

function onSuccess(response: UploadResponse, file: File): void {
    if (!response.status || !response.data?.url) {
        Message.error(response.message || "上传失败");
        
        return;
    }

    emit("update:modelValue", response.data.url);
    const size: string = (file.size / 1024).toFixed(2);
    Message.success(`上传成功：${file.name}，大小：${size}kb`);
}

function downloadFile(): void {
    if (!fileUrl.value)
        return;

    const newWindow: Window | null = window.open(fileUrl.value, "_blank");
    if (!newWindow)
        Message.warning("下载窗口被拦截，请允许浏览器弹出窗口");
}
</script>