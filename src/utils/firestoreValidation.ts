import type {
  CommodityEntry,
  GuestSupplyEntry,
  RosterRow,
  RosterRowType,
} from '../types/roster';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const BLUEPRINT_PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  isoDate: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
} as const;

export const BLUEPRINT_LIMITS = {
  idMax: 128,
  displayNameMax: 100,
  emailMax: 160,
  dateLabelMax: 80,
  outletNameMax: 80,
  positionMax: 80,
  staffNameMax: 80,
  shiftCodeMax: 20,
  itemKeyMax: 100,
  menuItemNameMax: 120,
  stockValMax: 24,
  timeMax: 10,
  maxSortOrder: 1000,
  maxMenuSortOrder: 500,
  maxBreakSortOrder: 100,
} as const;

export function sanitizeBounded(value: string, maxLen: number): string {
  const trimmed = value.replace(/\r?\n/g, ' ');
  return trimmed.length > maxLen ? trimmed.slice(0, maxLen) : trimmed;
}

export function sanitizeNonEmpty(
  value: string,
  maxLen: number,
  fallback: string
): string {
  const clean = sanitizeBounded(value, maxLen).trim();
  return clean.length > 0 ? clean : fallback.slice(0, maxLen);
}

export function toSafeDocId(raw: string, fallback = 'doc'): string {
  const normalized = raw
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const base = normalized.length > 0 ? normalized : fallback;
  return base.slice(0, BLUEPRINT_LIMITS.idMax);
}

export function toEntryDocId(itemKey: string): string {
  const parts = itemKey.split('|');
  const slug = parts.map((p) => toSafeDocId(p, 'item')).join('__');
  return toSafeDocId(slug, 'item');
}

export function isValidIsoDate(isoDate: string): boolean {
  return (
    isoDate.length === 10 && BLUEPRINT_PATTERNS.isoDate.test(isoDate)
  );
}

export function buildSheetId(uid: string, isoDate: string): string {
  const safeUid = toSafeDocId(uid, 'user');
  const safeDate = isValidIsoDate(isoDate) ? isoDate : '2026-12-14';
  return `${safeUid}_${safeDate}`.slice(0, BLUEPRINT_LIMITS.idMax);
}

export function sanitizeSheetMeta(input: {
  ownerId: string;
  isoDate: string;
  dateLabel: string;
  outletName: string;
  status?: 'draft' | 'finalized';
}) {
  return {
    ownerId: toSafeDocId(input.ownerId, 'user'),
    isoDate: isValidIsoDate(input.isoDate) ? input.isoDate : '2026-12-14',
    dateLabel: sanitizeNonEmpty(
      input.dateLabel,
      BLUEPRINT_LIMITS.dateLabelMax,
      'Monday, December 14, 2026'
    ),
    outletName: sanitizeNonEmpty(
      input.outletName,
      BLUEPRINT_LIMITS.outletNameMax,
      'JUSTUS STEAK HOUSE CIBUBUR'
    ),
    status: (input.status === 'finalized' ? 'finalized' : 'draft') as
      | 'draft'
      | 'finalized',
  };
}

export function sanitizeRosterRowPayload(
  ownerId: string,
  row: RosterRow,
  sortOrder: number
) {
  const allowedTypes: RosterRowType[] = ['role', 'section', 'empty'];
  const type: RosterRowType = allowedTypes.includes(row.type) ? row.type : 'role';
  const clampedSort = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.maxSortOrder, Math.floor(sortOrder))
  );
  return {
    id: toSafeDocId(row.id, `row_${clampedSort}`),
    data: {
      ownerId: toSafeDocId(ownerId, 'user'),
      sortOrder: clampedSort,
      type,
      position: sanitizeBounded(row.position ?? '', BLUEPRINT_LIMITS.positionMax),
      staffName: sanitizeBounded(row.staffName ?? '', BLUEPRINT_LIMITS.staffNameMax),
      shiftCode: sanitizeBounded(row.shiftCode ?? '', BLUEPRINT_LIMITS.shiftCodeMax),
    },
  };
}

