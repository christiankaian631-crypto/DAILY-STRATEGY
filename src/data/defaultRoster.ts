import type { RosterRow, RosterSheet, RosterSummary } from '../types/roster';

export const DEFAULT_DATE_LABEL = 'Monday, December 14, 2026';
export const DEFAULT_ISO_DATE = '2026-12-14';
export const DEFAULT_OUTLET_NAME = 'JUSTUS STEAK HOUSE CIBUBUR';

export const LEGACY_STORAGE_KEY = 'justus_mps';
export const ARCHIVE_STORAGE_KEY = 'justus_mps_archive_v1';

const RAW_DEFAULT_ROWS: [string, string, string][] = [
  ['MOBILE', 'PAK ANGGA', 'M74'],
  ['GREETER', 'TALIA', 'M85'],
  ['*BACK UP GREETER', 'NIRMALA', 'M10'],
  ['*CASHIER', 'WULAN', 'M96'],
  ['*BACK UP CASHIER', 'ANAR', 'M74'],
  ['*CHECKER FOOD', 'RIZAL', 'M85'],
  ['*ASST CHECKER', 'RAFFI', 'M74'],
  ['*CHECKER BEVERAGE', 'RAFFI', 'M74'],
  ['SECTION', 'SECTION A VIP', ''],
  ['*RESTAURANT CAPTAIN', 'PAK RUDI', 'M74'],
  ['*SECTION A (TABLE 12 - 17)', 'ALDO', 'M74'],
  ['*SECTION A (TABLE VIP 1- VIP 2)', '', ''],
  ['SECTION', 'SECTION B', ''],
  ['*RESTAURANT SUPERVISOR', 'PAK RUDI', 'M74'],
  ['*RESTAURANT CAPTAIN', '', ''],
  ['SECTION B (TABLE 1 - 7)', 'ALIF', 'M85'],
  ['SECTION B (TABLE 08 - 11 )', 'ANARIYAH', 'M96'],
  ['SECTION', 'SECTION C', ''],
  ['*RESTAURANT CAPTAIN', 'PAK TENDI', 'M85'],
  ['*SECTION C (TABLE 20 - 23 )', 'EPRIL', 'M74'],
  ['*SECTION C (TABLE 24 - 27)', '', ''],
  ['EMPTY', '', ''],
  ['EMPTY', '', ''],
  ['RUNNER BEVERAGE', 'ALL TEAM', ''],
  ['*BACK AREA', 'ALL TEAM', ''],
  ['RUNNER FOOD', 'ALL TEAM', ''],
  ['SECTION', 'OFF', ''],
  ['LEADER', 'PAK RIDWAN', 'OFF'],
  ['GREETER', 'ZULFA', 'OFF'],
  ['CASHIER', 'PUTRI', 'OFF'],
  ['SERVICE', 'KAHVI', 'OFF'],
  ['EMPTY', '', ''],
];

export function createRowId(prefix = 'row'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

export function tuplesToRows(tuples: [string, string, string][]): RosterRow[] {
  return tuples.map((row, index) => {
    const col0 = (row[0] ?? '').toUpperCase();
    const col1 = (row[1] ?? '').toUpperCase();
    const col2 = (row[2] ?? '').toUpperCase();

    if (col0 === 'SECTION') {
      return {
        id: `row_${index}_${col1.replace(/\s+/g, '_').toLowerCase() || 'sec'}`,
        type: 'section',
        position: 'SECTION',
        staffName: col1,
        shiftCode: '',
      };
    }

    if (col0 === 'EMPTY') {
      return {
        id: `row_${index}_empty`,
        type: 'empty',
        position: '',
        staffName: '',
        shiftCode: '',
      };
    }

    return {
      id: `row_${index}_${col0.replace(/[^a-zA-Z0-9]/g, '').toLowerCase() || 'role'}`,
      type: 'role',
      position: col0,
      staffName: col1,
      shiftCode: col2,
    };
  });
}

export function rowsToTuples(rows: RosterRow[]): [string, string, string][] {
  return rows.map((row) => {
    if (row.type === 'section') {
      return ['SECTION', row.staffName.toUpperCase(), ''];
    }
    if (row.type === 'empty') {
      return ['EMPTY', '', ''];
    }
    return [
      row.position.toUpperCase(),
      row.staffName.toUpperCase(),
      row.shiftCode.toUpperCase(),
    ];
  });
}

export function createDefaultSheet(): RosterSheet {
  return {
    id: DEFAULT_ISO_DATE,
    dateLabel: DEFAULT_DATE_LABEL,
    isoDate: DEFAULT_ISO_DATE,
    outletName: DEFAULT_OUTLET_NAME,
    rows: tuplesToRows(RAW_DEFAULT_ROWS),
    updatedAt: new Date().toISOString(),
  };
}

export function formatIsoToEnglishDate(isoDate: string): string {
  if (!isoDate) return DEFAULT_DATE_LABEL;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return DEFAULT_DATE_LABEL;
  const [year, month, day] = parts;
  const dateObj = new Date(Date.UTC(year, month - 1, day));
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(dateObj);
}

export function getNextIsoDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '2026-12-15';
  const [year, month, day] = parts;
  const dateObj = new Date(Date.UTC(year, month - 1, day + 1));
  return dateObj.toISOString().slice(0, 10);
}

export function computeRosterSummary(rows: RosterRow[]): RosterSummary {
  let currentSection = 'OPENING / FLOOR';
  let inOffSection = false;

  let activeSlots = 0;
  let filledSlots = 0;
  const vacantRows: { id: string; position: string; sectionName: string }[] = [];
  const offDutyStaff: { id: string; position: string; staffName: string }[] = [];
  const staffSet = new Set<string>();
  const shiftMap = new Map<string, string[]>();

  for (const row of rows) {
    if (row.type === 'section') {
      const title = row.staffName.trim().toUpperCase();
      currentSection = title || 'SECTION';
      inOffSection = title === 'OFF' || title.startsWith('OFF ');
      continue;
    }

    if (row.type === 'empty') {
      continue;
    }

    const pos = row.position.trim().toUpperCase();
    const staff = row.staffName.trim().toUpperCase();
    const shift = row.shiftCode.trim().toUpperCase();

    if (inOffSection) {
      if (staff) {
        offDutyStaff.push({
          id: row.id,
          position: pos || 'STAFF',
          staffName: staff,
        });
      }
      continue;
    }

    activeSlots += 1;
    if (staff) {
      filledSlots += 1;
      if (staff !== 'ALL TEAM') {
        staffSet.add(staff);
      }
    } else {
      vacantRows.push({
        id: row.id,
        position: pos || 'UNTITLED POSITION',
        sectionName: currentSection,
      });
    }

    if (shift) {
      const existing = shiftMap.get(shift) ?? [];
      existing.push(row.id);
      shiftMap.set(shift, existing);
    }
  }

  const shiftOrder = [
    'M74',
    'M85',
    'M96',
    'M10',
    'M1',
    'M12',
    'M13',
    'M14',
    'P',
    'OFF',
    '(P)',
    '(M2)',
    '(M3)',
    '(M10)',
  ];
  const shiftCounts = Array.from(shiftMap.entries())
    .map(([code, rowIds]) => ({ code, count: rowIds.length, rowIds }))
    .sort((a, b) => {
      const idxA = shiftOrder.indexOf(a.code);
      const idxB = shiftOrder.indexOf(b.code);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.code.localeCompare(b.code);
    });

  return {
    activeSlots,
    filledSlots,
    vacantRows,
    uniqueStaffCount: staffSet.size,
    offDutyStaff,
    shiftCounts,
  };
}
