import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { FormLoader, FormInfo, ListInfo, ListMgr, FormMgr, JsonEditor } from "../src";
import { TreeSelect, Upload } from "ant-design-vue";
import { Codemirror } from "vue-codemirror";

enableAutoUnmount(afterEach);
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const response = (data: unknown) => Response.json({ status: true, data });
const field = (name: string, uiType: number, extra = {}) => ({
  name, label: name, uiType, isShow: true, uiLayout: 1, ext_attribs: {}, ...extra,
});
const config = { infoApi: "/product", fields: [
  field("productName", 1, { isNull: true, length: 3 }),
  field("unitPrice", 23, { ext_attribs: { inputInCents: true } }),
  field("active", 7),
] };
const list = { page: 2, dataBinding: { url: "" }, fields: ["name","price"].map(key => ({key, title: key, isShow: true})) };
async function routerAt(path = "/?id=8") {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: "/", component: {} }] });
  await router.push(path);
  return router;
}

it("ignores route ID on standalone creation, validates lengths and preserves the submitted snapshot", async () => {
  let finish!: (value: Response) => void;
  const request = vi.fn().mockResolvedValueOnce(response({ config }))
    .mockImplementationOnce(() => new Promise<Response>(resolve => { finish = resolve; }))
    .mockResolvedValueOnce(response({}));
  vi.stubGlobal("fetch", request);
  const wrapper = mount(FormLoader, { props: { id: 101, useRouteId: false }, global: { plugins: [await routerAt()] } });
  await flushPromises();
  expect(wrapper.vm.status).toBe(1);
  const [name, price] = wrapper.findAll("input");
  await name.setValue("长度超过三");
  await wrapper.vm.create();
  expect(request).toHaveBeenCalledTimes(1);
  await name.setValue("🍎苹果");
  await price.setValue("12.30");
  const saving = wrapper.vm.create();
  await flushPromises();
  const body = JSON.parse(request.mock.calls[1][1].body);
  expect(body).toEqual({ product_name: "🍎苹果", unit_price: "1230" });
  await name.setValue("梨");
  finish(response({ newlyId: "X99" }));
  await saving;
  expect(wrapper.emitted("created")).toEqual([["X99", { productName: "🍎苹果", unitPrice: "1230", id: "X99" }]]);
  expect(wrapper.vm.status).toBe(2);
  await wrapper.vm.update();
  expect(request.mock.calls[2][1].method).toBe("PUT");
  expect(JSON.parse(request.mock.calls[2][1].body)).toMatchObject({ id: "X99", product_name: "梨" });
  expect(wrapper.emitted("created")).toHaveLength(1);
});

it("switches to read-only after creation without a valid ID", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValueOnce(response({ config })).mockResolvedValueOnce(response({ newlyId: " " })));
  const wrapper = mount(FormLoader, { props: { id: 101 } });
  await flushPromises();
  await wrapper.get("input").setValue("钢笔");
  await wrapper.vm.create();
  expect(wrapper.vm.status).toBe(0);
  expect(wrapper.emitted("created")).toBeUndefined();
});

it("loads details, preserves switch value types, and leaves JSON keys unchanged", async () => {
  const request = vi.fn().mockResolvedValueOnce(response({ config: {
    ...config, fields: [...config.fields, field("userData", 24)],
  } })).mockResolvedValueOnce(response({ id: 8, productName: "钢笔", active: "0", userData: { clientKey: 1 } }));
  vi.stubGlobal("fetch", request);
  const wrapper = mount(FormLoader, { props: { id: 101 }, global: { plugins: [await routerAt()], stubs: { Codemirror: true } } });
  await flushPromises();
  expect(request.mock.calls[1][0]).toBe("/api/product/8");
  await wrapper.get(".ant-switch").trigger("click");
  expect(wrapper.vm._getSaveData()).toMatchObject({ active: "1", user_data: { clientKey: 1 } });
  const json = wrapper.getComponent(JsonEditor);
  json.getComponent(Codemirror).vm.$emit("update:modelValue", "{");
  await flushPromises();
  expect(json.vm.pending).toBe(true);
  await wrapper.vm.update();
  expect(request).toHaveBeenCalledTimes(2);
});

