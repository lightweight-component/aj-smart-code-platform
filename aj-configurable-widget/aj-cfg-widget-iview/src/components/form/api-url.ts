/** 兼容旧设计器保存的字符串和带 url 的数据绑定对象。 */
export function apiUrl(binding: unknown): string {
  const raw = binding && typeof binding === "object" && "url" in binding ? binding.url : binding;
  return typeof raw === "string" ? raw.trim() : "";
}

export function writeApi(cfg: { infoApi?: string; createApi?: unknown; editApi?: unknown; updateApi?: unknown }, method: "POST" | "PUT") {
  const specific = method === "POST" ? apiUrl(cfg.createApi) : apiUrl(cfg.editApi) || apiUrl(cfg.updateApi);
  return specific || apiUrl(cfg.infoApi);
}
