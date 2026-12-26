<template>

  <ATabs style="min-height:600px">
    <ATabPane key="表单配置" tab="表单配置">
      <AForm :label-col="{ style: { width: '120px' } }">
        <AFormItem label="记录 id">{{ id }}</AFormItem>
        <AFormItem label="Label 宽度"><AInput type="number" v-model:value.number="cfg.labelWidth" style="width:150px" />
        </AFormItem>
      </AForm>
    </ATabPane>

    <ATabPane key="数据绑定" tab="数据绑定">
      <AForm :label-col="{ style: { width: '120px' } }" style="width:500px;margin:50px auto">
        <AFormItem label="获取记录接口">
          <AInput v-model:value="cfg.infoApi" />
          <div style="padding-top:10px;height: 20px; line-height: 20px;">
            <ATooltip title="适合RESTful接口，POST创建PUT更新" placement="right">
              <span>ⓘ</span>
            </ATooltip>
            <a href="javascript:void(9);" @click="copy">一键复制到下面</a>
          </div>
        </AFormItem>
        <AFormItem label="创建记录接口">
          <AInput v-model:value="createUrl" />
        </AFormItem>
        <AFormItem label="更新记录接口">
          <AInput v-model:value="editUrl" />
        </AFormItem>

      </AForm>
    </ATabPane>

    <ATabPane key="状态控制" tab="状态控制">
      <p align="center">控制字段在不同状态下是否显示，打勾表示隐藏。</p>
      <br />
      <table align="center" width="90%" class="aj-table">
        <thead>
          <tr>
            <th></th>
            <th>当查看时</th>
            <th>当新增时</th>
            <th>当修改时</th>
          </tr>
        </thead>
        <tbody v-if="cfg.fields && cfg.fields.length">
          <tr v-for="(item, key) in cfg.fields" :key="key">
            <td align="center" style="width:130px">
              {{ item.name }} {{ item.label }}
            </td>
            <td>
              <div class="checkbox_holder">
                <ACheckbox v-model:checked="item.hideOnView" size="small" />
              </div>
            </td>
            <td>
              <div class="checkbox_holder">
                <ACheckbox v-model:checked="item.hideOnCreate" size="small" />
              </div>
            </td>
            <td>
              <div class="checkbox_holder">
                <ACheckbox v-model:checked="item.hideOnEdit" size="small" />
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </ATabPane>
  </ATabs>

</template>

<script setup lang="ts">
import { computed } from "vue";
import { apiUrl } from "../api-url";
import { Tabs as ATabs, TabPane as ATabPane, Form as AForm, FormItem as AFormItem, Input as AInput, Tooltip as ATooltip, Checkbox as ACheckbox, notification as Notice } from "ant-design-vue";

const props = defineProps({
  id: Number, // 当前配置记录的 ID
  cfg: { type: Object, required: true }, // 正在编辑的表单配置
  apiRoot: { type: String, required: true }, // API 接口前缀
});

function bindingUrl(key: "createApi" | "editApi") {
  return computed({
    get: () => apiUrl(props.cfg[key]) || (key === "editApi" ? apiUrl(props.cfg.updateApi) : ""),
    set(url: string) {
      const updateKey = key === "editApi" && props.cfg.editApi == null && props.cfg.updateApi != null ? "updateApi" : key;
      const binding = props.cfg[updateKey];
      if (binding && typeof binding === "object") binding.url = url;
      else props.cfg[updateKey] = url;
    },
  });
}
const createUrl = bindingUrl("createApi");
const editUrl = bindingUrl("editApi");

function copy(): void {
  createUrl.value = props.cfg.infoApi ?? "";
  editUrl.value = props.cfg.infoApi ?? "";
  Notice.success({ message: "复制成功" });
}
</script>

<style lang="less" scoped>
// 快速制作1px 表格边框，为需要设置的 table 元素加上 border 的class即可
.aj-table {
  border: 1px lightgray solid;
  border-collapse: collapse;
  border-spacing: 0;

  th {
    background-color: #efefef;
    letter-spacing: 3px;
  }

  td,
  th {
    border: 1px lightgray solid;
    line-height: 160%;
    height: 120%;
    padding: 6px;
  }

  tr {
    // .transition (background-color 400ms ease-out);

    &:nth-child(odd) {
      background: #f5f5f5;
      box-shadow: 0 1px 0 rgba(255, 255, 255, 0.8) inset;
    }

    &:hover {
      background-color: #fbf8e9;
    }
  }
}

.checkbox_holder {
  width: 12px;
  margin: 0 auto;
}
</style>
