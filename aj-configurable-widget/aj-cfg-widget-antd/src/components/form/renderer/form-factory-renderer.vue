<script lang="ts">
import type { FormFactory_Config, FormFactory_ItemConfig } from "../../../types/form-widget";

import { defineComponent, h, ref, shallowRef, type PropType, type Ref, type ShallowRef, type VNode } from "vue";

import { Row, Col, Form } from "ant-design-vue";
import ItemRender from "./item-render.vue";

/*
  当需要动态维护 FormItem 时，也可以直接给 FormItem 设置属性 rules 来单独为该域做验证。
  动态设置 FormItem 的 prop 属性时，会依据上层的 Form 组件的 model 来获取，查看示例代码。
  FormItem 还可以独立设置 required、error 等属性，详见 API。
*/
export default defineComponent({
    props: {
        cfg: { type: Object as PropType<Partial<FormFactory_Config>>, required: true }, // 字段及表单布局配置
        status: { type: Number, default: 1 }, // 0=查看，1=新增，2=修改
    },
    setup(props, { expose }) {
        const data: Ref<Record<string, unknown>> = ref({}); // 表单控件和 Form 校验共用的数据
        const form: ShallowRef<{ validate(): Promise<unknown> } | null> = shallowRef(null); // Ant Design Vue Form 实例

        function validate(): Promise<boolean> {
            return form.value?.validate().then(() => true).catch(() => false) ?? Promise.resolve(true);
        }

        expose({ data, validate });

        return (): VNode | undefined => {
            const fields: FormFactory_ItemConfig[] | undefined = props.cfg.fields;
            if (!fields?.length)
                return;

            const children: VNode[][] = [];
            let stack2: VNode[] = [];
            let stack3: VNode[] = [];

            const hidden = (["hideOnView", "hideOnCreate", "hideOnEdit"] as const)[props.status];
            for (const item of fields) {
                if (!item.isShow || item[hidden] || (item.uiType == 27 && props.status === 0 && !item.ext_attribs?.showInView))
                    continue;

                const uiLayout: number = Number(item.uiLayout) || 1;
                const itemTag: VNode[] = [h(ItemRender, { key: item.name + ":" + item.uiType, item, data: data.value, status: props.status })];

                if (uiLayout === 1)
                    children.push([h(Col, { span: 24 }, { default: () => itemTag })]);
                else if (uiLayout === 2) {
                    stack2.push(h(Col, { span: 12 }, { default: () => itemTag }));

                    if (stack2.length === 2) {
                        children.push(stack2);
                        stack2 = [];
                    }
                } else if (uiLayout === 3) {
                    stack3.push(h(Col, { span: 8 }, { default: () => itemTag }));

                    if (stack3.length === 3) {
                        children.push(stack3);
                        stack3 = [];
                    }
                }
            }

            if (stack2.length)
                children.push(stack2);
            if (stack3.length)
                children.push(stack3);

            const rows: VNode[] = children.map(columns => h(Row, { gutter: 16 }, { default: () => columns }));

            return h(Form, {
                ref: form,
                model: data.value,
                labelCol: { style: { width: (Number(props.cfg.labelWidth) || 110) + "px" } },
                wrapperCol: { style: { flex: 1, minWidth: 0 } },
                colon: props.status === 0,
            }, { default: () => rows });
        };
    },
});
</script>

<style lang="less">
.html-content {
    img {
        max-width: 60%;
    }
}
</style>
