import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { defineComponent, h, nextTick } from "vue";
import { routerKey } from "vue-router";
import { ListLoader, type ListFactory_ListConfig_New } from "../src";
import App from "../src/LocalTable.vue";

enableAutoUnmount(afterEach);
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });
const config: ListFactory_ListConfig_New = {
  page: 2, dataBinding: { url: "{project_prefix}/goods/page_no" }, bindingFormId: 13,
  fields: [
    { key: "name", title: "名称", isShow: true },
    { key: "secret", title: "隐藏", isShow: false },
    { key: "active", title: "启用", isShow: true, render: "boolean_value" },
  ],
};
const row = { id: 7, name: "钢笔", active: true };
function response(data: unknown) { return Response.json({ status: 1, data }); }

it("renders the Ant Design Vue demo with mapped statuses and RMB prices", async () => {
  const wrapper = mount(App);
  await flushPromises();
  const table = wrapper.get(".ant-table");
  expect(table.text()).toContain("已下架");
  expect(table.text()).toContain("1,599.00元");
  expect(table.text()).not.toContain("操作");
});

it("loads config and rows, forwards slots, queries, resets, pages and deletes", async () => {
  const fetcher = vi.fn().mockResolvedValueOnce(response({ name: "商品", config }))
    .mockImplementation(async () => response({ list: [row], totalCount: 30 }));
  vi.stubGlobal("fetch", fetcher);
  const wrapper = mount(ListLoader, { props: { id: 42 },
    slots: { toolbar: "自定义工具", list_action: ({item}: any) => "详情" + item.id } });
  await flushPromises();
  expect(fetcher.mock.calls[0][0]).toBe("/api/common_api/ds_widget_config/42");
  expect(fetcher.mock.calls[1][0]).toBe("/api/goods/page_no?pageNo=1&pageSize=9");
  for (const text of ["自定义工具", "详情7", "钢笔", "是"]) expect(wrapper.text()).toContain(text);
  expect(wrapper.text()).not.toContain("隐藏");
  await wrapper.get("form input").setValue("笔");
  await wrapper.get("form").trigger("submit");
  await flushPromises();
  expect(fetcher.mock.calls.at(-1)![0]).toContain("name=%E7%AC%94");
  wrapper.vm.reset();
  wrapper.vm.handleChangePageSize(20);
  wrapper.vm.onPageNoChange(2);
  await flushPromises();
  expect(fetcher.mock.calls.at(-1)![0]).toBe("/api/goods/page_no?pageNo=2&pageSize=20");
  await wrapper.vm.deleteInfo(7);
  expect(fetcher).toHaveBeenLastCalledWith("/api/goods/7", expect.objectContaining({ method: "DELETE" }));
  expect(wrapper.vm.list.total).toBe(29);
  expect(wrapper.vm.list.data).toHaveLength(0);
});

it("supports ref configuration and route precedence", async () => {
  const push = vi.fn();
  const wrapper = mount(ListLoader, { props: { createRoute: "/new", editRoute: "/edit" },
    global: { provide: { [routerKey as symbol]: { push } } } });
  wrapper.vm.cfg = { ...config, dataBinding: { url: "" } };
  await nextTick();
  expect(wrapper.vm.bindingFormId).toBe(13);
  wrapper.vm.onCreate();
  wrapper.vm.onEdit(7);
  expect(push.mock.calls).toEqual([[{path: "/new"}], [{path: "/edit", query: {id: 7}}]]);
});

it.each([true, false])("opens a registered form, modalInfo=%s", async modalInfo => {
  const load = vi.fn();
  const FormLoader = defineComponent({
    setup(_, { expose }) {
      expose({ formId: 0, entityId: 0, load });
      return () => h("div");
    },
  });
  const wrapper = mount(ListLoader, { props: { modalInfo, editBtnAsView: true },
    global: { components: { FormLoader } } });
  wrapper.vm.onEdit(7);
  await flushPromises();
  expect(load).toHaveBeenCalledWith(true);
});
it("exports raw values with escaped quotes and excludes actions", () => {
  const wrapper = mount(ListLoader);
  const create = vi.fn(() => "blob:test");
  vi.stubGlobal("URL", { createObjectURL: create, revokeObjectURL: vi.fn() });
  const blob = vi.spyOn(globalThis, "Blob");
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
  wrapper.vm.exportCsv([
    { key: "name", title: "名称" }, { key: "price", title: "价格" },
    { key: "", title: "操作", slot: "action" },
  ], [{ name: 'A,"B"', price: 1200 }]);
  expect(blob.mock.calls.at(-1)?.[0]?.join("")).toBe('\ufeff"名称","价格"\r\n"A,""B""","1200"');
});

it("runs legacy render functions only with explicit opt-in", async () => {
  for (const allowScripts of [false, true]) {
    const wrapper = mount(ListLoader, { props: { allowScripts, defaultAction: false } });
    wrapper.vm.renderConfig({ page: 2, dataBinding: { url: "" }, fields: [
      { key: "name", title: "名称", isShow: true, render: "render", isCode: true,
        customRender: '(h, {row, column, index}) => h("strong", index + row[column.key])' },
    ] });
    wrapper.vm.list.data = [row];
    await flushPromises();
    expect(wrapper.find("strong").exists()).toBe(allowScripts);
    if (allowScripts) expect(wrapper.findAll("strong").map(el => el.text()).join("|")).toBe("0钢笔");
  }
});

it("keeps row IDs paired with actions after numeric sorting and handles page clicks", async () => {
  const request = vi.fn(async () => response({ list: [
    { id: 1, amount: 20 }, { id: 2, amount: 3 },
  ], totalCount: 18 }));
  vi.stubGlobal("fetch", request);
  const push = vi.fn();
  const wrapper = mount(ListLoader, {
    props: { editRoute: "/edit" },
    global: { provide: { [routerKey as symbol]: { push } } },
  });
  wrapper.vm.renderConfig({ ...config, fields: [{ key: "amount", title: "数量", sortable: true, isShow: true }] });
  await flushPromises();
  await wrapper.get(".ant-table-column-sorters").trigger("click");
  await flushPromises();
  const first = wrapper.get(".ant-table-row");
  expect(first.get("td").text()).toBe("3");
  await first.get("button").trigger("click");
  expect(push).toHaveBeenCalledWith({ path: "/edit", query: { id: 2 } });
  await wrapper.get(".ant-pagination-item-2").trigger("click");
  await flushPromises();
  expect(request).toHaveBeenLastCalledWith("/api/goods/page_no?pageNo=2&pageSize=9", expect.anything());
});

it("resolves old and new button icon names, including the lazy catalog", async () => {
  const { loadIcons, resolveIcon } = await import("../src/components/common/icons");
  expect(resolveIcon("md-refresh")).toBe(resolveIcon("ReloadOutlined"));
  expect(resolveIcon("md-add")).toBeTruthy();
  await loadIcons();
  expect(resolveIcon("CalendarOutlined")).toBeTruthy();
  expect(resolveIcon("missing-widget-icon")).toBeUndefined();
});
