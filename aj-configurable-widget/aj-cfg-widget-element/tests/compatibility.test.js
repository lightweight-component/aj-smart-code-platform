import { enableAutoUnmount, flushPromises, mount } from "@vue/test-utils";
import { afterEach, expect, it, vi } from "vitest";
import { h, nextTick } from "vue";
import { routeLocationKey, routerKey } from "vue-router";
import { ElDialog as Dialog, ElDatePicker as Calendar } from "element-plus";
import { FormLoader, ListLoader, RmbPriceInput, cellRender } from "../src";
import Common from "../src/components/common/common-ui";
import ApiBinding from "../src/components/common/api-binding.vue";
import EventGroup from "../src/components/common/event-group.vue";
import LegacyList from "../src/components/list/list-factory-renderer.vue";
import InfoCommon from "../src/components/common/info-common";
import Demo from "../src/component-demo.vue";

enableAutoUnmount(afterEach);
afterEach(() => vi.unstubAllGlobals());

it("keeps local date selection and route id=0 in create mode", async () => {
  const config = { infoApi: "/orders", fields: [{ name: "orderDate", label: "日期", uiType: 5, isShow: true, uiLayout: 1 }] };
  const fetcher = vi.fn(async () => Response.json({status:true, data:{config}}));
  vi.stubGlobal("fetch", fetcher);
  const form = mount(FormLoader, {props:{id:10},global:{provide:{[routeLocationKey]:{query:{id:"0"}}}}});
  await flushPromises();
  expect(form.vm.status).toBe(1);
  expect(fetcher).toHaveBeenCalledTimes(1);
  const calendar = form.getComponent(Calendar);
  calendar.vm.$emit("update:modelValue","2024-02-29");
  await nextTick();
  expect(form.vm._getSaveData().order_date).toBe("2024-02-29 00:00");
  calendar.vm.$emit("update:modelValue",null);
  expect(form.vm._getSaveData().order_date).toBe("");
});

it("closes an independent dialog instead of navigating", async () => {
  const change = vi.fn(), back = vi.fn();
  const host = mount(Dialog, {props:{modelValue:true,"onUpdate:modelValue":change},
    global:{provide:{[routerKey]:{back}}},slots:{default:()=>h(FormLoader)}});
  await flushPromises();
  host.getComponent(FormLoader).vm.goBack();
  expect(change).toHaveBeenCalledWith(false);
  expect(back).not.toHaveBeenCalled();
});

it("rejects invalid visible price drafts and preserves cent precision", async () => {
  const editor = mount(RmbPriceInput,{props:{inputInCents:true,modelValue:"1230"}});
  const input = editor.get("input");
  const previous = input.element.value;
  await input.setValue("1.2.3");
  expect(input.element.value).toBe(previous);
  input.element.value = "-1";
  await input.trigger("compositionend");
  expect(input.element.value).toBe(previous);
  expect(editor.emitted("update:modelValue")).toBeUndefined();
  await input.setValue("12.31");
  expect(editor.emitted("update:modelValue").at(-1)).toEqual(["1231"]);
});

it("updates action and trusted render settings without reloading rows", async () => {
  const fetcher = vi.fn(async () => Response.json({status:true,data:{list:[],totalCount:0}}));
  vi.stubGlobal("fetch",fetcher);
  const loader = mount(ListLoader);
  loader.vm.renderConfig({dataBinding:{url:"/items"},fields:[{key:"id",title:"ID",isShow:true,render:"render",isCode:true,customRender:"(h, ctx) => String(ctx.row.id)"}]});
  await flushPromises();
  expect(loader.vm.list.columns).toHaveLength(2);
  expect(loader.vm.list.columns[0].render).toBeUndefined();
  await loader.setProps({allowScripts:true,defaultAction:false});
  expect(loader.vm.list.columns).toHaveLength(1);
  expect(loader.vm.list.columns[0].render(h,{row:{id:42}})).toBe("42");
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it("accepts raster data thumbnails but rejects active content", () => {
  const column = {};
  cellRender(column,{key:"photo",render:"thumb"});
  const photo = "data:image/png;base64,iVBORw==";
  expect(column.render(h,{row:{photo}}).props.src).toBe(photo);
  expect(column.render(h,{row:{photo:"data:text/html;base64,YQ=="}})).toBe("");
});

it("retains page callbacks and audit field cleanup", () => {
  const list = {}, callback = vi.fn();
  Common.getPageList({},list,callback)({status:true,data:{list:[1],totalCount:42}});
  expect(list).toEqual({data:[1],total:42});
  expect(callback).toHaveBeenCalledOnce();
  const row = {id:1,creatorId:2,updateDate:"now",extend:{}};
  expect(Common.copyBeanClean(row)).toEqual({id:1});
  expect(row.creatorId).toBe(2);
});

it("mounts the original currency and JSON demo", () => {
  expect(mount(Demo).text()).toContain("123456");
});

it("supports legacy list bindings, button script context and the trust flag", async () => {
  const fetcher = vi.fn(async () => Response.json({status:true,data:{rows:[{id:7}],total:11}}));
  vi.stubGlobal("fetch", fetcher);
  const cfg = {isPage:true, dataBinding:{url:"/orders",baseParams:'{"tag":1}',beforeRequest:"params.flag = 2"}};
  const list = mount(LegacyList, {props:{cfg, col:[{title:"ID",key:"id"}],initTableData:[]}});
  await list.vm.getData();
  expect(fetcher.mock.calls[0][0]).toContain("tag=1");
  expect(fetcher.mock.calls[0][0]).not.toContain("flag=");
  expect(list.vm.list.total).toBe(11);
  const action = "this.list.search.name = row.id + ':' + index";
  list.vm.btnClk(action,{id:7},0);
  expect(list.vm.list.search.name).toBe("");
  await list.setProps({allowScripts:true});
  await list.vm.getData();
  expect(fetcher.mock.calls[1][0]).toContain("flag=2");
  list.vm.btnClk(action,list.vm.list.data[0],0);
  expect(list.vm.list.search.name).toBe("7:0");
  await list.vm.getData();
  expect(new URL(fetcher.mock.calls[2][0], "https://example.org").searchParams.get("name")).toBe("7:0");
  list.vm.search(true);
  expect(list.vm.list.search.name).toBe("");
  await flushPromises();
});

it("preserves API selection, button groups and legacy edit indexing", async () => {
  const api = mount(ApiBinding, {props:{cfg:{httpMethod:"GET"}}});
  await api.findAll("button").find(button => button.text().includes("API")).trigger("click");
  expect(api.emitted("select-api")).toHaveLength(1);
  const cfg = {};
  const group = mount(EventGroup,{props:{type:"actionButtons",cfg}});
  await group.get("a").trigger("click");
  expect(cfg.actionButtons).toHaveLength(1);
  const editor = {cfg:{fields:[{name:"a"},{name:"b"}]},editIndex:0};
  InfoCommon.methods.syncData.call(editor,editor.cfg.fields.slice().reverse());
  expect(editor.editIndex).toBe(1);
});
