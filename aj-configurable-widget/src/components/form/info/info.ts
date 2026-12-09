export function newFormConfig(): FormFactory_Config {
  return {
    labelWidth: 110,
    updateApi: { httpMethod: "POST", url: "", beforeRequest: "", baseParams: "" },
    isRESTful_writeApi: false,
    jsonBased: { isJsonBased: false, key: "FOO" },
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
