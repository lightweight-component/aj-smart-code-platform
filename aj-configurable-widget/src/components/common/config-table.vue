<template>
  <div class="config-table">
    <div :class="{ main: true, small: isShowLivePerview && !belowPerview, 'below-perview': belowPerview }">
      <span style="float:right">
        <!--  <Button :disabled="isDisabled" class="rightMargin" icon="ios-exit-outline" @click="$parent.exportCmp">静态化组件</Button> -->
        <span>实时预览 </span>
        <i-Switch v-model="isShowLivePerview" class="rightMargin" />
        <Button :disabled="isDisabled" class="rightMargin" icon="ios-eye" @click="$parent.perview">预览</Button>
        <Button :disabled="isDisabled" icon="ios-create-outline" type="primary"
          @click="$parent.saveOrUpdate">保存</Button>
      </span>

      <Button class="rightMargin" icon="md-list" @click="openFieldsSelect" title="根据数据库各个字段导入列表的元数据">选择数据库</Button>
      <!--    <span style="color:gray;font-size:8pt;">或</span>&nbsp;
      <Button class="rightMargin" icon="md-git-network" @click="$parent.isShowApiSelect = true" title="根据 API 接口返回的 JSON 导入列表的元数据并数据绑定">选择接口</Button> -->

      <Button class="rightMargin" :disabled="$parent.editIndex != -1" icon="md-add"
        @click="$parent.addRow">新增字段</Button>
      <Button class="rightMargin" @click="isShowMoreConfig = true">选项配置</Button>
      说明：<Input type="text" placeholder="请输入说明，必填" style="width:260px" class="rightMargin" v-model="$parent.name" />
      <slot name="topbar" />
      <a @click="$router.back();">返回</a>

      <ul class="table">
        <header>
          <li>
            <div class="action" style="float:righty">操作</div>
            <div class="isShow checkbox-width">显示</div>
            <div class="input-width">字段名</div>
            <div class="input-width">名称</div>
            <slot name="table-header" />
          </li>
        </header>
        <VueDraggable class="content-panel" tag="section" handle=".handleSort" v-model="fields" chosen-class="chosen"
          :force-fallback="true" group="people" :animation="1000">
          <li v-for="(element, index) in fields" :key="fieldKey(element)">
            <div class="action">
              <div v-if="$parent.editIndex === index">
                <a @click="$parent.saveAddRow">添加</a>
                <Divider type="vertical" />
                <a @click="cancelAddRow" style="color:green;">取消</a>
              </div>
              <div v-else>
                <!--  <a @click="$parent.moreAttrib(item, index)" title="进入详细的属性（attribute）配置">更多</a> -->
                <a @click="isShowMoreAttrib = true; currentRow = element;" title="进入详细的属性（attribute）配置">更多</a>
                <Divider type="vertical" />
                <a @click="moreAttrib(row, index)" class="handleSort" style="cursor: move;color:green"
                  title="点击鼠标不放拖动以排序">排序</a>
                <Divider type="vertical" />
                <Poptip confirm transfer title="是否要删除此行？" @on-ok="fields.splice(index, 1);">
                  <a style="color:red;">删除</a>
                </Poptip>
              </div>
            </div>
            <div class="isShow checkbox-width">
              <Checkbox size="small" v-model="element.isShow" />
            </div>
            <slot name="table-fields" :item="element" />
          </li>
        </VueDraggable>
      </ul>
    </div>

    <div :class="{ 'live-perview': true, hide: !isShowLivePerview, 'below-perview': belowPerview }">
      <slot name="live-perview" />
    </div>

    <slot />

    <Modal v-model="isShowFieldsSelect" title="选择数据库字段" width="1000"
      @on-ok="$parent.fieldsToCfg($refs.DataModelSelector.getSelected())">
      <DataModelSelector v-if="hasOpenedFieldsSelect" ref="DataModelSelector" :api-root="apiRoot" />
    </Modal>

    <Modal v-model="isShowApiSelect" title="选择 API 接口" width="500">
      <!-- <ApiSelector ref="ApiSelector" :api-root="$parent.apiRoot" /> -->
    </Modal>

    <Modal v-model="isShowMoreConfig" title="选项配置" cancel-text="" width="600">
      <slot name="config-panel" />
    </Modal>

    <Modal v-model="isShowMoreAttrib" title="更多属性" cancel-text="" width="550">
      <slot name="more-attrib" :row="currentRow" />
    </Modal>
  </div>
