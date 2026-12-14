import type {
  CommodityCategorySummary,
  CommodityItemDef,
  CommodityValuesMap,
} from '../types/roster';

export const COMMODITY_LEGACY_KEY = 'justus_com';
export const DATE_LEGACY_KEY = 'justus_tgl';

const RAW_COMMODITY: [string, string][] = [
  ['CAT', 'PRIME STEAK SELECTION'],
  ['1', 'BLACK ANGUS TENDERLOIN'],
  ['2', 'BLACK ANGUS RIB EYE'],
  ['3', 'BLACK ANGUS STRIPLOIN'],
  ['4', 'PICANHA WAGYU MB5+'],
  ['5', 'TENDERLOIN WAGYU MB5+'],
  ['6', 'STRIPLOIN WAGYU MB5+'],
  ['7', 'RIB EYE WAGYU MB5+'],
  ['8', 'US SHORT RIBS GALBI 300'],
  ['9', 'DRY AGED RIB EYE'],
  ['10', 'COWBOYS STEAK'],
  ['11', 'AUSSIE RIB EYE 250'],
  ['CAT', 'SPECIALTY STEAK'],
  ['1', 'Tenderloin Meltique'],
  ['2', 'Sirloin Meltique'],
  ['3', 'Rib Eye Meltique'],
  ['4', 'Aussie Tenderloin 150'],
  ['5', 'Aussie Sirloin 150'],
  ['6', 'Aussie Tenderloin 250'],
  ['7', 'Aussie Sirloin 250'],
  ['8', 'AUSSIE LAMB 300'],
  ['9', 'American mix grill'],
  ['10', 'Salmon Slice : SIRLOIN'],
  ['11', 'Tenderloin Entrée'],
  ['12', 'Sirloin Entrée'],
  ['13', 'Rib Eye Entrée'],
  ['14', 'ENTREE COTE CDP'],
  ['15', 'Duck crispy'],
  ['16', 'Chicken Gomatane MK'],
  ['17', 'Roasted Chicken'],
  ['18', 'Smoked Chicken'],
  ['19', 'Salmon Slice'],
  ['20', 'Salmon Steak'],
  ['21', 'Salmon Belly'],
  ['22', 'BUNTUT'],
  ['23', 'IGA'],
  ['24', 'Beef Patty'],
  ['25', 'Meatball'],
  ['26', 'Beef Patty steak'],
  ['27', 'Bratwurst'],
  ['28', 'Tender lokal 150'],
  ['29', 'Brown Burger'],
  ['30', 'Sandwich'],
  ['31', 'Sate Tenderloin Maranggi'],
  ['CAT', 'BIG CUT US PRIME STEAK'],
  ['1', 'TOMAHAWK'],
  ['2', 'T-BONE 500'],
  ['3', 'T-BONE 1000'],
  ['CAT', 'DINNING EXPERIENCE'],
  ['1', 'FLORENTINE BUTTER CHICKEN'],
  ['2', 'SALTIMBOCA'],
];

export const COMMODITY_ITEMS: CommodityItemDef[] = (() => {
  const list: CommodityItemDef[] = [];
  let currentCat = '';
  for (const [col0, col1] of RAW_COMMODITY) {
    if (col0 === 'CAT') {
      currentCat = col1;
    } else {
      list.push({
        key: `${currentCat}|${col1}`,
        no: col0,
        name: col1,
        category: currentCat,
      });
    }
  }
  return list;
})();

export const COMMODITY_CATEGORIES: string[] = Array.from(
  new Set(COMMODITY_ITEMS.map((item) => item.category))
);

export function computeCommoditySummary(
  values: CommodityValuesMap
): {
  categories: CommodityCategorySummary[];
  totalItems: number;
  filledItems: number;
  grandTotalQty: number;
  grandTotalR: number;
  grandTotalF: number;
  grandTotalT: number;
} {
  const byCat = new Map<string, CommodityCategorySummary>();
  for (const cat of COMMODITY_CATEGORIES) {
    byCat.set(cat, {
      category: cat,
      itemCount: 0,
      filledCount: 0,
      totalQty: 0,
      totalR: 0,
      totalF: 0,
      totalT: 0,
    });
  }

  let filledItems = 0;
  let grandTotalQty = 0;
  let grandTotalR = 0;
  let grandTotalF = 0;
  let grandTotalT = 0;

  for (const item of COMMODITY_ITEMS) {
    const entry = values[item.key];
    const catSummary = byCat.get(item.category)!;
    catSummary.itemCount += 1;

    const qtyNum = Number(entry?.qty || 0) || 0;
    const rNum = Number(entry?.r || 0) || 0;
    const fNum = Number(entry?.f || 0) || 0;
    const tNum = Number(entry?.t || 0) || 0;

    const hasAnyValue =
      Boolean(entry?.qty?.trim()) ||
      Boolean(entry?.r?.trim()) ||
      Boolean(entry?.f?.trim()) ||
      Boolean(entry?.t?.trim());

    if (hasAnyValue) {
      filledItems += 1;
      catSummary.filledCount += 1;
    }

    catSummary.totalQty += qtyNum;
    catSummary.totalR += rNum;
    catSummary.totalF += fNum;
    catSummary.totalT += tNum;

    grandTotalQty += qtyNum;
    grandTotalR += rNum;
    grandTotalF += fNum;
    grandTotalT += tNum;
  }

  return {
    categories: Array.from(byCat.values()),
    totalItems: COMMODITY_ITEMS.length,
    filledItems,
    grandTotalQty,
    grandTotalR,
    grandTotalF,
    grandTotalT,
  };
}

export function buildCommodityCSV(
  dateLabel: string,
  values: CommodityValuesMap,
  isEmptyTemplate: boolean
): string {
  const rows: string[][] = [
    ['JUSTUS STEAK HOUSE CIBUBUR - COMMODITY'],
    ['Tanggal', dateLabel],
    [''],
    ['KATEGORI', 'NO', 'ITEM', 'QTY', 'R', 'F', 'T'],
  ];

  for (const item of COMMODITY_ITEMS) {
    const entry = values[item.key];
    if (isEmptyTemplate) {
      rows.push([item.category, item.no, item.name, '', '', '', '']);
    } else {
      rows.push([
        item.category,
        item.no,
        item.name,
        entry?.qty?.trim() ? entry.qty.trim() : '0',
        entry?.r?.trim() ?? '',
        entry?.f?.trim() ?? '',
        entry?.t?.trim() ?? '',
      ]);
    }
  }

  return rows
    .map((row) =>
      row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
    )
    .join('\n');
}

export function triggerCsvDownload(filename: string, csvContent: string): void {
  const blob = new Blob(['\ufeff' + csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
