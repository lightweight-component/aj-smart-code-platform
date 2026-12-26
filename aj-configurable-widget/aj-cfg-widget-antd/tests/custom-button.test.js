// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import { createMemoryHistory, createRouter } from "vue-router";

import FormLoader from "../src/components/form/form-loader.vue";
import ListLoader from "../src/components/list/list-loader.vue";
import MoreAttrib from "../src/components/form/info/form-more-attrib.vue";

let wrapper;
afterEach(() => {
  wrapper?.unmount();
  vi.unstubAllGlobals();
});

async function setup(component, props) {
  const button = { uiType: 27, uiLayout: 1, isShow: true, isNull: true, length: 1 };
  const fields = [
    { ...button, name: "generate", label: "编号", ext_attribs: {
      buttonKey: "generateCode", buttonText: "生成编号", buttonType: "primary", buttonSize: "small",
      buttonIcon: "md-refresh", hideLabel: true,
    }},
    { ...button, name: "history", label: "历史", ext_attribs: { showInView: true } },
    { ...button, name: "locked", label: "禁用", ext_attribs: { disabled: true } },
    { name: "productCode", label: "商品编号", uiType: 1, uiLayout: 1, isShow: true, isNull: true },
  ];
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/", component: {} }] });
  vi.stubGlobal("fetch", vi.fn(async url => Response.json({
    status: true,
    data: url.endsWith("/record/8") ? { id: 8, history: "业务值" } : { config: { fields, infoApi: "/record" } },
  })));
  const onButtonClick = vi.fn();
  wrapper = mount(component, {props: {...props, onButtonClick}, global: { plugins: [router] }});
  await flushPromises();
  return onButtonClick;
}

test("按钮回填、校验、独立加载和禁用", async () => {
  const handler = await setup(FormLoader, { id: 101 });
  const [first, second, locked] = wrapper.findAll(".ant-form button");
  expect(first.text()).toBe("生成编号");
  expect(first.attributes("type")).toBe("button");
  expect(first.classes()).toContain("ant-btn-sm");
  expect(first.find(".anticon svg").exists()).toBe(true);
  expect(first.element.closest(".ant-form-item").querySelector("label")).toBeNull();
  await first.trigger("click"); await flushPromises();
  const ctx = handler.mock.calls[0][0];
  expect(ctx).toMatchObject({buttonKey:"generateCode", field:{name:"generate"}, status:1, entityId:0, formId:101});
  expect(await ctx.validate()).toBe(false);
  ctx.data.productCode = "P001";
  ctx.setLoading(true);
  await nextTick();
  expect(first.classes()).toContain("ant-btn-loading");
  expect(wrapper.get("input").element.value).toBe("P001");
  expect(await ctx.validate()).toBe(true);
  expect(wrapper.vm._getSaveData()).toEqual({product_code:"P001"});
  await first.trigger("click"); await flushPromises();
  await locked.trigger("click"); await flushPromises();
  expect(handler).toHaveBeenCalledTimes(1);
  await second.trigger("click"); await flushPromises();
  expect(handler.mock.calls[1][0].buttonKey).toBe("history");
  ctx.setLoading(false);
  await nextTick();
  expect(first.classes()).not.toContain("ant-btn-loading");
});

test("查看模式与同名业务数据", async () => {
  const handler = await setup(FormLoader, { id: 101 });
  wrapper.vm.entityId = 8;
  await wrapper.vm.load(true);
  await nextTick();
  expect(wrapper.findAll(".ant-form button")).toHaveLength(1);
  await wrapper.get(".ant-form button").trigger("click"); await flushPromises();
  expect(handler.mock.calls[0][0]).toMatchObject({ buttonKey:"history", entityId:8, status:0 });
  expect(wrapper.vm._getSaveData().history).toBe("业务值");
});

test.each([true,false])("列表转发一次 modalInfo=%s",async modalInfo=>{
  const handler = await setup(ListLoader,{modalInfo});
  wrapper.vm.bindingFormId = 101;
  wrapper.vm.onEdit(8);
  await flushPromises();
  await wrapper.findComponent(FormLoader).get(".ant-form button").trigger("click"); await flushPromises();
  expect(handler).toHaveBeenCalledTimes(1);
  expect(handler.mock.calls[0][0]).toMatchObject({ buttonKey:"generateCode", entityId:8, status:2, formId:101 });
});

test("更多面板写入按钮配置",async()=>{
  const ext = {};
  wrapper = mount(MoreAttrib,{props:{row:{uiType:27,name:"run",label:"运行"},extAttribs:ext},global:{plugins:[]}});
  await wrapper.get('input[placeholder="运行"]').setValue("执行");
  await wrapper.get('input[placeholder="run"]').setValue("execute");
  await wrapper.get('input[placeholder="例如 ReloadOutlined"]').setValue("md-add");
  expect(ext).toMatchObject({buttonText:"执行",buttonKey:"execute",buttonIcon:"md-add"});
});
