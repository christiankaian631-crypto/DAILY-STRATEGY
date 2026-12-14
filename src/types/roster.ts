export type PrinterSize = '80' | '58' | 'A4';

export type RosterRowType = 'role' | 'section' | 'empty';

export interface RosterRow {
  id: string;
  type: RosterRowType;
  position: string;
  staffName: string;
  shiftCode: string;
}

export interface CommodityEntry {
  qty: string;
  r: string;
  f: string;
  t: string;
}

export type CommodityValuesMap = Record<string, CommodityEntry>;

export interface GuestSupplyEntry {
  awal: string;
  add: string;
  out: string;
  sisa: string;
}

export type GuestSupplyValuesMap = Record<string, GuestSupplyEntry>;

export type MenuStatusCategory = 'SUGGEST' | 'HOLD' | 'SOLD';

export type SuggestHoldValues = Record<MenuStatusCategory, string[]>;

export type BreakGroupName = 'BREAK 1' | 'BREAK 2' | 'BREAK 3' | 'BREAK 4';

export type BreakMode = 'auto' | 'manual';

export interface BreakRowEntry {
  nama: string;
  shift: string;
  out: string;
  in: string;
  isOverride?: boolean;
}

export type BreakSchemeValues = Record<BreakGroupName, BreakRowEntry[]>;

export interface BreakOverrideEntry {
  breakGroup: BreakGroupName;
  shift?: string;
  out: string;
  in: string;
}

export type BreakOverridesMap = Record<string, BreakOverrideEntry>;

export interface RosterSheet {
  id: string;
  dateLabel: string;
  isoDate: string;
  outletName: string;
  rows: RosterRow[];
  commodityValues?: CommodityValuesMap;
  guestSupplyValues?: GuestSupplyValuesMap;
  suggestHoldValues?: SuggestHoldValues;
  breakValues?: BreakSchemeValues;
  breakOverrides?: BreakOverridesMap;
  breakMode?: BreakMode;
  updatedAt: string;
}

export interface RosterSummary {
  activeSlots: number;
  filledSlots: number;
  vacantRows: { id: string; position: string; sectionName: string }[];
  uniqueStaffCount: number;
  offDutyStaff: { id: string; position: string; staffName: string }[];
  shiftCounts: { code: string; count: number; rowIds: string[] }[];
}

export interface CommodityItemDef {
  key: string;
  no: string;
  name: string;
  category: string;
}

export interface CommodityCategorySummary {
  category: string;
  itemCount: number;
  filledCount: number;
  totalQty: number;
  totalR: number;
  totalF: number;
  totalT: number;
}