for (const [kind, Designer, Manager, definition] of [
  ["FORM", FormInfo, FormMgr, config], ["LIST", ListInfo, ListMgr, list],
] as const) {
  it(kind + " loads, reorders, previews and saves the field configuration", async () => {
    const request = vi.fn().mockResolvedValueOnce(response({ name: "商品", config: definition }))
      .mockResolvedValueOnce(response({}));
    vi.stubGlobal("fetch", request);
    const wrapper = mount(Designer, { global: { plugins: [await routerAt()] } });
    await flushPromises();
    const handles = wrapper.findAll(".handleSort");
    expect(handles).toHaveLength(definition.fields.length);
    await handles[1].trigger("keydown", { key: "ArrowUp" });
    await wrapper.findAll("button").find(b => b.text() === "预览")!.trigger("click");
    await flushPromises();
    expect(document.body.querySelector(".ant-modal " + (kind === "FORM" ? ".ant-form" : ".ant-table"))).toBeTruthy();
    if (kind === "FORM") expect(wrapper.findAllComponents(FormLoader).every(f => f.vm.entityId === 0)).toBe(true);
    await wrapper.findAll("button").find(b => b.text() === "保存")!.trigger("click");
    await flushPromises();
    const save = request.mock.calls.at(-1)![1];
    expect(save.method).toBe("PUT");
    const body = JSON.parse(save.body);
    expect(body).toMatchObject({ id: 8, type: kind, name: "商品" });
    expect(JSON.parse(body.config).fields[0]).toMatchObject(definition.fields[1]);
  });

  it(kind + " manager renders named rows and opens the configured preview", async () => {
    const record = { name: "商品", id: 8, config: definition, createDate: "2026-01-01", updateDate: "2026-04-01" };
    const request = vi.fn().mockResolvedValueOnce(response({ list: [record], totalCount: 1 }))
      .mockResolvedValueOnce(response(record));
    vi.stubGlobal("fetch", request);
    const wrapper = mount(Manager, { global: { plugins: [await routerAt("/")] } });
    await flushPromises();
    expect(wrapper.get(".ant-table").text()).toContain("商品");
    const preview = wrapper.get(".ant-table button");
    expect(preview.text()).toBe("预览");
    expect(preview.element.closest("template")).toBeNull();
    await preview.trigger("click");
    await flushPromises();
    expect(request.mock.calls[1][0]).toBe("/api/common_api/ds_widget_config/8");
  });
}

it("maps API options and nested tree values, writes uploaded file URL", async () => {
  const fields = [
    field("kind", 2, { ext_attribs: { type: 1, api: "/choices", keyField: "text", valueField: "code" } }),
    field("categoryId", 25, { ext_attribs: { treeApi: "/tree" } }),
    field("dictId", 22, { ext_attribs: { dataDictId: 5 } }),
    field("fileUrl", 9, { ext_attribs: { uploadUrl: "/files" } }),
  ];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url === "/choices") return response({ list: [{ text: "类别", code: 0 }] });
    if (url === "/tree" || url === "/api/data_dict/5") return response([{ id: 1, name: "根", children: [{ id: 2, name: "子" }] }]);
    return response({ config: { fields } });
  }));
  const wrapper = mount(FormLoader, { props: { id: 101 } });
  await flushPromises();
  await wrapper.get(".ant-select-selector").trigger("mousedown", { button: 0 });
  await flushPromises();
  const option = document.querySelector<HTMLElement>(".ant-select-item-option");
  expect(option?.textContent).toContain("类别");
  option!.click();
  await flushPromises();
  expect(wrapper.vm._getSaveData().kind).toBe(0);
  const trees = wrapper.findAllComponents(TreeSelect);
  expect(trees).toHaveLength(2);
  for (const tree of trees) expect(tree.props("treeData")).toMatchObject([{ value: 1, children: [{value: 2}] }]);
  const upload = wrapper.getComponent(Upload);
  expect(upload.props("action")).toBe("/files");
  upload.vm.$emit("change", { file: { response: { status: true, data: { url: "/files/a.pdf" } }, name: "a.pdf", size: 123, uid: "1", status: "done" } });
  expect(wrapper.vm._getSaveData()).toMatchObject({ file_url: "/files/a.pdf" });
});

it("respects the designer visibility flags in all three form states", async () => {
  const fields = [field("name", 1, {hideOnCreate: true}), field("price", 1, {hideOnEdit: true}), field("stock", 1, {hideOnView: true})];
  vi.stubGlobal("fetch", vi.fn(async () => response({config: {fields}})));
  const wrapper = mount(FormLoader, {props: {id: 101}});
  await flushPromises();
  const labels = () => wrapper.findAll(".ant-form-item-label label").map(label => label.text().replace("：","").replace("*","").trim());
  expect(labels()).toEqual(["price", "stock"]);
  wrapper.vm.status = 2;
  await flushPromises();
  expect(labels()).toEqual(["name", "stock"]);
  wrapper.vm.status = 0;
  await flushPromises();
  expect(labels()).toEqual(["name", "price"]);
});
