/**
 * Answer-derived tokens in field labels and subtext, e.g.
 * `{{date:financial_year_end+5m|the deadline}}` renders the financial year-end
 * plus five calendar months as "30 November 2026", or "the deadline" while that
 * answer is missing. Offsets are `+Nm`/`-Nm` (months) and `+Nd`/`-Nd` (days),
 * in that order. Shared by the public page and staff/PDF response views.
 */
import { shiftIsoDate } from './relative-date';

const TOKEN_PATTERN = /\{\{\s*date:([a-zA-Z0-9_]+)((?:[+-]\d{1,3}[md])*)\s*(?:\|([^}]*))?\}\}/g;
const OFFSET_PATTERN = /([+-]\d{1,3})([md])/g;
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July',
  'August', 'September', 'October', 'November', 'December'];

/** Format an ISO date as "30 November 2026"; undefined for anything else. */
export function formatIsoDateLong(value: unknown): string | undefined {
  const match = typeof value === 'string' ? /^(\d{4})-(\d{2})-(\d{2})/.exec(value) : null;
  if (!match) return undefined;
  const month = Number(match[2]);
  if (month < 1 || month > 12) return undefined;
  return `${Number(match[3])} ${MONTHS[month - 1]} ${match[1]}`;
}

export function resolveLabelTokens(text: string, answers: Record<string, unknown>): string {
  if (!text || !text.includes('{{')) return text;
  return text.replace(TOKEN_PATTERN, (_match, fieldKey: string, offsets: string, fallback?: string) => {
    let months = 0;
    let days = 0;
    for (const [, amount, unit] of offsets.matchAll(OFFSET_PATTERN)) {
      if (unit === 'm') months += Number(amount);
      else days += Number(amount);
    }
    const raw = answers[fieldKey];
    const shifted = typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}/.test(raw)
      ? shiftIsoDate(raw.slice(0, 10), months, days) : undefined;
    return formatIsoDateLong(shifted) ?? (fallback ?? '').trim();
  });
}

/** Resolve tokens in each field's label and subtext; fields without tokens are returned as is. */
export function resolveFieldLabelTokens<T extends { label?: string | null; subtext?: string | null }>(
  fields: T[],
  answers: Record<string, unknown>,
): T[] {
  return fields.map((field) => resolveFieldTextTokens(field, answers));
}

export function resolveFieldTextTokens<T extends { label?: string | null; subtext?: string | null }>(
  field: T,
  answers: Record<string, unknown>,
): T {
  const label = field.label?.includes('{{') ? resolveLabelTokens(field.label, answers) : field.label;
  const subtext = field.subtext?.includes('{{') ? resolveLabelTokens(field.subtext, answers) : field.subtext;
  return label === field.label && subtext === field.subtext ? field : { ...field, label, subtext };
}
