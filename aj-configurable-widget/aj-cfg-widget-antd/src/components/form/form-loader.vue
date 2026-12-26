<template>
  <FromRenderer ref="renderer" :cfg="cfg" :status="status" />
  <AModal v-if="picker" :open="true" :footer="null"
    :title="picker.field.ext_attribs?.pickerTitle || '选择' + picker.field.label"
    :width="picker.field.ext_attribs?.pickerWidth || 800" @cancel="picker.close">
    <slot name="customPicker" v-bind="picker">
      <p>请通过 #customPicker 插槽提供选择器（{{ picker.pickerKey }}）。</p>
    </slot>
  </AModal>
  <div class="btns" v-if="isShowBtns">
    <span v-if="isShowInfoBtn">
      <AInput style="width:50px" v-model:value="entityId" /> <AButton style="width:90px" @click="loadInfo">加载</AButton>
    </span>
    <AButton type="primary" v-if="status === 1" @click="create">创建</AButton>
    <AButton type="primary" v-if="status === 2" @click="update">保存</AButton>
    <AButton @click="goBack">返回</AButton>
  </div>
</template>

<script setup lang="ts">
import { writeApi } from "./api-url";
import { Modal as AModal, Input as AInput, Button as AButton, message as Message } from "ant-design-vue";
import type { FormFactory_Config } from "../../types/form-widget";


import { getCurrentInstance, inject, onMounted, provide, ref, shallowRef, useTemplateRef, watch, type Ref, type ShallowRef } from "vue";
import { routeLocationKey, routerKey } from "vue-router";

import { requestResponse } from "../../api/http";
import { runtimeConfig } from "../../config/runtime";
import { getRealUrl, formatDate } from "../common/utils";
import { closeFormKey } from "./form-context";
import FromRenderer from "./renderer/form-factory-renderer.vue";
import { displayKey, openPickerKey, type CustomPickerContext } from "./widgets/custom-picker";
import { formButtonKey, type FormButtonContext } from "./widgets/custom-button";

defineOptions({ name: "FormLoader" });

const props = defineProps({
  id: Number, // 表单配置 ID
  useRouteId: { type: Boolean, default: true }, // 独立新增弹窗可关闭，避免读取宿主页面的记录 ID
  isShowInfoBtn: { type: Boolean, default: false }, // 是否显示按记录 ID 加载的调试控件
  isShowBtns: { type: Boolean, default: true }, // 是否显示表单操作按钮
});

const emit = defineEmits<{
  "button-click": [context: FormButtonContext]; // 将自定义按钮操作交给业务页面
  created: [newlyId: number | string, entity: Record<string, unknown> & { id: number | string }]; // 创建成功后返回 ID 和提交时的实体快照
}>();

const route = inject(routeLocationKey, null);
const router = inject(routerKey, null);
const parent = getCurrentInstance()?.parent;
const closeForm = inject(closeFormKey, null);
const renderer = useTemplateRef<{ data: Record<string, unknown>; validate(): Promise<boolean> }>("renderer");
const formId: Ref<number> = ref(props.id || 0); // 当前表单配置 ID
const entityId: Ref<number | string> = ref(0); // 当前记录 ID，调试输入框可传入文本
const cfg: Ref<Partial<FormFactory_Config> & { infoApi?: string }> = ref({ fields: [] }); // 当前表单定义
const status: Ref<0 | 1 | 2> = ref(1); // 0=查看，1=新增，2=修改
const picker: ShallowRef<CustomPickerContext | null> = shallowRef(null); // 当前弹窗对应的选择器

provide(formButtonKey, click => {
  const form = renderer.value;
  if (!form)
    return;
  emit("button-click", {
    ...click,
    formId: formId.value,
    entityId: entityId.value,
    status: status.value,
    validate: () => form.validate(),
  });
});

provide(openPickerKey, request => {
  const context: CustomPickerContext = {
    ...request,
    select(result) {
      // 忽略已关闭弹窗的异步回调，避免覆盖另一个字段。
      if (picker.value !== context)
        return;
      request.select(result);
      context.close();
    },
    close() {
      if (picker.value === context)
        picker.value = null;
    },
  };
  picker.value = context;
});

watch([cfg, status, entityId, () => renderer.value?.data], () => { picker.value = null; });

watch(() => props.id, id => { if (id) { formId.value = id; void load(); } });

onMounted(() => {
  if (props.useRouteId && route?.query.id)
    entityId.value = Number.isNaN(Number(route.query.id)) ? String(route.query.id) : Number(route.query.id);

  if (formId.value)
    void load();
});

function goBack(): void {
  if (closeForm) return closeForm();
  for (let host = parent; host; host = host.parent) {
    if (host.type.name === "AModal") {
      host.emit(host.props.open == null ? "update:visible" : "update:open", false);
      return;
    }
  }
  router?.back();
}

