import React, { useState } from 'react';
import {
  Download,
  MessageSquare,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import {
  computeSuggestHoldSummary,
  MENU_STATUS_SECTIONS,
} from '../data/defaultSuggestHold';
import type {
  MenuStatusCategory,
  PrinterSize,
  RosterSheet,
  SuggestHoldValues,
} from '../types/roster';
import { DateArchiveBlock } from './DateArchiveBlock';
import { PrinterControlBlock, type SheetKind } from './PrinterControlBlock';

interface SuggestHoldSidebarProps {
  activeSheet: RosterSheet;
  savedSheets: RosterSheet[];
  values?: SuggestHoldValues;
  searchQuery: string;
  selectedCategory: MenuStatusCategory | null;
  printerSize: PrinterSize;
  exportingKind: SheetKind | null;
  onChangePrinterSize: (size: PrinterSize) => void;
  onDownloadPdf: (kind: SheetKind) => void;
  onPrintDirect: () => void;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: MenuStatusCategory | null) => void;
  onDownloadTemplate: () => void;
  onDownloadFilled: () => void;
  onCopyWhatsApp: () => void;
  onResetEmpty: () => void;
  onSwitchIsoDate: (isoDate: string) => void;
  onSelectSavedSheet: (sheetId: string) => void;
  onDuplicateNextDay: () => void;
  onDeleteSavedSheet: (sheetId: string) => void;
}

export const SuggestHoldSidebar: React.FC<SuggestHoldSidebarProps> = ({
  activeSheet,
  savedSheets,
  values,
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
  onCopyWhatsApp,
  onResetEmpty,
  onSwitchIsoDate,
  onSelectSavedSheet,
  onDuplicateNextDay,
  onDeleteSavedSheet,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const summary = computeSuggestHoldSummary(values);

  const countByCat: Record<MenuStatusCategory, number> = {
    SUGGEST: summary.suggestCount,
    HOLD: summary.holdCount,
    SOLD: summary.soldCount,
  };

  return (
    <aside className="no-print flex flex-col gap-5">
      <div className="rounded-xl border border-neutral-200 bg-white">
        {/* Section 1: Printer iWare & PDF */}
        <PrinterControlBlock
          printerSize={printerSize}
          exportingKind={exportingKind}
          activeKind="shs"
          onChangePrinterSize={onChangePrinterSize}
          onDownloadPdf={onDownloadPdf}
          onPrintDirect={onPrintDirect}
        />

        <hr className="border-neutral-200" />

        {/* Section 2: WhatsApp & CSV Exports */}
        <div className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-neutral-900">
            WhatsApp &amp; Ekspor CSV
          </h2>

          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={onCopyWhatsApp}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#1E40AF] whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4" />
              Copy ke WhatsApp
            </button>
            <button
              type="button"
              onClick={onDownloadFilled}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian (CSV)
            </button>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#C9A227] bg-[#FAF7EC] px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-[#F4ECCD] whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#8F6D0F]" />
              Download Template Kosong
            </button>
          </div>
        </div>

        <hr className="border-neutral-200" />

        {/* Section 3: Filter & Ringkasan Harian */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-neutral-900">
              Ringkasan &amp; Filter Menu
            </h2>
            <span className="font-mono text-xs font-semibold text-[#8F6D0F] tabular-nums">
              {summary.totalFilled} terisi
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              aria-label="Cari item Suggest Hold Sold Out"
              value={searchQuery}
              placeholder="Cari nama menu / item..."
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
              Semua
            </button>
            {MENU_STATUS_SECTIONS.map((sec) => {
              const active = selectedCategory === sec.key;
              return (
                <button
                  key={sec.key}
                  type="button"
                  onClick={() => onSelectCategory(active ? null : sec.key)}
                  className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-neutral-800 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </div>

          <ul className="mt-3 flex flex-col divide-y divide-neutral-100">
            {MENU_STATUS_SECTIONS.map((sec) => (
              <li
                key={sec.key}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="truncate text-xs font-semibold text-neutral-900">
                  {sec.title}
                </span>
                <span className="shrink-0 font-mono text-xs font-semibold text-neutral-600 tabular-nums">
                  {countByCat[sec.key]} item
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-neutral-100 pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Kosong
              </button>
            ) : (
              <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3">
                <p className="text-xs font-medium text-red-900">
                  Kosongkan semua Suggest, Hold / Limit, dan Sold Out untuk tanggal ini?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetEmpty();
                      setConfirmReset(false);
                    }}
                    className="min-h-[38px] flex-1 rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap"
                  >
                    Ya, Kosongkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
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
