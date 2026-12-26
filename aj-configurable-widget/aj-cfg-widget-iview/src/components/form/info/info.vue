<template>
  <ConfigTable ref="configTable" class="form-factory" v-model:name="name" :edit-index="editIndex" :fields="cfg.fields"
    @update:fields="syncData" @preview="perview" @save="saveOrUpdate" @add-row="addRow" @save-row="saveAddRow"
    @cancel-row="cancelAddRow" @select-fields="fieldsToCfg">
    <template v-slot:topbar>
      <a @click="jsonBased.isShowJsonBased = true">从JSON新建</a> | 视图：<a @click="view = 'form'"
        :class="{ selected: view == 'form' }">表单</a> | <a @click="view = 'model'"
        :class="{ selected: view == 'model' }">模型</a> |
    </template>

    <template v-slot:table-header>
      <div class="input-width">说明</div>
      <div class="input-width" :class="{ hide: view != 'model' }">数据类型</div>
      <div class="number-width">数据长度</div>
      <div class="checkbox-width">必填</div>
      <div class="number-width" :class="{ hide: view != 'model' }">跨表字段？</div>
      <div class="number-width" :class="{ hide: view != 'model' }">是否主键</div>
      <div class="input-width" :class="{ hide: view != 'model' }">默认值</div>
      <div class="input-width" :class="{ hide: view != 'form' }">渲染器</div>
      <div class="input-width-small" :class="{ hide: view != 'form' }">布局</div>
      <div class="input-width-small" :class="{ hide: view != 'form' }">JSON 类型</div>
      <div class="input-width" :class="{ hide: view != 'form' }">正则验证</div>
      <div class="input-width" :class="{ hide: view != 'form' }">验证提示</div>
    </template>

    <template v-slot:table-fields="scope">
      <div class="input-width">
        <Input type="text" size="small" v-model="asFormField(scope.item).name" placeholder="名称为必填项" />
      </div>
      <div class="input-width"><Input type="text" size="small" v-model="asFormField(scope.item).label" /></div>
      <div class="input-width"><Input type="text" size="small" v-model="asFormField(scope.item).comment" /></div>

      <div v-if="view === 'model'" class="input-width" style="text-align: left;">
        <Select size="small" title="表单控件类型" :model-value="asFormField(scope.item).uiType"
          @update:model-value="updateUiType(scope.item, $event)" transfer>
          <OptionGroup label="字符类型">
            <Option :value="1">VARCHAR</Option>
            <Option :value="18">TEXT</Option>
            <Option :value="11">LONG TEXT</Option>
          </OptionGroup>
          <OptionGroup label="整形数">
            <Option :value="16">TINYINT</Option>
            <Option :value="12">INT</Option>
            <Option :value="15">BIGINT</Option>
          </OptionGroup>
          <OptionGroup label="浮点数">
            <Option :value="16">FLOAT</Option>
            <Option :value="12">DOUBLE</Option>
            <Option :value="15">DECIMAL</Option>
          </OptionGroup>
          <OptionGroup label="其他">
            <Option :value="16">BOOLEAN</Option>
            <Option :value="16">JSON</Option>
          </OptionGroup>
        </Select>
      </div>

      <div class="number-width">
        <Input size="small" type="number" v-model="asFormField(scope.item).length" placeholder="最大长度" />
      </div>

      <div class="checkbox-width">
        <Checkbox size="small" v-model="asFormField(scope.item).isNull" />
      </div>
      <div class="number-width" :class="{ hide: view != 'model' }">
        <Checkbox size="small" v-model="asFormField(scope.item).isCrossTable" />
      </div>
      <div class="number-width" :class="{ hide: view != 'model' }">
        <Checkbox size="small" v-model="asFormField(scope.item).isKey" />
      </div>

      <div class="input-width" :class="{ hide: view != 'model' }">
        <Input size="small" type="text" v-model="asFormField(scope.item).defaultValue" placeholder="选填" />
      </div>

      <div v-if="view === 'form'" class="input-width" style="text-align: left;">
        <Select size="small" title="表单控件类型" :model-value="asFormField(scope.item).uiType"
          @update:model-value="updateUiType(scope.item, $event)" transfer>
          <OptionGroup label="常用表单组件">
            <Option :value="1">文本输入框 Input</Option>
            <Option :value="18">密码输入框 Password</Option>
            <Option :value="11">数字输入框 Number</Option>
            <Option :value="23">价格输入框 RMB</Option>
            <Option :value="6">多行文本框 Textarea</Option>
            <Option :value="24">JSON 编辑器</Option>
            <Option :value="2">下拉列表 Select</Option>
            <Option :value="25">下拉树选择 TreeSelect</Option>
            <Option :value="26">自定义选择器 CustomPicker</Option>
            <Option :value="27">自定义按钮 CustomButton</Option>
            <Option :value="3">单选框 Radio</Option>
            <Option :value="4">多选框 Checkbox</Option>
            <Option :value="7">开关 Switch</Option>
            <Option :value="10"> 滑块 Slider</Option>
            <Option :value="5">日期选择器 DatePicker</Option>
            <Option :value="18">时间上传器 TimePicker</Option>
            <Option :value="8">富文本编辑器 HTML Editor</Option>
            <Option :value="17">图片上传器 Img Uploader</Option>
            <Option :value="9">文件上传器 File Uploader</Option>
            <Option :value="20">只读的短日期</Option>
            <Option :value="21">只读的长日期</Option>
          </OptionGroup>
          <OptionGroup label="业务组件">
            <Option :value="16">手机输入框</Option>
            <Option :value="12">电邮输入框</Option>
            <Option :value="15">性别选择</Option>
            <Option :value="13">身份证输入框</Option>
            <Option :value="14">省市区联动</Option>
            <Option :value="19">实体状态</Option>
            <Option :value="22">数据字典</Option>
          </OptionGroup>
        </Select>
      </div>

      <div class="input-width-small" :class="{ hide: view != 'form' }">
        <Select size="small" v-model="asFormField(scope.item).uiLayout" transfer>
          <Option :value="1">单列</Option>
          <Option :value="2">双列</Option>
          <Option :value="3">三列</Option>
        </Select>
      </div>

      <div class="input-width-small" :class="{ hide: view != 'form' }">
        <Select size="small" v-model="asFormField(scope.item).jsonType" transfer>
          <Option value="string">文本</Option>
          <Option value="long_string">长文本</Option>
          <Option value="number">数字</Option>
          <Option value="boolean">布尔值</Option>
        </Select>
      </div>

      <div class="input-width" :class="{ hide: view != 'form' }">
        <Input size="small" type="text" v-model="asFormField(scope.item).regexp" placeholder="校验的正则表达式" />
      </div>

      <div class="input-width" :class="{ hide: view != 'form' }">
        <Input size="small" type="text" v-model="asFormField(scope.item).validMsg" placeholder="验证错误时的信息" />
      </div>
    </template>

    <template v-slot:live-perview>
      <FormLoader :key="configVersion" ref="LivePerview" :is-show-btns="false" />
    </template>

    <template v-slot:config-panel>
      <ConfigPanel :id="id ?? undefined" :cfg="cfg" :api-root="configPanelApi" />
    </template>

    <template v-slot:more-attrib="scope">
      <MoreAttrib v-if="scope.row" :row="scope.row" :ext-attribs="asFormField(scope.row).ext_attribs" />
    </template>

    <Modal v-model="jsonBased.isShowJsonBased" title="根据 JSON 定义创建表单" width="650" @on-ok="parseJsonBased">
      <Input type="textarea" v-model="jsonBased.jsonStr" :rows="15" style="width:86%;" />
      <p>JSON 为多层结构，须指定某个对象，这里指定一个字段</p>
      <!-- <Input type="text" v-model="cfg.jsonBased.key" style="width:86%;" size="small" placeholder="JSON 里面的某个 key，如 foo.bar.xyz" /> -->
    </Modal>

    <Modal v-model="isShowPerview" title="预览" width="800" ok-text="关闭" cancel-text="">
      <FormLoader ref="preview" is-show-info-btn />
    </Modal>
  </ConfigTable>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, useTemplateRef, watch, watchPostEffect, type ComputedRef, type Ref } from "vue";
