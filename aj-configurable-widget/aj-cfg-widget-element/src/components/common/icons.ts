import * as icons from "@element-plus/icons-vue";
export { icons };
const aliases: Record<string,string> = { eye:"View", checkmark:"Check", settings:"Setting", person:"User", people:"UserFilled", remove:"Minus", "arrow-back":"Back", "arrow-forward":"Right", "add-circle":"CirclePlus", "close-circle":"CircleClose", "checkmark-circle":"CircleCheck", add:"Plus", create:"Edit", trash:"Delete", apps:"Grid", "cloud-upload":"Upload", "cloud-download":"Download" };
export function resolveIcon(name?: string) {
  if (!name) return;
  const key = name.replace(/^(md|ios)-/, "").replace(/-outline$/, "");
  const id = aliases[key] ?? key.split("-").map(word => word.charAt(0).toUpperCase()+word.slice(1)).join("");
  return Object.hasOwn(icons, id) ? icons[id as keyof typeof icons] : undefined;
}
