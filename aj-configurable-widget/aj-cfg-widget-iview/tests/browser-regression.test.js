// @vitest-environment jsdom
import ViewUI from "view-ui-plus";
import { afterEach, expect, test, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import { createMemoryHistory, createRouter } from "vue-router";
import ListLoader from "../src/components/list/list-loader.vue";
import FormLoader from "../src/components/form/form-loader.vue";
import { fieldsFromJson } from "../src/components/form/info/info";
import ListMgr from "../src/components/list/list.vue";

let wrapper;
afterEach(() => {
  wrapper?.unmount();
  vi.unstubAllGlobals();
});

async function start(component, request, props = {}) {
  vi.stubGlobal("fetch", request);
  const router = createRouter({history:createMemoryHistory(),routes:[{path:"/",component:{}}]});
  await router.push("/");
  wrapper = mount(component, {props, global:{plugins:[router,ViewUI]}});
  await flushPromises();
}
const reply = data => Response.json({status:true,data});
const config = {page:2, bindingFormId:101,dataBinding:{url:"/api/product/page_no"},
  fields:[{key:"name",title:"名称",isShow:true}]};

test("删除末页唯一记录后回到上一页并保留筛选条件",async () => {
  const request = vi.fn(async (url, options) => {
    if (options.method === "DELETE") return reply({});
    const page = new URL(url,"http://localhost").searchParams.get("pageNo");
    return reply(page === "2" ? {list:[{id:10,name:"QA10"}],totalCount:10} :
      {list:[{id:1,name:"QA1"}],totalCount:9});
  });
  await start(ListLoader,request);
  wrapper.vm.renderConfig(config);
  await flushPromises();
  wrapper.vm.list.search.name = "QA";
  wrapper.vm.onPageNoChange(2);
  await flushPromises();
  await wrapper.vm.deleteInfo(10);
  expect(request.mock.calls.at(-2)[0]).toBe("/api/product/10");
  expect(request.mock.calls.at(-2)[1].method).toBe("DELETE");
  const params = new URL(request.mock.calls.at(-1)[0],"http://localhost").searchParams;
  expect(params.get("name")).toBe("QA");
  expect(params.get("pageNo")).toBe("1");
  expect(wrapper.vm.list.data[0].name).toBe("QA1");
});

test("关联表单返回时只刷新一次并保留当前页",async () => {
  let count = 0;
  await start(ListLoader,vi.fn(async url => {
    if (url.endsWith("/101")) return reply({config:{infoApi:"/api/product",fields:[]}});
    if (url.endsWith("/7")) return reply({id:7});
    return reply({list:[{id:7,name:"V"+(++count)}],totalCount:12});
  }),{modalInfo:false});
  wrapper.vm.renderConfig(config);
  await flushPromises();
  wrapper.vm.onPageNoChange(2);
  await flushPromises();
  wrapper.vm.onEdit(7);
  await flushPromises();
  wrapper.getComponent(FormLoader).vm.goBack();
  await flushPromises();
  expect(wrapper.vm.isShowForm).toBe(false);
  expect(wrapper.vm.list.pageNo).toBe(2);
  expect(wrapper.vm.list.data[0].name).toBe("V3");
});

test("管理页确认删除后重读配置列表",async () => {
  const rows = [{id:1,name:"QA列表",config},{id:2,name:"保留列表",config}];
  const request = vi.fn(async (_,options) => {
    if(options.method === "DELETE") return reply(rows.shift());
    return reply({list:rows,totalCount:rows.length});
  });
  await start(ListMgr,request);
  const confirm = wrapper.findAllComponents({name:"Poptip"}).at(0);
  confirm.vm.$emit("on-ok");
  await flushPromises();
  expect(request.mock.calls[1][0]).toMatch(/ds_widget_config\/1$/);
  expect(request.mock.calls[1][1].method).toBe("DELETE");
  expect(request).toHaveBeenCalledTimes(3);
  expect(wrapper.text()).not.toContain("QA列表");
  expect(wrapper.text()).toContain("保留列表");
});

test("JSON 导入支持根对象与嵌套路径，拒绝无效路径和重复字段", () => {
  const json = '{"data":{"price":12,"active":false,"name":"QA"}}';
  expect(fieldsFromJson(json,"",[])[0].uiType).toBe(24);
  const fields = fieldsFromJson(json,"data",[]);
  expect(fields.map(f=>[f.label,f.uiType])).toEqual([["price",11],["active",7],["name",1]]);
  expect(()=>fieldsFromJson(json,"missing",[])).toThrow();
  expect(()=>fieldsFromJson(json,"data",fields)).toThrow();
});

test("表单优先使用配置的创建、修改接口，并保留统一接口回退", async () => {
  const cfg = {infoApi:"/product",createApi:{url:"/add"},editApi:"/edit",fields:[
    {name:"name",label:"名称",isShow:true,uiType:1,uiLayout:1}
  ]};
  const request = vi.fn(async (_,options)=>reply(options.method==="POST"?{newlyId:7}:{config:cfg}));
  await start(FormLoader,request,{id:101});
  await wrapper.vm.create();
  expect(request.mock.calls.at(-1)[0]).toMatch(/\/add$/);
  await wrapper.vm.update();
  expect(request.mock.calls.at(-1)[0]).toMatch(/\/edit$/);
  wrapper.vm.cfg.editApi = "";
  wrapper.vm.cfg.updateApi = {url:"/modify"};
  await wrapper.vm.update();
  expect(request.mock.calls.at(-1)[0]).toMatch(/\/modify$/);
  wrapper.vm.cfg.updateApi = "";
  await wrapper.vm.update();
  expect(request.mock.calls.at(-1)[0]).toMatch(/\/product$/);
});

test.each([10,11])("管理页共 %i 条，删除后按剩余记录数刷新页码", async total => {
  const rows = Array.from({length:total}, (_,i) => ({id:i+1,name:"QA-"+(i+1),config}));
  const request = vi.fn(async (url,options) => {
    if (options.method === "DELETE") {
      expect(url).toMatch(/ds_widget_config\/10$/);
      return reply(rows.splice(9,1));
    }
    const params = new URL(url,"http://localhost").searchParams;
    const start = (Number(params.get("pageNo"))-1)*9;
    return reply({list:rows.slice(start,start+9),totalCount:rows.length});
  });
  await start(ListMgr,request);
  const pager = wrapper.getComponent({name:"Page"});
  pager.vm.$emit("on-change",2,9);
  await flushPromises();
  expect(wrapper.text()).toContain("QA-10");
  wrapper.findAllComponents({name:"Poptip"})[0].vm.$emit("on-ok");
  await flushPromises();
  expect(rows).toHaveLength(total-1);
  expect(wrapper.text()).not.toContain("QA-10");
  expect(wrapper.text()).toContain(total===10 ? "QA-9" : "QA-11");
  const last = new URL(request.mock.calls.at(-1)[0],"http://localhost").searchParams;
  expect(last.get("pageNo")).toBe(total===10 ? "1" : "2");
  expect(last.get("q_type")).toBe("LIST");
});
