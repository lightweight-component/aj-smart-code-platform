// @vitest-environment jsdom
import { h, isVNode } from "vue";
import { expect, it } from "vitest";
import { cellRender } from "../src/components/list/list-loader.vue";

function cell(render, value, options = {}) {
  const column = {key:"value", title:"值"};
  cellRender(column, {...column, isShow:true, render, ...options}, true);
  return column.render?.(h, {row:{value}, column, index:0});
}

it.each([
  ["sex","MALE","男"], ["sex","FEMALE","女"], ["sex",null,"未知"],
  ["boolean_value",true,"是"], ["boolean_value",false,"否"],
  ["date","2025-02-03 09:10:20","2025-02-03"],
  ["short_date","2025-02-03T09:10:20","2025-2-3 9:10"],
  ["long_date","2025-02-03T09:10:20","2025-2-3 9:10:20"],
  ["price",0,""], ["price",235,"2.35"],
  ["render",0,"正常"], ["raw",1,undefined],
])("renders %s with %s", (kind, value, expected) => {
  const output = cell(kind,value,{customRenderKV:[{name:"正常",value:"0"}]});
  expect(isVNode(output) ? output.children : output).toBe(expected);
});

it("passes RMB flags and rejects unsafe cents", () => {
  const options = {showYuan:false, showSymbol:true, useGrouping:true, integerOnly:true};
  expect(cell("rmb_price","1234",options).props).toMatchObject({...options,cents:1234});
  expect(cell("rmb_price","9007199254740992")).toBe("");
});

it("preserves the email and URL renderers", () => {
  expect(cell("email","a@example.org").props.href).toBe("mailto:a@example.org");
  const url = "https://example.org/";
  expect(cell("link",url).children).toBe("超链接");
  expect(cell("link_http",url).props.href).toBe(url);
});

it("passes the clicked row and column context to trusted scripts", () => {
  const value = {};
  const link = cell("clk_event",value,{clkEvent:"row => row.value.clicked = true"});
  expect(link.type).toBe("a");
  (link.props.onClick ?? link.props.on.click)(new Event("click"));
  expect(value.clicked).toBe(true);
  expect(cell("render",9,{isCode:true,customRender:"(h, ctx) => ctx.row[ctx.column.key] + ctx.index"})).toBe(9);
});
