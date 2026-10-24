// Gera um HTML estilizado a partir do CREDENCIAIS.md (sem regerar senhas).
// Depois o Chrome headless converte pra PDF (ver comando no final do chat).

import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const md = fs.readFileSync(path.join(root, "CREDENCIAIS.md"), "utf8");

const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

const lines = md.split("\n");
let html = "";
let tbl = null; // { head: [], rows: [][] }

function flushTable() {
  if (!tbl) return;
  html += "<table><thead><tr>";
  html += tbl.head.map((h) => `<th>${inline(h)}</th>`).join("");
  html += "</tr></thead><tbody>";
  for (const r of tbl.rows) {
    html += "<tr>" + r.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>";
  }
  html += "</tbody></table>";
  tbl = null;
}

for (const raw of lines) {
  const line = raw.trimEnd();
  if (line.startsWith("|")) {
    const cells = line.split("|").slice(1, -1).map((c) => c.trim());
    if (cells.every((c) => /^-+$/.test(c.replace(/:/g, "")))) continue; // separador
    if (!tbl) tbl = { head: cells, rows: [] };
    else tbl.rows.push(cells);
    continue;
  }
  flushTable();
  if (!line) continue;
  if (line.startsWith("# ")) html += `<h1>${inline(line.slice(2))}</h1>`;
  else if (line.startsWith("## ")) html += `<h2>${inline(line.slice(3))}</h2>`;
  else if (line.startsWith("> ")) html += `<p class="note">${inline(line.slice(2))}</p>`;
  else html += `<p>${inline(line)}</p>`;
}
flushTable();

const doc = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<style>
  @page { size: A4; margin: 18mm 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, Segoe UI, Roboto, Arial, sans-serif; color: #1c1917; font-size: 12px; }
  h1 { font-size: 22px; margin: 0 0 4px; }
  h2 { font-size: 15px; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #1c1917; }
  p { margin: 4px 0; }
  p.note { background: #f5f5f4; border-left: 3px solid #a8a29e; padding: 8px 12px; color: #57534e; border-radius: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 4px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e7e5e4; vertical-align: top; }
  th { background: #1c1917; color: #fff; font-size: 11px; text-transform: uppercase; letter-spacing: .04em; }
  tr:nth-child(even) td { background: #fafaf9; }
  code { font-family: ui-monospace, Menlo, Consolas, monospace; background: #f0eee9; padding: 1px 5px; border-radius: 4px; font-size: 12px; }
  td code { font-weight: 600; }
</style></head><body>${html}</body></html>`;

fs.writeFileSync(path.join(root, "credenciais.html"), doc);
console.log("→ credenciais.html");