import { useRoute } from "vue-router";
import { Message } from "view-ui-plus";
import { requestResponse } from "../../../api/http";
import { runtimeConfig } from "../../../config/runtime";
import { fieldFromColumn, findNode, newFormConfig, newFormField } from "./info";
import ConfigTable, { type ConfigField } from "../../common/config-table.vue";
import FormLoader from "../form-loader.vue";
import MoreAttrib from "./form-more-attrib.vue";
import ConfigPanel from "./form-config.vue";

const props = defineProps({
  apiRoot: String, // 保留调用方传入的接口前缀
  api: String, // 保留调用方传入的接口地址
  initId: Number, // 编辑时使用的配置 ID
  initialConfigId: Number, // 新建时用于填充初始配置的记录 ID
});

const route: ReturnType<typeof useRoute> = useRoute();
const configApi: ComputedRef<string> = computed(() => `${runtimeConfig.adminApiRoot}/common_api/ds_widget_config`);
const configPanelApi: ComputedRef<string> = computed(() => `${runtimeConfig.adminApiRoot}/common_api/widget_config`);
const configTable = useTemplateRef<InstanceType<typeof ConfigTable>>("configTable"); // 新增字段后滚动到表格底部
const livePreview = useTemplateRef<InstanceType<typeof FormLoader>>("LivePerview"); // 实时预览组件
const preview = useTemplateRef<InstanceType<typeof FormLoader>>("preview"); // 弹窗预览组件
const id: Ref<number | null> = ref(null); // 当前配置记录的 ID
const configVersion: Ref<number> = ref(0); // 区分不同配置的加载请求和实时预览
const name: Ref<string> = ref(""); // 当前表单说明
const cfg: Ref<FormFactory_Config> = ref(newFormConfig()); // 正在编辑的表单配置
const editIndex: Ref<number> = ref(-1); // 正在新增的字段下标
const view: Ref<"form" | "model"> = ref("form"); // 当前字段编辑视图
const isShowPerview: Ref<boolean> = ref(false); // 是否显示预览弹窗
const jsonBased = reactive({
  isShowJsonBased: false, // 是否显示从 JSON 新建弹窗
  jsonStr: '{\n  "clientShortName": "TEST",\n  "FOO": {\n    "NUMBER": 1221,\n    "STR": "BAR22",\n    "BOOLEAN": true,\n    "NULL": null,\n    "ARRAY": [1, "STR", null],\n    "OBJ": { "ZXY": "DD" }\n  }\n}',
});

