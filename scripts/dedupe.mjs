// Limpa duplicatas no banco:
//   1) Áreas de mesmo nome normalizado (ex.: apoio/Apoio/APOIO) → mantém a
//      canônica (a que tem slug, ou seja, a oficial do seed) e repointa tudo.
//   2) Voluntários de mesmo nome + área → mantém um e repointa check-ins/escala.
//   3) Reconstrói a junção crachas_volunteer_areas a partir do estado limpo.
//
// Uso (na raiz do projeto):
//   set -a; . ./.env.local; set +a
//   node scripts/dedupe.mjs            # mostra o que faria (dry-run)
//   node scripts/dedupe.mjs --apply    # aplica de verdade

const SB = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const APPLY = process.argv.includes("--apply");

if (!SB || !KEY) {
  console.error("Faltam SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY no ambiente.");
  process.exit(1);
}

const headers = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
  "Content-Type": "application/json",
};

async function sb(path, { method = "GET", body, prefer, range } = {}) {
  const res = await fetch(`${SB}/rest/v1/${path}`, {
    method,
    headers: { ...headers, ...(prefer ? { Prefer: prefer } : {}), ...(range ? { Range: range } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${path} → ${res.status} ${await res.text()}`);
  if (res.status === 204) return null;
  const txt = await res.text();
  return txt ? JSON.parse(txt) : null;
}

async function fetchAll(table, select) {
  const out = [];
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const page = await sb(`${table}?select=${select}`, { range: `${from}-${from + pageSize - 1}` });
    out.push(...page);
    if (page.length < pageSize) break;
  }
  return out;
}

function norm(s) {
  return (s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
}

const log = (...a) => console.log(...a);

// ---------------------------------------------------------------------------
// 1) ÁREAS
// ---------------------------------------------------------------------------
async function dedupeAreas() {
  const areas = await fetchAll("crachas_areas", "id,name,slug");
  const groups = new Map();
  for (const a of areas) {
    const k = norm(a.name);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(a);
  }

  let merged = 0;
  for (const [, list] of groups) {
    if (list.length < 2) continue;
    const canonical = list.find((a) => a.slug) || list[0];
    const dupes = list.filter((a) => a.id !== canonical.id);
    const dupeIds = dupes.map((d) => d.id);
    log(`ÁREA  "${canonical.name}" ← ${dupes.map((d) => `"${d.name}"`).join(", ")}`);
    merged += dupes.length;
    if (!APPLY) continue;

    const inList = `(${dupeIds.join(",")})`;
    await sb(`crachas_volunteers?area_id=in.${inList}`, { method: "PATCH", body: { area_id: canonical.id } });
    await sb(`crachas_users?area_id=in.${inList}`, { method: "PATCH", body: { area_id: canonical.id } });
    await sb(`crachas_schedule?area_id=in.${inList}`, { method: "PATCH", body: { area_id: canonical.id } });
    await sb(`crachas_areas?id=in.${inList}`, { method: "DELETE" });
  }
  log(`→ ${merged} área(s) duplicada(s) ${APPLY ? "removida(s)" : "a remover"}.\n`);
}

// ---------------------------------------------------------------------------
// 2) VOLUNTÁRIOS (mesmo nome + mesma área)
// ---------------------------------------------------------------------------
function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

async function dedupeVolunteers() {
  const vols = await fetchAll("crachas_volunteers", "id,name,area_id,whatsapp");
  const groups = new Map();
  for (const v of vols) {
    const k = `${norm(v.name)}|${v.area_id || "null"}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(v);
  }

  let mergedGroups = 0;
  let mergedRows = 0;
  for (const [, list] of groups) {
    if (list.length < 2) continue;
    const canonical = list.find((v) => v.whatsapp) || list[0];
    const dupeIds = list.filter((v) => v.id !== canonical.id).map((v) => v.id);
    mergedGroups++;
    mergedRows += dupeIds.length;
    if (!APPLY) continue;

    for (const ids of chunk(dupeIds, 100)) {
      const inList = `(${ids.join(",")})`;
      await sb(`crachas_checkins?volunteer_id=in.${inList}`, { method: "PATCH", body: { volunteer_id: canonical.id } });
      await sb(`crachas_schedule?volunteer_id=in.${inList}`, { method: "PATCH", body: { volunteer_id: canonical.id } });
      await sb(`crachas_volunteers?id=in.${inList}`, { method: "DELETE" });
    }
  }
  log(`→ ${mergedRows} voluntário(s) duplicado(s) em ${mergedGroups} grupo(s) ${APPLY ? "removido(s)" : "a remover"}.\n`);
}

// ---------------------------------------------------------------------------
// 3) Reconstrói a junção a partir do estado limpo.
// ---------------------------------------------------------------------------
async function rebuildJunction() {
  if (!APPLY) return;
  await sb(`crachas_volunteer_areas?volunteer_id=not.is.null`, { method: "DELETE" });
  const vols = await fetchAll("crachas_volunteers", "id,area_id");
  const rows = vols.filter((v) => v.area_id).map((v) => ({ volunteer_id: v.id, area_id: v.area_id }));
  for (const part of chunk(rows, 500)) {
    await sb(`crachas_volunteer_areas`, { method: "POST", body: part, prefer: "resolution=ignore-duplicates" });
  }
  log(`→ junção reconstruída: ${rows.length} vínculo(s).\n`);
}

(async () => {
  log(APPLY ? "== APLICANDO ==\n" : "== DRY-RUN (use --apply para valer) ==\n");
  await dedupeAreas();
  await dedupeVolunteers();
  await rebuildJunction();
  const [areas, vols] = await Promise.all([
    sb("crachas_areas?select=id", { prefer: "count=exact", range: "0-0" }).catch(() => null),
    sb("crachas_volunteers?select=id", { prefer: "count=exact", range: "0-0" }).catch(() => null),
  ]);
  log("Pronto.");
})();