</template>

<script lang="ts">
import { VueDraggable } from "vue-draggable-plus";
import { runtimeConfig } from "../../config/runtime";
import DataModelSelector from "./data-model-selector.vue";

const fieldKeys: WeakKey = new WeakMap();
let nextFieldKey: number = 0;

export default {
  components: { VueDraggable, DataModelSelector },
  props: {
    columns: Array,
    belowPerview: Boolean,
  },
  data() {
    return {
      apiRoot: runtimeConfig.adminApiRoot,
      isShowLivePerview: false,
      isShowMoreConfig: false,
      isShowMoreAttrib: false, // 是否显示更多的配置（某个属性的）
      isShowFieldsSelect: false,
      hasOpenedFieldsSelect: false,
      isShowApiSelect: false,
      currentRow: {},
      fields: [],
    };
  },
  computed: {
    isDisabled() {
      return this.$parent.cfg.fields && !this.$parent.cfg.fields.length;
    },
  },
  methods: {
    openFieldsSelect() {
      this.hasOpenedFieldsSelect = true;
      this.isShowFieldsSelect = true;
    },
    fieldKey(field) {
      if (!fieldKeys.has(field))
        fieldKeys.set(field, nextFieldKey++);

      return fieldKeys.get(field);
    },
    /**
     * 取消新增
     */
    cancelAddRow() {
      this.$parent.editIndex = -1;
      this.$parent.cfg.fields.pop();
    },
  },
  watch: {
    fields: {
      handler(newValue) {
        this.$parent.syncData && this.$parent.syncData(newValue);
      },
      deep: true,
    },
  },
};
</script>

<style lang="less">
.rightMargin {
  margin-right: 10px;
}

ul.table {
  width: 100%;
  margin: 30px 0 0 0;
  overflow-x: auto;

  li {
    list-style: none;
    white-space: nowrap;
    border-bottom: 1px solid #e8eaec;
    transition: background-color 0.2s ease-in-out;

    .checkbox-width {
      width: 50px;
      text-align: center;
    }

    .field,
    .uiLabel {
      width: 150px;
    }

    .input-width {
      width: 150px;
    }

    .input-width-small {
      width: 110px;
    }

    .number-width {
      width: 100px;
    }

    .action {
      width: 160px;
      float: right;
      height: 20px;
    }

    &:hover {
      background-color: #ebf7ff;
    }
  }

  header {
    background-color: #f8f8f9;
    color: #3b4251;
    /* width: max-content; */
    white-space: nowrap;
    // border-bottom: 1px solid #e8eaec;
    font-weight: bold;
  }

  section {
    max-height: 500px;
    overflow-y: auto;
    overflow-x: hidden;
    /* width: max-content; */



  }

  &>header>li>div,
  &>section>li>div {
    text-align: center;
    padding: 10px 5px;
    display: inline-block;
  }
}

.list-factory ul.table header,
.list-factory ul.table section {
  width: 100%;
}

.config-table {
  overflow: hidden;
  padding: 10px;

  .main {
    float: left;
    width: 100%;

    &.small {
      width: 60%;
    }
  }

  .live-perview {
    &.hide {
      display: none;
    }

    float: right;
    width: 39%;
    overflow: auto;
    min-height: 500px;
    max-height: 600px;
  }

  .below-perview {
    float: initial;
    width: 100%;
  }
}
</style>