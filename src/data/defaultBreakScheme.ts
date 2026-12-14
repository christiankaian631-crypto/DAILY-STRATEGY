import type {
  BreakGroupName,
  BreakOverridesMap,
  BreakRowEntry,
  BreakSchemeValues,
  RosterRow,
} from '../types/roster';

export const BREAK_LEGACY_PREFIX = 'justus_break_';
export const BREAK_OVERRIDE_LEGACY_PREFIX = 'justus_break_override_';

export const BREAK_GROUP_NAMES: BreakGroupName[] = [
  'BREAK 1',
  'BREAK 2',
  'BREAK 3',
  'BREAK 4',
];

export const STANDARD_BREAK_TIMES: Record<
  BreakGroupName,
  { out: string; in: string }
> = {
  'BREAK 1': { out: '13:00', in: '14:00' },
  'BREAK 2': { out: '14:00', in: '15:00' },
  'BREAK 3': { out: '15:00', in: '16:00' },
  'BREAK 4': { out: '16:00', in: '17:00' },
};

export const DAFTAR_SHIFT = [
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
] as const;

export const SHIFT_TO_BREAK_RULE: Record<
  string,
  { breakGroup: BreakGroupName; out: string; in: string }
> = {
  M74: { breakGroup: 'BREAK 1', out: '13:00', in: '14:00' },
  M85: { breakGroup: 'BREAK 1', out: '13:00', in: '14:00' },
  M96: { breakGroup: 'BREAK 2', out: '14:00', in: '15:00' },
  M10: { breakGroup: 'BREAK 2', out: '14:00', in: '15:00' },
  M1: { breakGroup: 'BREAK 3', out: '15:00', in: '16:00' },
  M12: { breakGroup: 'BREAK 3', out: '15:00', in: '16:00' },
  M13: { breakGroup: 'BREAK 4', out: '16:00', in: '17:00' },
  M14: { breakGroup: 'BREAK 4', out: '16:00', in: '17:00' },
  P: { breakGroup: 'BREAK 1', out: '13:00', in: '14:00' },
  // Legacy shift code compatibility
  '(P)': { breakGroup: 'BREAK 1', out: '13:00', in: '14:00' },
  '(M2)': { breakGroup: 'BREAK 2', out: '14:00', in: '15:00' },
  '(M10)': { breakGroup: 'BREAK 2', out: '14:00', in: '15:00' },
  '(M3)': { breakGroup: 'BREAK 3', out: '15:00', in: '16:00' },
};

export const BREAK_GROUP_META: Record<
  BreakGroupName,
  { label: string; standardLabel: string; addLabel: string }
> = {
  'BREAK 1': {
    label: 'BREAK 1',
    standardLabel: '13:00 – 14:00',
    addLabel: 'Tambah Orang BREAK 1',
  },
  'BREAK 2': {
    label: 'BREAK 2',
    standardLabel: '14:00 – 15:00',
    addLabel: 'Tambah Orang BREAK 2',
  },
  'BREAK 3': {
    label: 'BREAK 3',
    standardLabel: '15:00 – 16:00',
    addLabel: 'Tambah Orang BREAK 3',
  },
  'BREAK 4': {
    label: 'BREAK 4',
    standardLabel: '16:00 – 17:00',
    addLabel: 'Tambah Orang BREAK 4',
  },
};

export function createDefaultBreakScheme(): BreakSchemeValues {
  return {
    'BREAK 1': [
      { nama: 'PAK ANGGA', shift: 'M74', out: '13:00', in: '14:00' },
      { nama: 'TALIA', shift: 'M85', out: '13:00', in: '14:00' },
      { nama: 'ANAR', shift: 'M74', out: '13:00', in: '14:00' },
      { nama: 'RIZAL', shift: 'M85', out: '13:00', in: '14:00' },
      { nama: 'RAFFI', shift: 'M74', out: '13:00', in: '14:00' },
      { nama: 'PAK RUDI', shift: 'M74', out: '13:00', in: '14:00' },
      { nama: 'ALDO', shift: 'M74', out: '13:00', in: '14:00' },
      { nama: 'ALIF', shift: 'M85', out: '13:00', in: '14:00' },
      { nama: 'PAK TENDI', shift: 'M85', out: '13:00', in: '14:00' },
      { nama: 'EPRIL', shift: 'M74', out: '13:00', in: '14:00' },
    ],
    'BREAK 2': [
      { nama: 'NIRMALA', shift: 'M10', out: '14:00', in: '15:00' },
      { nama: 'WULAN', shift: 'M96', out: '14:00', in: '15:00' },
      { nama: 'ANARIYAH', shift: 'M96', out: '14:00', in: '15:00' },
    ],
    'BREAK 3': [{ nama: '', shift: '', out: '', in: '' }],
    'BREAK 4': [{ nama: '', shift: '', out: '', in: '' }],
  };
}

