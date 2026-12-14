import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Download,
  History,
  MessageSquare,
  RotateCcw,
  Search,
  Table2,
  X,
} from 'lucide-react';
import {
  computeGuestSupplySummary,
  GUEST_SUPPLY_CATEGORIES,
} from '../data/defaultGuestSupply';
import type {
  GuestSupplyValuesMap,
  PrinterSize,
  RosterSheet,
} from '../types/roster';
import { DateArchiveBlock } from './DateArchiveBlock';
import { PrinterControlBlock, type SheetKind } from './PrinterControlBlock';

interface GuestSupplySidebarProps {
  activeSheet: RosterSheet;
  savedSheets: RosterSheet[];
  values: GuestSupplyValuesMap;
  searchQuery: string;
  selectedCategory: string | null;
  printerSize: PrinterSize;
  exportingKind: SheetKind | null;
  onChangePrinterSize: (size: PrinterSize) => void;
  onDownloadPdf: (kind: SheetKind) => void;
  onPrintDirect: () => void;
  onSearchChange: (value: string) => void;
  onSelectCategory: (category: string | null) => void;
  onPrevDay: () => void;
  onNextDay: () => void;
  onCarryOverFromPrev: () => void;
  onDownloadRecap: () => void;
  onCopyWhatsApp: () => void;
  onDownloadTemplate: () => void;
  onDownloadFilled: () => void;
  onResetDay: () => void;
  onSwitchIsoDate: (isoDate: string) => void;
  onSelectSavedSheet: (sheetId: string) => void;
  onDuplicateNextDay: () => void;
  onDeleteSavedSheet: (sheetId: string) => void;
}

const SHORT_CATEGORY_LABELS: Record<string, string> = {
  'GUEST SUPPLY': 'Guest Supply',
  'NON COMMODITY': 'Non Commodity',
  PARSTOCK: 'Parstock',
  USAGE: 'Usage',
};

