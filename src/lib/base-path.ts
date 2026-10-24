// O app roda sob um basePath (ex.: /crachas) quando embutido no site da IIR.
// fetch() não conhece o basePath, então prefixamos as chamadas de API manualmente.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Prefixa um caminho interno com o basePath atual. */
export function api(path: string): string {
  return `${BASE_PATH}${path}`;
}

/**
 * URL pública absoluta (origin + basePath + path) para copiar/colar.
 * Só resolve o origin no browser; no servidor retorna só o caminho.
 */
export function publicUrl(path: string): string {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}${BASE_PATH}${path}`;
}
