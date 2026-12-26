import type { FormFactory_Config, FormFactory_ItemConfig, CheckableDataBaseColumnMeta } from "../../../types/form-widget";
export function newFormConfig(): FormFactory_Config {
  return {
    labelWidth: 110,
    updateApi: { httpMethod: "POST", url: "", beforeRequest: "", baseParams: "" },
    isRESTful_writeApi: false,
    jsonBased: { isJsonBased: false, key: "" },
    isShowBtns: true,
    fields: [],
  };
}

export function newFormField(): FormFactory_ItemConfig {
  return {
    isShow: true,
    name: "",
    label: "",
    comment: "",
    length: undefined,
    defaultValue: undefined,
    isKey: undefined,
    isNull: false,
    uiType: 1,
    uiLayout: 1,
    jsonType: "string",
    ext_attribs: {},
  };
}

export function fieldFromColumn(column: CheckableDataBaseColumnMeta & { ext_attribs?: Record<string, unknown> }): FormFactory_ItemConfig {
  const name: string = column.name.toLowerCase();
  const type: string = column.type.toLowerCase();
  const field: FormFactory_ItemConfig = {
    ...newFormField(),
    name: name.replace(/_+([a-z0-9])/g, (_, char: string) => char.toUpperCase()),
    label: column.comment,
    comment: column.comment,
    isKey: column.isKey,
    isNull: column.null === "NO",
    length: column.length,
    uiType: type.includes("text") || type.includes("datetime") ? 6 : 1,
    defaultValue: column.defaultValue,
    ext_attribs: column.ext_attribs ?? {},
  };

  if (name === "name")
    field.label = "名称";
  else if (name === "content" || name === "desc") {
    field.label = "简介";
    field.uiType = 6;
  }

  return field;
}

export function findNode(value: unknown, path: string[]): unknown {
  let node: unknown = value;
  for (const key of path) {
    if (node === null || typeof node !== "object" || !Object.hasOwn(node, key))
      return undefined;

    node = (node as Record<string, unknown>)[key];
  }

  return node;
}

/** 路径留空时直接导入根对象，不依赖示例里的字段名。 */
export function fieldsFromJson(source: string, path: string, existing: FormFactory_ItemConfig[]) {
  const target = findNode(JSON.parse(source), path ? path.split(".") : []);
  if (!target || typeof target !== "object" || Array.isArray(target))
    throw new Error("请选择有效的 JSON 对象，路径留空表示根对象");

  const used = new Set(existing.map(field => field.name));
  const fields: FormFactory_ItemConfig[] = [];
  for (const [name, value] of Object.entries(target)) {
    if (!name.trim() || used.has(name) || ["__proto__", "constructor", "prototype"].includes(name)) continue;
    const field = newFormField();
    field.name = field.label = name;
    if (typeof value === "number") {
      field.jsonType = "number";
      field.uiType = 11;
    } else if (typeof value === "boolean") {
      field.jsonType = "boolean";
      field.uiType = 7;
    } else if (value !== null && typeof value === "object") {
      field.uiType = 24;
    }
    fields.push(field);
  }
  if (!fields.length) throw new Error("没有可新增的字段，请检查对象内容或重复字段名");
  return fields;
}
