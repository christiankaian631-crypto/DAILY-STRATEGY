import type { GuestSupplyValuesMap, RosterSheet } from '../types/roster';

export const GUEST_SUPPLY_LEGACY_PREFIX = 'justus_stock_v2_';

export interface GuestSupplyCategoryGroup {
  category: string;
  items: string[];
}

export interface GuestSupplyItemDef {
  key: string;
  category: string;
  name: string;
}

export const GUEST_SUPPLY_GROUPS: GuestSupplyCategoryGroup[] = [
  {
    category: 'GUEST SUPPLY',
    items: [
      'BOX TA LARGE',
      'BOX TA SMALL',
      'BOX TA PLATTER',
      'CHILLI SACHET',
      'CUTLERIES SPOON',
      'CUTLERIES KNIFE',
      'SAUCE CUP DESSERT',
      'PAPER BAG LARGE',
      'SPINACH BOWL',
      'SALAD BOWL',
      'SOUP CUP',
      'SAUCE CUP',
      'TOOTHPICK SACHET',
      'TISSUE POP UP',
      'TISSUE TOWEL',
      'TISSUE ROLL',
    ],
  },
  {
    category: 'NON COMMODITY',
    items: [
      'PLASTIK 10X20 PE',
      'PLASTIK 12X25 PE',
      'PLASTIK 15X30',
      'PLASTIK 20X35',
      'PLASTIK KLIP 16X25',
      'PLASTIK KLIP 15X10',
      'PLASTIK KLIP 13X8',
      'PLASTIK KLIP 5X8',
      'PLASTIK WARP',
      'PLASTIK SAMPAH 60',
      'PLASTIK SAMPAH 80',
      'ALUMUNIUM FOIL',
      'P KLIP 7X10',
      'PLASTIK 24 POLOS',
      'BAG 15 POLOS',
      'SUPER 40',
      'SUPER 40 P',
    ],
  },
  {
    category: 'PARSTOCK',
    items: [
      'ALAS SANDWICH',
      'APPRON PAPER',
      'BURGER WRAPPING',
      'CHILI SACHET',
      'SALAD BOWL',
      'SAUCE CUP',
      'SAUCE CUP DESSERT',
      'SPINACH BOWL',
      'TISSUE DINNER',
      'TABASCO SC',
    ],
  },
  {
    category: 'USAGE',
    items: [
      'SAUCE CHILLI BOTOL',
      'SAUCE TOMAT BOTOL',
      'PAPER CUTLERIES L',
      'PAPER CUTLERIES S',
      'ALAS SANDWICH',
      'APPRON PAPER',
      'BENDERA STEAKHOUSE',
      'BURGER WRAPPING',
      'PLACEMATE',
      'TISSUE DINNER',
      'HIMALAYA SALT.',
    ],
  },
];

export const GUEST_SUPPLY_CATEGORIES = GUEST_SUPPLY_GROUPS.map((g) => g.category);

export const GUEST_SUPPLY_ITEMS: GuestSupplyItemDef[] = GUEST_SUPPLY_GROUPS.flatMap(
  (group) =>
    group.items.map((name) => ({
      key: `${group.category}|${name}`,
      category: group.category,
      name,
    }))
);

/**
 * Main Stock Formula: OUT = AWAL + ADD - SISA
 */
export function computeGuestSupplyOut(
  awal: string,
  add: string,
  sisa: string
): string {
  if (awal.trim() === '' && add.trim() === '' && sisa.trim() === '') {
    return '';
  }
  const a = Number(awal || 0) || 0;
  const ad = Number(add || 0) || 0;
  const s = Number(sisa || 0) || 0;
  return String(a + ad - s);
}

export function formatIndonesianDate(isoDate: string): string {
  if (!isoDate) return '';
  try {
    return new Date(`${isoDate}T00:00:00`).toLocaleDateString('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return isoDate;
  }
}

export function shiftIsoDate(isoDate: string, deltaDays: number): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return '2026-12-14';
  }
  const [y, m, d] = parts;
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

export function hasAnyGuestSupplyData(values?: GuestSupplyValuesMap): boolean {
  if (!values) return false;
  return Object.values(values).some(
    (entry) =>
      Boolean(entry.awal?.trim()) ||
      Boolean(entry.add?.trim()) ||
      Boolean(entry.sisa?.trim()) ||
      Boolean(entry.out?.trim())
  );
}

export function createCarryOverFromPrevious(
  prevValues: GuestSupplyValuesMap
): GuestSupplyValuesMap {
  const next: GuestSupplyValuesMap = {};
  for (const [key, entry] of Object.entries(prevValues)) {
    next[key] = {
      awal: entry.sisa?.trim() ? entry.sisa.trim() : '0',
      add: '',
      sisa: '',
      out: '',
    };
  }
  return next;
}

export interface GuestSupplyCategoryCountSummary {
  category: string;
  itemCount: number;
  filledCount: number;
}

/**
 * Tracks filled item counts and per-item negative OUT warnings
 * without combining quantities across different item units.
 */