export function createEmptyBreakScheme(): BreakSchemeValues {
  const defaults = createDefaultBreakScheme();
  return {
    'BREAK 1': defaults['BREAK 1'].map(() => ({
      nama: '',
      shift: '',
      out: '',
      in: '',
    })),
    'BREAK 2': defaults['BREAK 2'].map(() => ({
      nama: '',
      shift: '',
      out: '',
      in: '',
    })),
    'BREAK 3': defaults['BREAK 3'].map(() => ({
      nama: '',
      shift: '',
      out: '',
      in: '',
    })),
    'BREAK 4': defaults['BREAK 4'].map(() => ({
      nama: '',
      shift: '',
      out: '',
      in: '',
    })),
  };
}

export function normalizeBreakSchemeValues(
  values?: Partial<BreakSchemeValues>
): BreakSchemeValues {
  const defaults = createDefaultBreakScheme();
  if (!values) return defaults;

  const sanitizeRow = (row: Partial<BreakRowEntry> | undefined): BreakRowEntry => ({
    nama: String(row?.nama ?? '').toUpperCase(),
    shift: String(row?.shift ?? '').toUpperCase(),
    out: String(row?.out ?? ''),
    in: String(row?.in ?? ''),
  });

  const pickGroup = (group: BreakGroupName): BreakRowEntry[] => {
    const arr = values[group];
    if (!Array.isArray(arr) || arr.length === 0) {
      return defaults[group].map((r) => ({ ...r }));
    }
    return arr.map((r) => sanitizeRow(r));
  };

  return {
    'BREAK 1': pickGroup('BREAK 1'),
    'BREAK 2': pickGroup('BREAK 2'),
    'BREAK 3': pickGroup('BREAK 3'),
    'BREAK 4': pickGroup('BREAK 4'),
  };
}

const WEEKDAYS_EN = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatBreakHeadDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [year, month, day] = parts;
  const d = new Date(year, month - 1, day);
  if (Number.isNaN(d.getTime())) return isoDate;
  return `${WEEKDAYS_EN[d.getDay()]} / ${d.getDate()} ${MONTHS_EN[d.getMonth()]} ${d.getFullYear()}`;
}

export function hasAnyBreakData(values?: BreakSchemeValues): boolean {
  if (!values) return false;
  return BREAK_GROUP_NAMES.some((group) =>
    (values[group] ?? []).some(
      (r) =>
        r.nama.trim() !== '' ||
        r.shift.trim() !== '' ||
        r.out.trim() !== '' ||
        r.in.trim() !== ''
    )
  );
}

export interface BreakSummary {
  countsByGroup: Record<BreakGroupName, number>;
  totalStaffFilled: number;
  totalWithHours: number;
}

export function computeBreakSummary(values?: BreakSchemeValues): BreakSummary {
  const normalized = normalizeBreakSchemeValues(values);
  const countsByGroup: Record<BreakGroupName, number> = {
    'BREAK 1': 0,
    'BREAK 2': 0,
    'BREAK 3': 0,
    'BREAK 4': 0,
  };
  let totalStaffFilled = 0;
  let totalWithHours = 0;

  for (const group of BREAK_GROUP_NAMES) {
    for (const row of normalized[group]) {
      if (row.nama.trim() !== '') {
        countsByGroup[group] += 1;
        totalStaffFilled += 1;
      }
      if (row.nama.trim() !== '' && row.out.trim() !== '' && row.in.trim() !== '') {
        totalWithHours += 1;
      }
    }
  }

  return {
    countsByGroup,
    totalStaffFilled,
    totalWithHours,
  };
}

