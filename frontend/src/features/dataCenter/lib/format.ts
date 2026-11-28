import type { RankingKey } from "./types";
import { getRuntimeLocale, translate } from "../../../i18n/runtime";

export const RANKING_LABELS: Record<RankingKey, string> = {
  get total() {
    return translate("Total de stats");
  },
  get hp() {
    return translate("HP");
  },
  get attack() {
    return translate("Ataque");
  },
  get defense() {
    return translate("Defensa");
  },
  get specialAttack() {
    return translate("Ataque especial");
  },
  get specialDefense() {
    return translate("Defensa especial");
  },
  get speed() {
    return translate("Velocidad");
  },
};

export function formatNumber(value: number, decimals = 1): string {
  return value.toLocaleString(getRuntimeLocale(), { maximumFractionDigits: decimals });
}

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(getRuntimeLocale(), {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}
