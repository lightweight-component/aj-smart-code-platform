import { shallowRef, type Component } from "vue";
import { PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, SearchOutlined, UserOutlined, AppstoreOutlined } from "@ant-design/icons-vue";

const builtins: Record<string, Component> = { PlusOutlined, ReloadOutlined, EditOutlined, DeleteOutlined, SearchOutlined, UserOutlined, AppstoreOutlined };
export const icons = shallowRef(builtins);
let pending: Promise<void> | undefined;

// 设计器打开图标库或遇到其他图标时才加载完整目录。
export function loadIcons() {
  return pending ??= import("./icon-catalog").then(module => {
    icons.value = Object.fromEntries(Object.entries(module).filter(([key]) => /(?:Outlined|Filled|TwoTone)$/.test(key))) as Record<string, Component>;
  });
}

const aliases: Record<string, string> = {
  "arrow-back": "ArrowLeft", "arrow-forward": "ArrowRight", "add-circle": "PlusCircle", "checkmark-circle": "CheckCircle", people: "Team",
  add: "Plus", refresh: "Reload", create: "Edit", trash: "Delete", apps: "Appstore",
  search: "Search", close: "Close", checkmark: "Check", eye: "Eye", view: "Eye",
  list: "UnorderedList", grid: "Appstore", remove: "Minus", "cloud-upload": "CloudUpload",
  "cloud-download": "CloudDownload", settings: "Setting", person: "User",
};
export function resolveIcon(name?: string) {
  if (!name) return;
  const key = name.replace(/^(md|ios)-/, "").replace(/-outline$/, "");
  const id = aliases[key] ?? key.split("-").map(word => word.charAt(0).toUpperCase() + word.slice(1)).join("");
  const icon = /(?:Outlined|Filled|TwoTone)$/.test(id) ? id : id + "Outlined";
  if (!Object.hasOwn(icons.value, icon)) {
    if (icons.value === builtins) void loadIcons();
    return;
  }
  return icons.value[icon];
}