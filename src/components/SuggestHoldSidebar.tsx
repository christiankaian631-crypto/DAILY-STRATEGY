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
      <div className="rounded-xl border border-[#2563EB]/30 bg-white shadow-xs">
        {/* Section 1: Printer iWare & PDF */}
        <PrinterControlBlock
          printerSize={printerSize}
          exportingKind={exportingKind}
          activeKind="shs"
          onChangePrinterSize={onChangePrinterSize}
          onDownloadPdf={onDownloadPdf}
          onPrintDirect={onPrintDirect}
        />

        <hr className="border-[#EAF0FF]" />

        {/* Section 2: WhatsApp & CSV Exports */}
        <div className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
            WhatsApp &amp; Ekspor CSV
          </h2>

          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={onCopyWhatsApp}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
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
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B48F1E] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Template Kosong
            </button>
          </div>
        </div>

        <hr className="border-[#EAF0FF]" />

        {/* Section 3: Filter & Ringkasan Harian */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
              Ringkasan &amp; Filter Menu
            </h2>
            <span className="font-mono text-xs font-semibold text-[#1E4ED8] tabular-nums">
              {summary.totalFilled} terisi
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1E4ED8]" />
            <input
              type="text"
              aria-label="Cari item Suggest Hold Sold Out"
              value={searchQuery}
              placeholder="Cari nama menu / item..."
              onChange={(e) => onSearchChange(e.target.value)}
              className="h-11 w-full rounded-lg border border-[#2563EB] bg-white pr-9 pl-9 text-xs font-medium text-[#0A2A6B] placeholder:text-[#1E4ED8]/45 outline-none transition-colors focus:border-[#0A2A6B]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded text-[#1E4ED8]/60 hover:bg-[#EAF0FF] hover:text-[#0A2A6B]"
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
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
                  : 'bg-[#EAF0FF] text-[#0A2A6B] hover:bg-[#DBE6FF]'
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
                      ? 'bg-[#C9A227] text-white'
                      : 'bg-[#EAF0FF] text-[#0A2A6B] hover:bg-[#DBE6FF]'
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </div>

          <ul className="mt-3 flex flex-col divide-y divide-[#EAF0FF]">
            {MENU_STATUS_SECTIONS.map((sec) => (
              <li
                key={sec.key}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="truncate text-xs font-semibold text-[#0A2A6B]">
                  {sec.title}
                </span>
                <span className="shrink-0 font-mono text-xs font-semibold text-[#1E4ED8] tabular-nums">
                  {countByCat[sec.key]} item
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 border-t border-[#EAF0FF] pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB]/50 bg-white px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#1E4ED8]" />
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
                    className="min-h-[38px] flex-1 rounded-md bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap"
                  >
                    Ya, Kosongkan
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[38px] flex-1 rounded-md border border-[#2563EB]/40 bg-white px-3 py-1.5 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <hr className="border-[#EAF0FF]" />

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