function escapeCsvCell(value: string): string {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function buildBreakCSV(
  isoDate: string,
  values?: BreakSchemeValues,
  emptyTemplate = false
): string {
  const normalized = normalizeBreakSchemeValues(values);
  const headDate = formatBreakHeadDate(isoDate);
  let csv = `JUSTUS STEAK HOUSE CIBUBUR - SKEMA BREAK (${headDate})\n`;
  csv += 'GROUP,NAMA,SHIFT,OUT,IN\n';

  for (const group of BREAK_GROUP_NAMES) {
    for (const row of normalized[group]) {
      const nama = emptyTemplate ? '' : row.nama;
      const shift = emptyTemplate ? '' : row.shift;
      const out = emptyTemplate ? '' : row.out;
      const timeIn = emptyTemplate ? '' : row.in;
      csv += `${escapeCsvCell(group)},${escapeCsvCell(nama)},${escapeCsvCell(shift)},${escapeCsvCell(out)},${escapeCsvCell(timeIn)}\n`;
    }
  }

  return csv;
}

export function computeAutoBreakFromRoster(
  rows: RosterRow[],
  overrides?: BreakOverridesMap
): BreakSchemeValues {
  const result: BreakSchemeValues = {
    'BREAK 1': [],
    'BREAK 2': [],
    'BREAK 3': [],
    'BREAK 4': [],
  };

  const seen = new Set<string>();
  let inOffSection = false;

  for (const row of rows) {
    if (row.type === 'section') {
      const title = row.staffName.trim().toUpperCase();
      inOffSection = title === 'OFF' || title.startsWith('OFF ');
      continue;
    }
    if (row.type === 'empty') continue;

    const pos = row.position.trim().toUpperCase();
    const nama = row.staffName.trim().toUpperCase();
    const shift = row.shiftCode.trim().toUpperCase();

    if (!nama || nama === 'ALL TEAM') continue;
    if (inOffSection || pos.includes('OFF') || shift === 'OFF') continue;

    const dedupeKey = `${nama}|${shift}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const ovr = overrides?.[nama];
    if (ovr) {
      result[ovr.breakGroup].push({
        nama,
        shift,
        out: ovr.out,
        in: ovr.in,
        isOverride: true,
      });
      continue;
    }

    if (!shift) continue;
    const rule = SHIFT_TO_BREAK_RULE[shift];
    if (!rule) continue;
    result[rule.breakGroup].push({
      nama,
      shift,
      out: rule.out,
      in: rule.in,
      isOverride: false,
    });
  }

  return result;
}

export function buildManPowerBreakCSV(
  dateLabel: string,
  rows: RosterRow[],
  overrides?: BreakOverridesMap,
  emptyTemplate = false
): string {
  if (emptyTemplate) {
    return [
      '"TEMPLATE KOSONG MAN POWER"',
      '"POSISI","NAMA","SHIFT"',
      '"","",""',
      '"","",""',
      '"","",""',
      '"","",""',
      '"","",""',
    ].join('\n');
  }

  let csv = `${escapeCsvCell(`MAN POWER - ${dateLabel}`)}\n`;
  csv += '"POSISI","NAMA","SHIFT","BREAK AUTO","JAM BREAK"\n';

  let inOffSection = false;
  for (const row of rows) {
    if (row.type === 'section') {
      const title = row.staffName.trim().toUpperCase();
      inOffSection = title === 'OFF' || title.startsWith('OFF ');
      continue;
    }
    if (row.type === 'empty') continue;

    const pos = row.position.trim().toUpperCase();
    const nama = row.staffName.trim().toUpperCase();
    const shift = row.shiftCode.trim().toUpperCase();

    if (inOffSection || pos.includes('OFF') || shift === 'OFF') {
      csv += `${escapeCsvCell(pos)},${escapeCsvCell(nama)},${escapeCsvCell(shift || 'OFF')},"OFF","-"\n`;
      continue;
    }

    const ovr = nama ? overrides?.[nama] : undefined;
    if (ovr) {
      csv += `${escapeCsvCell(pos)},${escapeCsvCell(nama)},${escapeCsvCell(shift)},${escapeCsvCell(`${ovr.breakGroup} (MANUAL)`)},${escapeCsvCell(`${ovr.out} - ${ovr.in}`)}\n`;
      continue;
    }

    const rule = shift ? SHIFT_TO_BREAK_RULE[shift] : undefined;
    const brkLabel = rule ? rule.breakGroup : '-';
    const jamLabel = rule ? `${rule.out} - ${rule.in}` : '-';
    csv += `${escapeCsvCell(pos)},${escapeCsvCell(nama)},${escapeCsvCell(shift)},${escapeCsvCell(brkLabel)},${escapeCsvCell(jamLabel)}\n`;
  }

  return csv;
}

export function buildBreakWhatsAppText(
  isoDate: string,
  values?: BreakSchemeValues,
  isAuto = false
): string {
  const normalized = normalizeBreakSchemeValues(values);
  const headDate = formatBreakHeadDate(isoDate);
  let text = `*JUSTUS STEAK HOUSE CIBUBUR*\n*${isAuto ? 'SKEMA BREAK AUTO' : 'SKEMA BREAK'}*\n${headDate}\n`;

  for (const group of BREAK_GROUP_NAMES) {
    const filled = (values ? values[group] ?? [] : normalized[group]).filter(
      (r) => r.nama.trim() || r.out.trim() || r.in.trim()
    );
    if (filled.length === 0) continue;

    text += `\n*${group}*\n`;
    for (const r of filled) {
      const shiftPart = r.shift.trim() ? ` ${r.shift.trim()}` : '';
      const timePart =
        r.out.trim() || r.in.trim()
          ? ` | OUT ${r.out.trim() || '-'} - IN ${r.in.trim() || '-'}`
          : '';
      text += `${r.nama.trim() || '-'}${shiftPart}${timePart}\n`;
    }
  }

  return text;
}
