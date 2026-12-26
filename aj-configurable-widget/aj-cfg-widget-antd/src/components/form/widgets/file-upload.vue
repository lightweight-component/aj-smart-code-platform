<template>
    <span>
        <AInput readonly placeholder="请上传文件" :value="fileUrl">
        <template #addonAfter>
            <ASpace :size="0">
                <AUpload :disabled="!uploadUrl" :action="uploadUrl" :show-upload-list="false" @change="uploadChanged">
                    <AButton :disabled="!uploadUrl" title="上传文件"><template #icon><UploadOutlined /></template>上传文件</AButton>
                </AUpload>
                <AButton title="下载文件" :disabled="!fileUrl" @click="downloadFile"><template #icon><DownloadOutlined /></template>下载文件</AButton>
            </ASpace>
        </template>
        </AInput>
        <div class="msg"></div>
    </span>
</template>

<script setup lang="ts">
import { Input as AInput, Space as ASpace, Upload as AUpload, Button as AButton, message as Message } from "ant-design-vue";
import { UploadOutlined, DownloadOutlined } from "@ant-design/icons-vue";

import { computed, type ComputedRef } from "vue";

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

function uploadChanged({ file }: import("ant-design-vue").UploadChangeParam): void {
    if (file.status === "error") { Message.error("上传失败"); return; }
    if (file.status !== "done") return;
    const response: UploadResponse = file.response;
    if (!response?.status || !response.data?.url) {
        Message.error(response?.message || "上传失败");

        return;
    }

    emit("update:modelValue", response.data.url);
    const size: string = ((file.size ?? 0) / 1024).toFixed(2);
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
