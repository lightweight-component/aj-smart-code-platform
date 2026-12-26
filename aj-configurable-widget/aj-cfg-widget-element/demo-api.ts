import type { Plugin } from "vite";

// 仅在开发服务中启用，所有修改只存于本次进程。
export function demoApi(): Plugin {
  const root = "/api/common_api/ds_widget_config";
  const fields = [
    { name: "name", label: "商品名称", uiType: 1, isNull: true },
    { name: "price", label: "单价", uiType: 23, ext_attribs: { inputInCents: true } },
    { name: "active", label: "上架", uiType: 7 },
  ].map(field => ({ isShow: true, uiLayout: 1, ext_attribs: {}, ...field }));
  const defaults = { stat: 0, createDate: "2026-01-01", updateDate: "2026-01-01" };
  type Row = Record<string, any>;
  const configs: Row[] = [
    { ...defaults, id: 1, name: "商品管理", type: "LIST", config: {
      page: 2, bindingFormId: 101, bindingFormName: "商品编辑", dataBinding: { url: "/product/page_no" },
      fields: fields.map(({ name, label }, index) => ({
        key: name, title: label, isShow: true, render: ["raw", "rmb_price", "boolean_value"][index],
      })),
    } },
    { ...defaults, id: 101, name: "商品编辑", type: "FORM", config: { labelWidth: 110, infoApi: "/product", fields } },
  ];
  const goods: Row[] = [{ id: 7, name: "机械键盘", price: 35900, active: 1 }];
  let id = 101;
  return {
    name: "local-widget-demo", apply: "serve",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const { pathname, searchParams } = new URL(req.url ?? "/", "http://localhost");
        if (req.method === "GET") {
          if (pathname === "/api/datasource") return reply([{ id: 1, name: "演示数据源", crossDB: false }]);
          if (pathname === "/api/datasource/1/all_tables_comment") return reply([{ tableName: "product", comment: "商品" }]);
          if (pathname === "/api/datasource/1/table_all_column/product") return reply(fields.map(({ name, label }, i) => ({
            name, comment: label, type: i ? "int" : "varchar", length: i ? 10 : 80, null: i ? "YES" : "NO",
          })));
        }
        const base = [root, "/api/product"].find(prefix => pathname === prefix || pathname.startsWith(prefix + "/"));
        if (!base) return next();
        const rows = base === root ? configs : goods;
        const key = pathname.slice(base.length + 1);
        const index = rows.findIndex(row => row.id === Number(key));
        function reply(data: unknown, message?: string) {
          res.setHeader("Content-Type", "application/json");
          res.end(JSON.stringify({ status: !message, data, message }));
        }
        if (req.method === "GET" && key === "page_no") {
          const size = Number(searchParams.get("pageSize")) || 9;
          const start = ((Number(searchParams.get("pageNo")) || 1) - 1) * size;
          const type = searchParams.get("q_type");
          const matches = rows.filter(row => (!type || row.type === type) && row.name.includes(searchParams.get("name") || ""));
          return reply({ list: matches.slice(start, start + size), totalCount: matches.length });
        }
        if (index >= 0 && req.method === "GET") return reply(rows[index]);
        if (index >= 0 && req.method === "DELETE") return reply(rows.splice(index, 1));
        if (!key && (req.method === "POST" || req.method === "PUT")) {
          try {
            let raw = "";
            req.setEncoding("utf8");
            for await (const chunk of req) raw += chunk;
            const body = JSON.parse(raw);
            if (base === root) body.config = JSON.parse(body.config);
            if (req.method === "POST") {
              rows.push({ ...defaults, ...body, id: ++id });
              return reply({ newlyId: id });
            }
            const record = rows.find(row => row.id === body.id);
            if (record) return reply(Object.assign(record, body));
          } catch { return reply(null, "请检查配置格式"); }
        }
        reply(null, "没有找到记录");
      });
    },
  };
}