export function computeGuestSupplySummary(values: GuestSupplyValuesMap): {
  categories: GuestSupplyCategoryCountSummary[];
  totalItems: number;
  filledItems: number;
  negativeOutItems: { key: string; name: string; category: string; out: number }[];
} {
  const categories: GuestSupplyCategoryCountSummary[] = [];
  const negativeOutItems: {
    key: string;
    name: string;
    category: string;
    out: number;
  }[] = [];

  let filledItems = 0;

  for (const group of GUEST_SUPPLY_GROUPS) {
    let filledCount = 0;

    for (const itemName of group.items) {
      const key = `${group.category}|${itemName}`;
      const entry = values[key];
      const hasInput =
        Boolean(entry?.awal?.trim()) ||
        Boolean(entry?.add?.trim()) ||
        Boolean(entry?.sisa?.trim()) ||
        Boolean(entry?.out?.trim());

      if (hasInput) {
        filledCount += 1;
        filledItems += 1;
      }

      const awalNum = Number(entry?.awal || 0) || 0;
      const addNum = Number(entry?.add || 0) || 0;
      const sisaNum = Number(entry?.sisa || 0) || 0;
      const outNum = awalNum + addNum - sisaNum;

      if (hasInput && outNum < 0) {
        negativeOutItems.push({
          key,
          name: itemName,
          category: group.category,
          out: outNum,
        });
      }
    }

    categories.push({
      category: group.category,
      itemCount: group.items.length,
      filledCount,
    });
  }

  return {
    categories,
    totalItems: GUEST_SUPPLY_ITEMS.length,
    filledItems,
    negativeOutItems,
  };
}

export interface DateItemRecapRow {
  sheetId: string;
  isoDate: string;
  dateFormatted: string;
  category: string;
  itemName: string;
  awal: number;
  add: number;
  sisa: number;
  out: number;
}

export function buildRecapByItemAndDate(sheets: RosterSheet[]): {
  datedSheets: RosterSheet[];
  rows: DateItemRecapRow[];
} {
  const datedSheets = sheets
    .filter((s) => hasAnyGuestSupplyData(s.guestSupplyValues))
    .sort((a, b) => a.isoDate.localeCompare(b.isoDate));

  const rows: DateItemRecapRow[] = [];
  for (const sheet of datedSheets) {
    const data = sheet.guestSupplyValues ?? {};
    const dateFormatted = formatIndonesianDate(sheet.isoDate) || sheet.dateLabel;

    for (const group of GUEST_SUPPLY_GROUPS) {
      for (const itemName of group.items) {
        const key = `${group.category}|${itemName}`;
        const v = data[key];
        if (
          !v ||
          (v.awal === '' && v.add === '' && v.sisa === '' && v.out === '')
        ) {
          continue;
        }
        const awal = parseFloat(v.awal || '0') || 0;
        const add = parseFloat(v.add || '0') || 0;
        const sisa = parseFloat(v.sisa || '0') || 0;
        const out = awal + add - sisa;

        rows.push({
          sheetId: sheet.id,
          isoDate: sheet.isoDate,
          dateFormatted,
          category: group.category,
          itemName,
          awal,
          add,
          sisa,
          out,
        });
      }
    }
  }

  return { datedSheets, rows };
}

export function buildGuestSupplyCSV(
  dateLabel: string,
  values: GuestSupplyValuesMap,
  isEmptyTemplate: boolean
): string {
  const rows: string[][] = [
    ['JUSTUS STEAK HOUSE CIBUBUR - STOCK'],
    ['Tanggal', dateLabel],
    [''],
    ['KATEGORI', 'NAMA BARANG', 'AWAL', 'ADD', 'SISA', 'OUT = AWAL+ADD-SISA'],
  ];

  for (const group of GUEST_SUPPLY_GROUPS) {
    for (const item of group.items) {
      const key = `${group.category}|${item}`;
      const entry = values[key];
      if (isEmptyTemplate) {
        rows.push([group.category, item, '', '', '', '']);
      } else {
        rows.push([
          group.category,
          item,
          entry?.awal ?? '',
          entry?.add ?? '',
          entry?.sisa ?? '',
          entry?.out ?? '',
        ]);
      }
    }
  }

  return rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
}

export function buildGuestSupplyRecapCSV(sheets: RosterSheet[]): string {
  const { rows: recapRows } = buildRecapByItemAndDate(sheets);
  const csvRows: string[][] = [
    ['REKAP STOCK PER TANGGAL - JUSTUS CIBUBUR'],
    ['RUMUS: OUT = AWAL + ADD - SISA | AWAL hari ini = SISA kemarin per barang'],
    [''],
    ['TANGGAL', 'KATEGORI', 'NAMA BARANG', 'AWAL', 'ADD', 'SISA', 'OUT'],
  ];

  for (const row of recapRows) {
    csvRows.push([
      row.dateFormatted,
      row.category,
      row.itemName,
      String(row.awal),
      String(row.add),
      String(row.sisa),
      String(row.out),
    ]);
  }

  return csvRows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
}

export function buildGuestSupplyWhatsAppText(
  dateLabel: string,
  values: GuestSupplyValuesMap
): string {
  let txt = `*JUSTUS CIBUBUR - STOCK HARIAN*\n${dateLabel}\n\n`;
  for (const group of GUEST_SUPPLY_GROUPS) {
    txt += `*${group.category}*\n`;
    for (const item of group.items) {
      const key = `${group.category}|${item}`;
      const entry = values[key];
      const a = entry?.awal?.trim() || '0';
      const ad = entry?.add?.trim() || '0';
      const s = entry?.sisa?.trim() || '0';
      const o = entry?.out?.trim() || '0';
      txt += `${item} | AWAL:${a} ADD:${ad} SISA:${s} OUT:${o}\n`;
    }
    txt += '\n';
  }
  return txt.trimEnd();
}
