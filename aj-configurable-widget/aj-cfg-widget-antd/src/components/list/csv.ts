import type { iViewTableColumn, ListRow } from "../../types/list-widget";

function quote(value: unknown): string {
    let text = String(value ?? "");
    if (typeof value === "string" && /^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
}

export function exportCsv(columns: iViewTableColumn[], data: ListRow[]): void {
    const fields = columns.filter(column => column.slot !== "action");
    const rows = [
        fields.map(column => column.title),
        ...data.map(row => fields.map(column => row[column.key])),
    ];
    const csv = rows.map(row => row.map(quote).join(",")).join("\r\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
    link.download = "Export data.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}