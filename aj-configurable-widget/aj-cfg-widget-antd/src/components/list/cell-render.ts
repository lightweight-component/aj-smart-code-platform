import { h, type VNodeChild } from "vue";
import RmbPrice from "../component/rmb-price.vue";
import type { iViewTableColumn, TableColumn, ListRow } from "../../types/list-widget";

type Context = { row: ListRow; column: iViewTableColumn; index: number };
type Render = (create: typeof h, context: Context) => VNodeChild;

function safeLink(value: string): boolean {
    try {
        return ["http:", "https:", "mailto:"].includes(new URL(value, document.baseURI).protocol);
    } catch { return false; }
}

function formatDate(value: string, format: string) {
    if (!value) return "";
    if (format === "date") return value.split(/[T ]/)[0];
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d*)?$/.test(value)) {
        const d = new Date(value);
        const day = [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
        const time = d.getHours() + ":" + (d.getMinutes() || "00");
        return day + " " + time + (format === "long_date" ? ":" + d.getSeconds() : "");
    }
    return format === "short_date" ? value.replace(/:\d{2}(?:\.\d+)?$/, "") : value;
}

// 旧配置中的函数与页面拥有相同权限，只对受信任的配置开启。
function scriptRenderer(item: TableColumn): Render | undefined {
    const source = item.render === "clk_event" ? item.clkEvent : item.customRender;
    if (!source) return;
    try {
        const callback = globalThis.eval(source);
        if (typeof callback !== "function") throw new TypeError("配置脚本必须返回函数");
        if (item.render === "render") return callback;
        return (_, { row }) => h("a", {
            href: "#",
            onClick(event: Event) {
                event.preventDefault();
                callback(row);
            },
        }, String(row[item.key] ?? ""));
    } catch (error) {
        console.error("无效的列脚本", item.key, error);
    }
}

export function cellRender(column: iViewTableColumn, item: TableColumn, allowScripts = false): void {
    if (item.isOneLine) column.ellipsis = column.tooltip = true;
    const kind = item.render;
    if (!kind || kind === "raw") return;
    if (kind === "link_http") column.minWidth = item.minWidth ?? 150;
    if (kind === "clk_event" || (kind === "render" && item.isCode)) {
        if (allowScripts) column.render = scriptRenderer(item);
        return;
    }
    const labels = new Map(item.customRenderKV?.map(option => [String(option.value), option]));
    column.render = (_: typeof h, { row }: Context) => {
        const value = row[item.key];
        const text = String(value ?? "");
        switch (kind) {
            case "email":
            case "link":
            case "link_http": {
                if (!text) return "";
                const href = kind === "email" ? "mailto:" + text : text;
                if (!safeLink(href)) return text;
                return h("a", { href, target: kind === "email" ? undefined : "_blank",
                    rel: "noopener noreferrer", title: text }, kind === "link" ? "超链接" : text);
            }
            case "thumb": {
                if (!text) return "";
                const mime = text.startsWith("iVBOR") ? "png" : text.startsWith("/9j") ? "jpeg" : "";
                const inline = /^data:image\/(?:png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(text);
                if (!mime && !inline && !safeLink(text)) return "";
                const image = h("img", {
                    src: mime ? "data:image/" + mime + ";base64," + text : text,
                    alt: item.title, style: "max-width:100px;max-height:50px;vertical-align:middle",
                });
                return mime || inline ? image : h("a", { href: text, target: "_blank", rel: "noopener noreferrer" }, [image]);
            }
            case "sex": return value === "MALE" ? "男" : value === "FEMALE" ? "女" : "未知";
            case "date":
            case "short_date":
            case "long_date": return formatDate(text, kind);
            case "stat": {
                const [title, color] = value === 0 ? ["正常", "#52c41a"]
                    : value === -1 ? ["已删除", "red"] : ["已禁用/已下线", "#e6a23c"];
                return h("span", { title, style: { color, fontSize: "20px" } }, "•");
            }
            case "boolean_value": return value ? "是" : "否";
            case "price": return value ? (value / 100).toFixed(2) : "";
            case "rmb_price": {
                const cents = typeof value === "string" && /^-?\d+$/.test(value.trim()) ? Number(value) : value;
                if (!Number.isSafeInteger(cents)) return "";
                const { showYuan, showSymbol, integerOnly, useGrouping } = item;
                return h(RmbPrice, { cents, showYuan, showSymbol, integerOnly, useGrouping });
            }
            case "render": {
                const option = labels.get(text);
                if (!option) return text;
                if (!item.isBorder) return option.name;
                return h("span", { style: {
                    border: "1px solid", color: option.color || "gray", borderRadius: "4px", padding: "2px 5px",
                } }, option.name);
            }
            default: return text;
        }
    };
}