export const GuestSupplySidebar: React.FC<GuestSupplySidebarProps> = ({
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
  onPrevDay,
  onNextDay,
  onCarryOverFromPrev,
  onDownloadRecap,
  onCopyWhatsApp,
  onDownloadTemplate,
  onDownloadFilled,
  onResetDay,
  onSwitchIsoDate,
  onSelectSavedSheet,
  onDuplicateNextDay,
  onDeleteSavedSheet,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  const summary = computeGuestSupplySummary(values);

  return (
    <aside className="no-print flex flex-col gap-5">
      <div className="rounded-xl border border-[#2563EB]/30 bg-white shadow-xs">
        {/* Section 0: Continuous Day Stepper & Carry-Over */}
        <div className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
            Navigasi Hari Berlanjut
          </h2>
          <p className="mt-1 text-xs text-[#0A2A6B]/70">
            SISA hari sebelumnya otomatis menjadi AWAL hari berikutnya.
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onPrevDay}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Hari Sebelumnya
            </button>
            <button
              type="button"
              onClick={onNextDay}
              className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
            >
              Hari Berikutnya
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={onCarryOverFromPrev}
            className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB] bg-[#EAF0FF]/60 px-3 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
          >
            <History className="h-3.5 w-3.5 text-[#C9A227]" />
            Ambil AWAL dari SISA Kemarin
          </button>
        </div>

        <hr className="border-[#EAF0FF]" />

        {/* Section 1: Printer iWare & PDF */}
        <PrinterControlBlock
          printerSize={printerSize}
          exportingKind={exportingKind}
          activeKind="stock"
          onChangePrinterSize={onChangePrinterSize}
          onDownloadPdf={onDownloadPdf}
          onPrintDirect={onPrintDirect}
        />

        <hr className="border-[#EAF0FF]" />

        {/* Section 2: Rekap, WhatsApp & CSV Exports */}
        <div className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
            Rekap, WhatsApp &amp; CSV
          </h2>

          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={onDownloadRecap}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap"
            >
              <Table2 className="h-4 w-4" />
              Download Rekap Per Tanggal (CSV)
            </button>
            <button
              type="button"
              onClick={onDownloadFilled}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian Harian (CSV)
            </button>
            <button
              type="button"
              onClick={onDownloadTemplate}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B48F1E] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Template Kosong
            </button>
            <button
              type="button"
              onClick={onCopyWhatsApp}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
            >
              <MessageSquare className="h-4 w-4 text-[#1E4ED8]" />
              Copy ke WhatsApp
            </button>
          </div>
        </div>

        <hr className="border-[#EAF0FF]" />

        {/* Section 3: Search & Category Filter */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
              Cari &amp; Filter Barang
            </h2>
            <span className="font-mono text-xs font-semibold text-[#1E4ED8] tabular-nums">
              {summary.filledItems}/{summary.totalItems} item
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1E4ED8]" />
            <input
              type="text"
              aria-label="Cari barang guest supply"
              value={searchQuery}
              placeholder="Cari Box TA, Plastik, Tissue..."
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
              Semua ({summary.totalItems})
            </button>
            {GUEST_SUPPLY_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => onSelectCategory(active ? null : cat)}
                  className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#C9A227] text-white'
                      : 'bg-[#EAF0FF] text-[#0A2A6B] hover:bg-[#DBE6FF]'
                  }`}
                >
                  {SHORT_CATEGORY_LABELS[cat] ?? cat}
                </button>
              );
            })}
          </div>
        </div>

        <hr className="border-[#EAF0FF]" />

        {/* Section 4: Item Completion & Negative OUT Check (No Combined Unit Totals) */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
              Status Input Harian
            </h2>
            <span className="font-mono text-xs font-semibold text-[#1E4ED8] tabular-nums">
              {summary.filledItems}/{summary.totalItems} barang
            </span>
          </div>
          <p className="mt-1 text-[11px] text-[#0A2A6B]/70">
            Tanpa total gabungan karena satuan tiap barang berbeda (pcs, pack, box, roll).
          </p>

          {summary.negativeOutItems.length > 0 && (
            <div className="mt-3 rounded-lg border border-red-200 bg-red-50/70 p-3">
              <div className="flex items-center gap-1.5 text-xs font-bold text-red-900">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                <span>OUT minus ({summary.negativeOutItems.length} item)</span>
              </div>
              <p className="mt-0.5 text-[11px] text-red-800">
                SISA fisik melebihi AWAL + ADD. Periksa kembali input angka.
              </p>
              <ul className="mt-1.5 flex flex-col gap-1">
                {summary.negativeOutItems.slice(0, 4).map((item) => (
                  <li
                    key={item.key}
                    className="flex items-center justify-between text-[11px] text-red-900"
                  >
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="shrink-0 font-mono font-bold tabular-nums">
                      OUT {item.out}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ul className="mt-3 flex flex-col divide-y divide-[#EAF0FF]">
            {summary.categories.map((cat) => (
              <li
                key={cat.category}
                className="flex items-center justify-between gap-3 py-2"
              >
                <span className="truncate text-xs font-semibold text-[#0A2A6B]">
                  {SHORT_CATEGORY_LABELS[cat.category] ?? cat.category}
                </span>
                <span className="shrink-0 font-mono text-xs font-semibold text-[#1E4ED8] tabular-nums">
                  {cat.filledCount}/{cat.itemCount} terisi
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
                Reset Hari Ini
              </button>
            ) : (
              <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3">
                <p className="text-xs font-medium text-red-900">
                  Reset semua input Guest Supply &amp; Stock hari ini jadi kosong?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDay();
                      setConfirmReset(false);
                    }}
                    className="min-h-[38px] flex-1 rounded-md bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#B91C1C] whitespace-nowrap"
                  >
                    Ya, Reset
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

        {/* Section 5: Date & Daily Archive */}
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