onMounted(() => switchConfig(route.query.id ?? props.initId, true));
onBeforeUnmount(() => configVersion.value++);
watch(() => route.query.id, value => switchConfig(value));

watchPostEffect(() => {
  if (livePreview.value)
    livePreview.value.cfg = cfg.value;

  if (preview.value)
    preview.value.cfg = cfg.value;
});

function switchConfig(value: unknown, loadTemplate = false): void {
  const nextId: number = typeof value === "string" || typeof value === "number" ? Number(value) : 0;
  configVersion.value++;
  id.value = Number.isSafeInteger(nextId) && nextId !== 0 ? nextId : null;
  name.value = "";
  cfg.value = newFormConfig();
  editIndex.value = -1;
  view.value = "form";
  isShowPerview.value = false;

  const configId: number | undefined = id.value ?? (loadTemplate ? props.initialConfigId : undefined);

  if (configId)
    void loadConfig(configId);
}

async function loadConfig(configId: number): Promise<void> {
  const version: number = configVersion.value;

  try {
    const response = await requestResponse<{ name: string; config: FormFactory_Config } | null>(`${configApi.value}/${configId}`);

    if (version !== configVersion.value)
      return;

    if (!response.data) {
      Message.warning(response.message || "获取配置失败");
      return;
    }

    name.value = response.data.name;
    cfg.value = response.data.config;
    cfg.value.fields.forEach(field => { field.ext_attribs ??= {}; });
  } catch (error: unknown) {
    if (version === configVersion.value)
      Message.error(error instanceof Error ? error.message : "请求失败");
  }
}

