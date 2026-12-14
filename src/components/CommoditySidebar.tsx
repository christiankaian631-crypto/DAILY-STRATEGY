import React, { useState } from 'react';
import { Download, RotateCcw, Search, X } from 'lucide-react';
import {
  COMMODITY_CATEGORIES,
  computeCommoditySummary,
} from '../data/defaultCommodity';
import type {
  CommodityValuesMap,
  PrinterSize,
  RosterSheet,
} from '../types/roster';
import { DateArchiveBlock } from './DateArchiveBlock';
import { PrinterControlBlock, type SheetKind } from './PrinterControlBlock';

interface CommoditySidebarProps {
  activeSheet: RosterSheet;
  savedSheets: RosterSheet[];
  commodityValues: CommodityValuesMap;
  searchQuery: string;
  selectedCategory: string | null;
  printerSize: PrinterSize;
  exportingKind: SheetKind | null;
  onChangePrinterSize: (size: PrinterSize) => void;
  onDownloadPdf: (kind: SheetKind) => void;
  onPrintDirect: () => void;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: string | null) => void;
  onDownloadTemplate: () => void;
  onDownloadFilled: () => void;
  onClearCommodity: () => void;
  onSwitchIsoDate: (isoDate: string) => void;
  onSelectSavedSheet: (sheetId: string) => void;
  onDuplicateNextDay: () => void;
  onDeleteSavedSheet: (sheetId: string) => void;
}

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  'PRIME STEAK SELECTION': 'Prime Steak',
  'SPECIALTY STEAK': 'Specialty',
  'BIG CUT US PRIME STEAK': 'Big Cut',
  'DINNING EXPERIENCE': 'Dinning Exp',
};

export const CommoditySidebar: React.FC<CommoditySidebarProps> = ({
  activeSheet,
  savedSheets,
  commodityValues,
  searchQuery,
  selectedCategory,
  printerSize,
  exportingKind,
  onChangePrinterSize,
  onDownloadPdf,
  onPrintDirect,
  onSearchChange,
  onSelectCategory,
  onDownloadTemplate,
  onDownloadFilled,
  onClearCommodity,
  onSwitchIsoDate,
  onSelectSavedSheet,
  onDuplicateNextDay,
  onDeleteSavedSheet,
}) => {
  const [confirmClear, setConfirmClear] = useState(false);

  const summary = computeCommoditySummary(commodityValues);

  return (
    <aside className="no-print flex flex-col gap-5">
      <div className="rounded-xl border border-neutral-200 bg-white">
        {/* Section 0: Printer iWare & PDF */}
        <PrinterControlBlock
          printerSize={printerSize}
          exportingKind={exportingKind}
          activeKind="com"
          onChangePrinterSize={onChangePrinterSize}
          onDownloadPdf={onDownloadPdf}
          onPrintDirect={onPrintDirect}
        />

        <hr className="border-neutral-200" />

        {/* Section 1: CSV Exports */}
        <div className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-neutral-900">
            Ekspor CSV untuk Grup
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Format siap buka di Excel atau Google Sheets.
          </p>

          <div className="mt-3 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onDownloadFilled}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian QTY (CSV)
            </button>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#C9A227] bg-[#FAF7EC] px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-[#F4ECCD] whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#8F6D0F]" />
              Download Template Kosong
            </button>
          </div>
        </div>

        <hr className="border-neutral-200" />

        {/* Section 2: Search & Category Filter */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-neutral-900">
              Cari &amp; Filter Kategori
            </h2>
            <span className="font-mono text-xs font-semibold text-[#8F6D0F] tabular-nums">
              {summary.filledItems}/{summary.totalItems} item
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              aria-label="Cari item commodity"
              value={searchQuery}
              placeholder="Cari Wagyu, Salmon, Tomahawk..."
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-11 w-full rounded-lg border border-neutral-300 bg-white pr-9 pl-9 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 outline-none transition-colors focus:border-[#8F6D0F]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => onSelectCategory(null)}
              className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedCategory === null
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Semua ({summary.totalItems})
            </button>
            {COMMODITY_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(active ? null : cat)}
                  className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#C9A227] text-black'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {SHORT_CATEGORY_LABELS[cat] ?? cat}
                </button>
              );
            })}
          </div>
        </div>

        <hr className="border-neutral-200" />

        {/* Section 3: Live Stock Summary */}
        <div className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-neutral-900">
            Ringkasan Stok Harian
          </h2>

          <dl className="mt-3 grid grid-cols-4 gap-2 border-b border-neutral-100 pb-4">
            <div>
              <dt className="text-[11px] font-medium text-neutral-500">QTY</dt>
              <dd className="mt-0.5 font-mono text-base font-bold text-neutral-900 tabular-nums">
                {summary.grandTotalQty}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-neutral-500">Ready</dt>
              <dd className="mt-0.5 font-mono text-base font-bold text-neutral-900 tabular-nums">
                {summary.grandTotalR}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-neutral-500">Frozen</dt>
              <dd className="mt-0.5 font-mono text-base font-bold text-neutral-900 tabular-nums">
                {summary.grandTotalF}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-neutral-500">Total</dt>
              <dd className="mt-0.5 font-mono text-base font-bold text-neutral-900 tabular-nums">
                {summary.grandTotalT}
              </dd>
            </div>
          </dl>

          <ul className="mt-3 flex flex-col divide-y divide-neutral-100">
            {summary.categories.map((cat) => (
              <li
                key={cat.category}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-neutral-900">
                    {SHORT_CATEGORY_LABELS[cat.category] ?? cat.category}
                  </div>
                  <div className="font-mono text-[11px] text-neutral-500 tabular-nums">
                    {cat.filledCount}/{cat.itemCount} terisi
                  </div>
                </div>
                <div className="shrink-0 font-mono text-xs font-bold text-neutral-900 tabular-nums">
                  {cat.totalQty} QTY
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-neutral-100 pt-4">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Kosongkan Semua Isian QTY
              </button>
            ) : (
              <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3">
                <p className="text-xs font-medium text-red-900">
                  Hapus seluruh angka QTY, R, F, T pada tanggal ini?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClearCommodity();
                      setConfirmClear(false);
                    }}
                    className="min-h-[38px] flex-1 rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap"
                  >
                    Ya, Kosongkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="min-h-[38px] flex-1 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 whitespace-nowrap"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <hr className="border-neutral-200" />

        {/* Section 4: Date & Daily Archive */}
        <DateArchiveBlock
          activeSheet={activeSheet}
          savedSheets={savedSheets}
          onSwitchIsoDate={onSwitchIsoDate}
          onSelectSavedSheet={onSelectSavedSheet}
          onDuplicateNextDay={onDuplicateNextDay}
          onDeleteSavedSheet={onDeleteSavedSheet}
        />
      </div>
    </aside>
  );
};