export function sanitizeCommodityEntryPayload(
  ownerId: string,
  itemKey: string,
  entry: CommodityEntry
) {
  return {
    id: toEntryDocId(itemKey),
    data: {
      ownerId: toSafeDocId(ownerId, 'user'),
      itemKey: sanitizeNonEmpty(itemKey, BLUEPRINT_LIMITS.itemKeyMax, 'item'),
      qty: sanitizeBounded(entry.qty ?? '', BLUEPRINT_LIMITS.stockValMax),
      r: sanitizeBounded(entry.r ?? '', BLUEPRINT_LIMITS.stockValMax),
      f: sanitizeBounded(entry.f ?? '', BLUEPRINT_LIMITS.stockValMax),
      t: sanitizeBounded(entry.t ?? '', BLUEPRINT_LIMITS.stockValMax),
    },
  };
}

export function sanitizeGuestSupplyEntryPayload(
  ownerId: string,
  itemKey: string,
  entry: GuestSupplyEntry
) {
  return {
    id: toEntryDocId(itemKey),
    data: {
      ownerId: toSafeDocId(ownerId, 'user'),
      itemKey: sanitizeNonEmpty(itemKey, BLUEPRINT_LIMITS.itemKeyMax, 'item'),
      awal: sanitizeBounded(entry.awal ?? '', BLUEPRINT_LIMITS.stockValMax),
      add: sanitizeBounded(entry.add ?? '', BLUEPRINT_LIMITS.stockValMax),
      sisa: sanitizeBounded(entry.sisa ?? '', BLUEPRINT_LIMITS.stockValMax),
      out: sanitizeBounded(entry.out ?? '', BLUEPRINT_LIMITS.stockValMax),
    },
  };
}

export function sanitizeMenuStatusEntryPayload(
  ownerId: string,
  category: 'SUGGEST' | 'HOLD' | 'SOLD',
  sortOrder: number,
  itemName: string
) {
  const clampedSort = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.maxMenuSortOrder, Math.floor(sortOrder))
  );
  return {
    id: `${category}_${clampedSort}`,
    data: {
      ownerId: toSafeDocId(ownerId, 'user'),
      category,
      sortOrder: clampedSort,
      itemName: sanitizeBounded(itemName, BLUEPRINT_LIMITS.menuItemNameMax).toUpperCase(),
    },
  };
}

export function sanitizeBreakEntryPayload(
  ownerId: string,
  breakGroup: 'BREAK 1' | 'BREAK 2' | 'BREAK 3' | 'BREAK 4',
  sortOrder: number,
  entry: { nama: string; shift: string; out: string; in: string }
) {
  const clampedSort = Math.max(
    0,
    Math.min(BLUEPRINT_LIMITS.maxBreakSortOrder, Math.floor(sortOrder))
  );
  const groupPrefix =
    breakGroup === 'BREAK 1'
      ? 'B1'
      : breakGroup === 'BREAK 2'
        ? 'B2'
        : breakGroup === 'BREAK 3'
          ? 'B3'
          : 'B4';
  return {
    id: `${groupPrefix}_${clampedSort}`,
    data: {
      ownerId: toSafeDocId(ownerId, 'user'),
      breakGroup,
      sortOrder: clampedSort,
      staffName: sanitizeBounded(entry.nama ?? '', BLUEPRINT_LIMITS.staffNameMax).toUpperCase(),
      shiftCode: sanitizeBounded(entry.shift ?? '', BLUEPRINT_LIMITS.shiftCodeMax).toUpperCase(),
      timeOut: sanitizeBounded(entry.out ?? '', BLUEPRINT_LIMITS.timeMax),
      timeIn: sanitizeBounded(entry.in ?? '', BLUEPRINT_LIMITS.timeMax),
    },
  };
}