async function saveOrUpdate(): Promise<void> {
  if (!name.value) {
    Message.error("保存失败。请输入名称");

    return;
  }

  const version: number = configVersion.value;
  const isEditing: boolean = Boolean(id.value);
  const body: ConfigurableWidgetPO = {
    name: name.value,
    config: JSON.stringify(cfg.value, null, 1),
    type: "FORM",
  };

  if (id.value)
    body.id = id.value;

  try {
    const response = await requestResponse<{ newlyId: number }>(configApi.value, {
      method: isEditing ? "PUT" : "POST",
      body,
    });

    if (!response.status) {
      Message.warning(response.message || "保存失败");
      return;
    }

    if (!isEditing && version === configVersion.value)
      id.value = response.data.newlyId;

    Message.success(isEditing ? "修改成功" : "创建成功");
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "请求失败");
  }
}

async function addRow(): Promise<void> {
  cfg.value.fields.push(newFormField());
  editIndex.value = cfg.value.fields.length - 1;
  await nextTick();
  const container = configTable.value?.$el.querySelector(".content-panel");

  if (container)
    container.scrollTop = container.scrollHeight;
}

function saveAddRow(): void {
  const field: FormFactory_ItemConfig | undefined = cfg.value.fields[editIndex.value];

  if (!field?.name || !field.label) {
    Message.error("请填写完整内容");
    return;
  }

  editIndex.value = -1;
}

function cancelAddRow(): void {
  if (editIndex.value === -1)
    return;

  cfg.value.fields.splice(editIndex.value, 1);
  editIndex.value = -1;
}

type EditorField = FormFactory_ItemConfig & { isCrossTable?: boolean };

function asFormField(field: ConfigField): EditorField {
  return field as EditorField;
}

function updateUiType(field: ConfigField, value: unknown): void {
  if (typeof value === "number")
    asFormField(field).uiType = value;
}

function syncData(fields: ConfigField[]): void {
  if (editIndex.value !== -1)
    editIndex.value = fields.indexOf(cfg.value.fields[editIndex.value]);

  cfg.value.fields = fields as FormFactory_ItemConfig[];
}

function fieldsToCfg(selected: SelectedTable | null): void {
  if (!selected?.fields?.length) {
    Message.warning("未选择任何字段");

    return;
  }

  cfg.value.fields = selected.fields.map(fieldFromColumn);
  editIndex.value = -1;

  if (selected.comment)
    name.value = selected.comment;
}

function parseJsonBased(): void {
  try {
    const json: unknown = JSON.parse(jsonBased.jsonStr);
    const options: JsonBased = cfg.value.jsonBased ?? { isJsonBased: false, key: "FOO" };
    const target: unknown = findNode(json, options.key.split("."));

    if (target === null || typeof target !== "object") {
      Message.warning("没有找到用于创建表单的 JSON 对象");
      return;
    }

    for (const [key, value] of Object.entries(target)) {
      const field: FormFactory_ItemConfig = newFormField();
      field.name = key;

      if (typeof value === "number") {
        field.jsonType = "number";
        field.uiType = 11;
      } else if (typeof value === "boolean") {
        field.jsonType = "boolean";
        field.uiType = 3;
      }

      cfg.value.fields.push(field);
    }

    cfg.value.jsonBased = { ...options, isJsonBased: true };
    view.value = "form";
  } catch (error: unknown) {
    Message.error(error instanceof Error ? error.message : "解析 JSON 失败");
  }
}

function perview(): void {
  isShowPerview.value = true;
}
</script>

<style lang="less" scoped>
fieldset.hr {
  border: none;
  width: 90%;
  margin: 0 auto;
  border-top: 1px solid lightgray;

  legend {
    text-align: center;
    padding: 10px;
  }
}

fieldset.panel {
  margin-top: 20px;
  border: 1px solid lightgray;

  padding: 10px 20px;

  legend {
    text-align: center;
    letter-spacing: 5px;
  }
}

.form-factory {
  margin: 10px auto;
  width: 98%;

  .center input {
    text-align: center;
  }

  fieldset.panel {
    margin: 20px 0;
    border: 1px solid lightgray;
    border-radius: 5px;
    padding: 10px 20px;

    legend {
      margin-left: 8px;
      letter-spacing: 5px;
    }
  }

  .hide {
    display: none;
  }
}

.uiType {
  width: 180px;
}

.uiLayout {
  width: 100px;
}

a.selected {
  font-weight: bold;
}

p {
  margin: 15px 0;
}
</style>
