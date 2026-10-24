// Utilitários dos cultos/horários (crachas_services).
// turno: 'manha' | 'noite'. Datas no formato YYYY-MM-DD (fuso Brasília).

export type Turno = "manha" | "noite";

export const TURNO_LABEL: Record<Turno, string> = {
  manha: "Manhã",
  noite: "Noite",
};

// Horários de chamada padrão (ajustáveis pelo admin ao criar).
export const DEFAULT_CALL_TIME: Record<Turno, string> = {
  manha: "09:30",
  noite: "17:30",
};

const WEEKDAYS = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];

/** Dia da semana (pt-BR) de uma data YYYY-MM-DD, sem sofrer com fuso. */
export function weekdayName(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return WEEKDAYS[dow];
}

/** Rótulo amigável: "Sábado · Manhã". */
export function serviceLabel(date: string, turno: Turno): string {
  return `${weekdayName(date)} · ${TURNO_LABEL[turno]}`;
}

/** Data curta "11/10" a partir de YYYY-MM-DD. */
export function shortDate(date: string): string {
  const [, m, d] = date.split("-");
  return `${d}/${m}`;
}
