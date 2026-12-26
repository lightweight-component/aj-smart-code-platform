// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { h, nextTick } from "vue";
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
  const fields = ["user", "reviewer"].map(name => ({
    name: name + "Id", label: name, uiType: 26, uiLayout: 1, isShow: true, isNull: true,
    ext_attribs: { pickerKey: "user", displayField: name + "Name", saveDisplayField: name === "reviewer" },
  }));
  const config = { fields, infoApi: "/record" };
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/", component: {} }] });
  vi.stubGlobal("fetch", vi.fn(async url => Response.json({
    status: true,
    data: url.endsWith("/record/8") ? {userId: 8, userName: "Alice", reviewerId: 9} : {config},
  })));
  let current;
  wrapper = mount(component, {
    props, global: { plugins: [router] },
    slots: { customPicker(ctx) {
      current = ctx;
      return h("button", { class: "pick", onClick: () => ctx.select({ value: 0, label: "Bob" }) }, "Bob");
    } },
  });
  await flushPromises();
  return () => current;
}

test("更多面板将选择器配置写入字段扩展属性", async () => {
  const ext = {};
  wrapper = mount(MoreAttrib, {
    props: {row: {name: "userId", label: "业务员", uiType: 26}, extAttribs: ext},
    global: {plugins: []},
  });
  await wrapper.get('input[placeholder="默认使用字段名 userId"]').setValue("user");
  await wrapper.get('input[placeholder^="如 userName"]').setValue("userName");
  expect(ext).toMatchObject({pickerKey: "user", displayField: "userName"});
  const toggles = wrapper.findAll(".ant-switch");
  expect(toggles.at(-2).classes()).toContain("ant-switch-checked");
  await toggles.at(-2).trigger("click"); await flushPromises();
  await toggles.at(-1).trigger("click"); await flushPromises();
  expect(ext).toMatchObject({clearable: false, saveDisplayField: true});
});

test("选择、取消、清空和提交字段", async () => {
  const context = await setup(FormLoader, {id: 101, useRouteId: false});
  const buttons = wrapper.findAll("button[aria-label]");
  await buttons[0].trigger("click"); await flushPromises();
  expect(context().pickerKey).toBe("user");
  expect(context().field.name).toBe("userId");
  document.querySelector(".pick").click();
  await nextTick();
  expect(wrapper.get("input").element.value).toBe("Bob");
  const stale = context();
  await buttons[1].trigger("click"); await flushPromises();
  expect(context().data.userId).toBe(0);
  stale.select({value: 99, label: "stale"});
  context().select({value: "X", label: "Alice"});
  await nextTick();
  expect(wrapper.vm._getSaveData()).toEqual({user_id: 0, reviewer_id: "X", reviewer_name: "Alice"});
  await buttons[0].trigger("click"); await flushPromises();
  expect(context().label).toBe("Bob");
  context().close();
  await nextTick();
  await wrapper.get("[title='清空']").trigger("click"); await flushPromises();
  expect(wrapper.vm._getSaveData().user_id).toBeNull();
  expect(wrapper.get("input").element.value).toBe("");
  await wrapper.vm.create();
  expect(fetch).toHaveBeenCalledTimes(1);
});

test("只读显示名称，缺少名称时显示 ID", async () => {
  await setup(FormLoader, {id: 101});
  wrapper.vm.entityId = 8;
  await wrapper.vm.load(true);
  await nextTick();
  expect(wrapper.text()).toContain("Alice");
  expect(wrapper.text()).toContain("9");
  expect(wrapper.find("button[aria-label]").exists()).toBe(false);
});

test.each([true, false])("列表转发选择器，modalInfo=%s", async modalInfo => {
  const context = await setup(ListLoader, {modalInfo});
  wrapper.vm.bindingFormId = 101;
  wrapper.vm.onCreate();
  await flushPromises();
  const form = wrapper.findComponent(FormLoader);
  await form.get("button[aria-label]").trigger("click"); await flushPromises();
  expect(context().pickerKey).toBe("user");
  context().select({value: 7, label: "Joe"});
  await nextTick();
  expect(form.vm._getSaveData().user_id).toBe(7);
});
