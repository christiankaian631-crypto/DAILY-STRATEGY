import type { MenuStatusCategory, SuggestHoldValues } from '../types/roster';

export const SUGGEST_HOLD_LEGACY_PREFIX = 'justus_shs_';

export const MENU_STATUS_SECTIONS: {
  key: MenuStatusCategory;
  title: string;
  addLabel: string;
}[] = [
  { key: 'SUGGEST', title: 'SUGGEST', addLabel: 'Tambah Baris Suggest' },
  { key: 'HOLD', title: 'HOLD / LIMIT', addLabel: 'Tambah Baris Hold / Limit' },
  { key: 'SOLD', title: 'SOLD OUT', addLabel: 'Tambah Baris Sold Out' },
];

export function createEmptySuggestHold(rowsPerCategory = 5): SuggestHoldValues {
  return {
    SUGGEST: Array.from({ length: rowsPerCategory }, () => ''),
    HOLD: Array.from({ length: rowsPerCategory }, () => ''),
    SOLD: Array.from({ length: rowsPerCategory }, () => ''),
  };
}

export function normalizeSuggestHoldValues(
  values?: Partial<SuggestHoldValues> | null
): SuggestHoldValues {
  const ensureArr = (arr?: string[]) => {
    if (!Array.isArray(arr) || arr.length === 0) {
      return ['', '', '', '', ''];
    }
    return arr.map((v) => (typeof v === 'string' ? v : ''));
  };
  return {
    SUGGEST: ensureArr(values?.SUGGEST),
    HOLD: ensureArr(values?.HOLD),
    SOLD: ensureArr(values?.SOLD),
  };
}

export function computeSuggestHoldSummary(values?: SuggestHoldValues) {
  const normalized = normalizeSuggestHoldValues(values);
  const countFilled = (arr: string[]) =>
    arr.filter((v) => v.trim().length > 0).length;

  const suggestCount = countFilled(normalized.SUGGEST);
  const holdCount = countFilled(normalized.HOLD);
  const soldCount = countFilled(normalized.SOLD);

  return {
    suggestCount,
    holdCount,
    soldCount,
    totalFilled: suggestCount + holdCount + soldCount,
  };
}

export function buildSuggestHoldCSV(
  dateFormatted: string,
  values: SuggestHoldValues | undefined,
  emptyTemplate = false
): string {
  const data = emptyTemplate
    ? createEmptySuggestHold(5)
    : normalizeSuggestHoldValues(values);

  const rows: (string | number)[][] = [
    ['JUSTUS STEAK HOUSE CIBUBUR - SUGGEST / HOLD / SOLD OUT'],
    ['Tanggal', dateFormatted],
    [''],
    ['KATEGORI', 'NO', 'ITEM'],
  ];

  for (const section of MENU_STATUS_SECTIONS) {
    data[section.key].forEach((item, index) => {
      rows.push([
        section.title,
        index + 1,
        emptyTemplate ? '' : item.toUpperCase(),
      ]);
    });
  }

  return rows
    .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
    .join('\n');
}

export function buildSuggestHoldWhatsAppText(
  dateFormatted: string,
  values: SuggestHoldValues | undefined
): string {
  const data = normalizeSuggestHoldValues(values);
  const formatList = (items: string[]) => {
    const filled = items.map((x) => x.trim().toUpperCase()).filter(Boolean);
    if (filled.length === 0) return '-';
    return filled.map((item, idx) => `${idx + 1}. ${item}`).join('\n');
  };

  return [
    `*JUSTUS CIBUBUR - ${dateFormatted}*`,
    '',
    '*SUGGEST*',
    formatList(data.SUGGEST),
    '',
    '*HOLD / LIMIT*',
    formatList(data.HOLD),
    '',
    '*SOLD OUT*',
    formatList(data.SOLD),
  ].join('\n');
}