let loadVersion = 0;
async function load(readOnly = false): Promise<void> {
  const version = ++loadVersion;
  status.value = readOnly ? 0 : (entityId.value ? 2 : 1);

  if (renderer.value)
    renderer.value.data = {};

  try {
    const response = await requestResponse<{ config: typeof cfg.value }>(
      `${runtimeConfig.adminApiRoot}/common_api/ds_widget_config/${formId.value}`,
    );

    if (version !== loadVersion) return;
    if (!response.status) {
      Message.error("获取表单配置失败");
      return;
    }

    cfg.value = response.data.config;
    if (entityId.value) await loadInfo();
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "请求失败");
  }
}

function create(): Promise<void> {
  return save("POST");
}

function update(): Promise<void> {
  return save("PUT");
}

async function save(method: "POST" | "PUT"): Promise<void> {
  const api = writeApi(cfg.value, method);

  if (!api) {
    Message.warning(method === "POST" ? "请先在数据绑定中配置创建记录接口" : "请先在数据绑定中配置更新记录接口");
    return;
  }

  const form = renderer.value;

  if (!form || !await form.validate())
    return;

  try {
    const body: Record<string, unknown> = getSaveData();
    // 在发起请求前保留前端字段名，避免等待响应期间的编辑改变事件参数。
    const submitted: Record<string, unknown> = method === "POST" ? JSON.parse(JSON.stringify(form.data)) : {};
    if (method === "POST")
      delete body.id;

    const response = await requestResponse<{ newlyId?: number | string }>(getRealUrl(api), { method, body });

    if (!response.status) {
      Message.error(response.message || "失败，原因未知！");
      return;
    }

    if (method === "POST") {
      const newlyId = response.data?.newlyId;
      if (!(typeof newlyId === "number" && Number.isSafeInteger(newlyId)) &&
          !(typeof newlyId === "string" && newlyId.trim())) {
        status.value = 0;
        Message.warning("创建成功，但未收到有效的记录 ID，请从列表重新打开记录。");
        return;
      }

      entityId.value = newlyId;
      form.data.id = newlyId;
      status.value = 2;
      emit("created", newlyId, { ...submitted, id: newlyId });
      Message.success("创建成功");
    } else
      Message.success("保存成功");
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "请求失败");
  }
}

function getSaveData(): Record<string, unknown> {
  const data: Record<string, unknown> = { ...renderer.value?.data };

  for (const [key, value] of Object.entries(data)) {
    if (value instanceof Date)
      data[key] = formatDate.call(value);
  }

  delete data.creator;
  delete data.creatorId;
  delete data.createDate;
  delete data.updater;
  delete data.updaterId;
  delete data.updateDate;

  const fields = cfg.value.fields ?? [];
  for (const field of fields) {
    if (field.uiType != 26 || field.ext_attribs?.saveDisplayField)
      continue;
    const key: string = displayKey(field);
    // 独立配置的业务字段和记录主键仍须提交。
    if (key && key !== "id" && !fields.some(other => other.name === key))
      delete data[key];
  }

  const jsonFields: Set<string> = new Set(fields.filter(field => field.uiType == 24).map(field => field.name));
  return camelToSnake(data, jsonFields);
}

async function loadInfo(): Promise<void> {
  const version = ++loadVersion;
  const api: string | undefined = cfg.value.infoApi;

  if (!api) {
    Message.warning("请先在数据绑定中配置获取记录接口");

    return;
  }

  try {
    const response = await requestResponse<Record<string, unknown>>(`${getRealUrl(api)}/${encodeURIComponent(entityId.value)}`);

    if (version !== loadVersion) return;
    if (!response.status) Message.error(response.message || "加载记录失败");
    if (response.status && renderer.value) {
      renderer.value.data = response.data;

      if (status.value !== 0)
        status.value = 2;
    }
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "请求失败");
  }
}

defineExpose({ formId, entityId, cfg, status, load, loadInfo, create, update, goBack, _getSaveData: getSaveData });

/**
 * 将对象的键从驼峰风格转换为下划线风格
 *
 * @param obj - 输入的源对象
 * @returns 返回一个键为下划线风格的新对象
 */
function camelToSnake(obj: any, jsonFields?: Set<string>): any {
  // 1. 处理 null 或 undefined 的情况
  if (obj === null || obj === undefined)
    return obj;

  // 2. 如果是基本类型（number, string, boolean, symbol, bigint）或 Date, RegExp 等对象，直接返回
  if (typeof obj !== 'object')
    return obj;

  // 3. 处理数组
  if (Array.isArray(obj))
    // 对数组中的每个元素递归调用 camelToSnake
    return obj.map(item => camelToSnake(item));

  // 4. 处理普通对象
  const result: any = {}; // 使用 any 作为临时类型，因为我们还不知道 result 的确切形状
  for (const [key, value] of Object.entries(obj)) {
    // 5. 将当前键从驼峰转换为下划线
    const snakeKey: string = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`);

    // JSON 编辑器内的键名由用户定义，只转换外层表单字段名。
    result[snakeKey] = jsonFields?.has(key) ? value : camelToSnake(value);
  }

  return result;
}
</script>

<style lang="less" scoped>
.btns {
  text-align: center;
  padding: 20px 0;

  Button {
    width: 130px;
    letter-spacing: 3px;
    margin-right: 30px;
  }
}
</style>
