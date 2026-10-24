// Gera as contas de acesso (admin, balcão e um líder por área) a partir do CSV
// de organização do voluntariado.
//
// Uso:
//   node scripts/seed-users.mjs "/caminho/ORGANIZAÇÃO VOLUNTARIADO(Planilha1).csv"
//
// Saídas (na raiz do projeto):
//   - supabase-seed-users.sql  → rode no SQL editor do Supabase
//   - CREDENCIAIS.md           → tabela área | usuário | senha (p/ repasse)
//
// Reexecutar é seguro no banco: usuários usam ON CONFLICT (username) DO NOTHING.
// Mas as SENHAS são regeradas a cada execução — rode uma vez e guarde o arquivo.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";

const DEFAULT_CSV = "/Users/luis/Downloads/ORGANIZAÇÃO VOLUNTARIADO(Planilha1).csv";
const csvPath = process.argv[2] || DEFAULT_CSV;
const projectRoot = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");

// --- utilidades ------------------------------------------------------------

function stripAccents(s) {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function slugify(s) {
  return stripAccents(s)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// senha legível, sem caracteres ambíguos (l, 1, o, 0, etc.)
const PWD_ALPHABET = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function randomPassword(len = 8) {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += PWD_ALPHABET[crypto.randomInt(PWD_ALPHABET.length)];
  }
  return out;
}

function sqlStr(v) {
  if (v === null || v === undefined || v === "") return "null";
  return `'${String(v).replace(/'/g, "''")}'`;
}

// parser de CSV simples (campos entre aspas, vírgula separadora)
function parseCSV(text) {
  const rows = [];
  let row = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else if (c === '"') {
      inQuotes = true;
    } else if (c === ",") {
      row.push(field); field = "";
    } else if (c === "\n") {
      row.push(field); rows.push(row); row = []; field = "";
    } else if (c === "\r") {
      // ignora
    } else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  return rows;
}

// --- leitura e extração das áreas ------------------------------------------

// O CSV vem em Latin-1 (ISO-8859-1).
const raw = fs.readFileSync(csvPath, "latin1");
const rows = parseCSV(raw);

const headerIdx = rows.findIndex((r) => stripAccents((r[0] || "").trim()).toUpperCase() === "AREA");
if (headerIdx === -1) {
  console.error("Não achei o cabeçalho ÁREA no CSV.");
  process.exit(1);
}

const areas = [];
for (let i = headerIdx + 1; i < rows.length; i++) {
  const r = rows[i];
  const name = (r[0] || "").trim();
  const upper = stripAccents(name).toUpperCase();
  if (!name) break; // linha em branco encerra a seção de áreas
  if (upper === "PROGRAMAS" || upper === "PROGRAMA") break;
  const leader = (r[1] || "").trim();
  let whatsapp = (r[2] || "").trim();
  if (!/^https?:\/\//.test(whatsapp)) whatsapp = ""; // descarta lixo ("�")
  areas.push({ name, leader, whatsapp });
}

// --- geração de contas -----------------------------------------------------

const usedUsernames = new Set();
function uniqueUsername(base) {
  let u = base || "area";
  let n = 1;
  while (usedUsernames.has(u)) u = `${base}-${++n}`;
  usedUsernames.add(u);
  return u;
}

const accounts = [];

// admin geral e balcão
accounts.push({ area: "(Admin geral)", username: "admin", password: randomPassword(10), role: "admin", areaSlug: null, name: "Admin" });
accounts.push({ area: "(Balcão)", username: "balcao", password: randomPassword(8), role: "balcao", areaSlug: null, name: "Balcão" });
usedUsernames.add("admin");
usedUsernames.add("balcao");

for (const a of areas) {
  const slug = slugify(a.name);
  const username = uniqueUsername(slug);
  accounts.push({
    area: a.name,
    username,
    password: randomPassword(8),
    role: "leader",
    areaSlug: slug,
    name: a.leader || null,
    leaderWhatsapp: a.whatsapp || null,
  });
}

// --- SQL -------------------------------------------------------------------

let sql = `-- Gerado por scripts/seed-users.mjs — ${new Date().toISOString()}
-- Rode no SQL editor do Supabase DEPOIS de supabase-escala.sql.
-- Idempotente para usuários (ON CONFLICT username). Áreas: upsert por nome.

`;

for (const a of areas) {
  const slug = slugify(a.name);
  sql += `insert into public.crachas_areas (name, slug, leader_name, leader_whatsapp)
  select ${sqlStr(a.name)}, ${sqlStr(slug)}, ${sqlStr(a.leader)}, ${sqlStr(a.whatsapp)}
  where not exists (select 1 from public.crachas_areas where name = ${sqlStr(a.name)});
update public.crachas_areas set slug = ${sqlStr(slug)}, leader_name = ${sqlStr(a.leader)}, leader_whatsapp = ${sqlStr(a.whatsapp)}
  where name = ${sqlStr(a.name)};
`;
}

sql += `\n`;
for (const acc of accounts) {
  const hash = bcrypt.hashSync(acc.password, 10);
  const areaExpr = acc.areaSlug
    ? `(select id from public.crachas_areas where slug = ${sqlStr(acc.areaSlug)})`
    : "null";
  sql += `insert into public.crachas_users (username, password_hash, role, area_id, name)
  values (${sqlStr(acc.username)}, ${sqlStr(hash)}, ${sqlStr(acc.role)}, ${areaExpr}, ${sqlStr(acc.name)})
  on conflict (username) do nothing;
`;
}

fs.writeFileSync(path.join(projectRoot, "supabase-seed-users.sql"), sql);

// --- CREDENCIAIS.md --------------------------------------------------------

let md = `# Credenciais de acesso — Crachás IIR

> Gerado em ${new Date().toLocaleString("pt-BR")}. **Não commitar** (já está no .gitignore).
> As senhas só existem aqui — se perder, rode o seed de novo (gera novas).

Link de login: \`/login\` · Links públicos de escala: \`/escala/<área>\`

## Admin e Balcão

| Função | Usuário | Senha |
| --- | --- | --- |
`;
for (const acc of accounts.filter((a) => a.role !== "leader")) {
  md += `| ${acc.role === "admin" ? "Admin geral" : "Balcão"} | \`${acc.username}\` | \`${acc.password}\` |\n`;
}

md += `\n## Líderes de área\n\n| Área | Líder | Usuário | Senha | Link público |\n| --- | --- | --- | --- | --- |\n`;
for (const acc of accounts.filter((a) => a.role === "leader")) {
  md += `| ${acc.area} | ${acc.name || "—"} | \`${acc.username}\` | \`${acc.password}\` | \`/escala/${acc.areaSlug}\` |\n`;
}

fs.writeFileSync(path.join(projectRoot, "CREDENCIAIS.md"), md);

console.log(`OK: ${accounts.length} contas (${areas.length} líderes + admin + balcão).`);
console.log("→ supabase-seed-users.sql");
console.log("→ CREDENCIAIS.md");
