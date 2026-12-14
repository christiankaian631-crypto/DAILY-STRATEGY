import React, { useState } from 'react';
import {
  Clock,
  Download,
  MessageSquare,
  RotateCcw,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  BREAK_GROUP_META,
  BREAK_GROUP_NAMES,
  computeAutoBreakFromRoster,
  computeBreakSummary,
} from '../data/defaultBreakScheme';
import type {
  BreakGroupName,
  BreakMode,
  BreakOverridesMap,
  BreakSchemeValues,
  PrinterSize,
  RosterSheet,
} from '../types/roster';
import { DateArchiveBlock } from './DateArchiveBlock';
import { PrinterControlBlock, type SheetKind } from './PrinterControlBlock';

interface BreakSidebarProps {
  activeSheet: RosterSheet;
  savedSheets: RosterSheet[];
  mode: BreakMode;
  manualValues?: BreakSchemeValues;
  overrides?: BreakOverridesMap;
  searchQuery: string;
  selectedGroup: BreakGroupName | null;
  printerSize: PrinterSize;
  exportingKind: SheetKind | null;
  onChangePrinterSize: (size: PrinterSize) => void;
  onDownloadPdf: (kind: SheetKind) => void;
  onPrintDirect: () => void;
  onSearchChange: (value: string) => void;
  onSelectGroup: (group: BreakGroupName | null) => void;
  onChangeMode: (mode: BreakMode) => void;
  onOpenManPower: () => void;
  onAutoFillTimes: () => void;
  onClearAllOverrides: () => void;
  onCopyWhatsApp: () => void;
  onDownloadFilled: () => void;
  onDownloadManPowerBreakCsv: () => void;
  onDownloadTemplate: () => void;
  onResetEmpty: () => void;
  onResetDefault: () => void;
  onSwitchIsoDate: (isoDate: string) => void;
  onSelectSavedSheet: (sheetId: string) => void;
  onDuplicateNextDay: () => void;
  onDeleteSavedSheet: (sheetId: string) => void;
}

export const BreakSidebar: React.FC<BreakSidebarProps> = ({
  activeSheet,
  savedSheets,
  mode,
  manualValues,
  overrides,
  searchQuery,
  selectedGroup,
  printerSize,
  exportingKind,
  onChangePrinterSize,
  onDownloadPdf,
  onPrintDirect,
  onSearchChange,
  onSelectGroup,
  onChangeMode,
  onOpenManPower,
  onAutoFillTimes,
  onClearAllOverrides,
  onCopyWhatsApp,
  onDownloadFilled,
  onDownloadManPowerBreakCsv,
  onDownloadTemplate,
  onResetEmpty,
  onResetDefault,
  onSwitchIsoDate,
  onSelectSavedSheet,
  onDuplicateNextDay,
  onDeleteSavedSheet,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const isAuto = mode === 'auto';
  const effectiveValues = isAuto
    ? computeAutoBreakFromRoster(activeSheet.rows, overrides)
    : manualValues;
  const summary = computeBreakSummary(effectiveValues);
  const overrideCount = Object.keys(overrides ?? {}).length;

  return (
    <aside className="no-print flex flex-col gap-5">
      <div className="rounded-xl border border-neutral-200 bg-white">
        {/* Section 1: Printer iWare & PDF */}
        <PrinterControlBlock
          printerSize={printerSize}
          exportingKind={exportingKind}
          activeKind="brk"
          onChangePrinterSize={onChangePrinterSize}
          onDownloadPdf={onDownloadPdf}
          onPrintDirect={onPrintDirect}
        />

        <hr className="border-neutral-200" />

        {/* Section 2: Mode Auto / Manual & Ekspor */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-neutral-900">
              Mode Break &amp; Ekspor
            </h2>
            <span className="font-mono text-[11px] font-semibold text-[#15803D]">
              {isAuto ? 'AUTO SHIFT' : 'MANUAL'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg bg-neutral-100 p-1">
            <button
              type="button"
              onClick={() => onChangeMode('auto')}
              className={`min-h-[36px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                isAuto
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-700 hover:text-neutral-950'
              }`}
            >
              Auto Man Power
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('manual')}
              className={`min-h-[36px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                !isAuto
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-700 hover:text-neutral-950'
              }`}
            >
              Manual
            </button>
          </div>

          <div className="mt-3 flex flex-col gap-2">
            {isAuto ? (
              <button
                type="button"
                onClick={onOpenManPower}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-black transition-colors hover:bg-[#B48F1E] whitespace-nowrap"
              >
                <Users className="h-4 w-4" />
                Edit Shift di Man Power
              </button>
            ) : (
              <button
                type="button"
                onClick={onAutoFillTimes}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-black transition-colors hover:bg-[#B48F1E] whitespace-nowrap"
              >
                <Clock className="h-4 w-4" />
                Isi Jam Otomatis
              </button>
            )}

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
              onClick={onDownloadManPowerBreakCsv}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian MP + Break
            </button>

            <button
              type="button"
              onClick={onDownloadFilled}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50/70 px-4 py-2 text-xs font-semibold text-emerald-900 transition-colors hover:bg-emerald-100 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian Break (CSV)
            </button>

            <button
              type="button"
              onClick={onDownloadTemplate}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#C9A227] bg-[#FAF7EC] px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-[#F4ECCD] whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#8F6D0F]" />
              Download Template Kosong
            </button>
          </div>
        </div>

        <hr className="border-neutral-200" />

        {/* Section 3: Ringkasan & Filter Break */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-neutral-900">
              Ringkasan &amp; Filter Break
            </h2>
            <span className="font-mono text-xs font-semibold text-[#8F6D0F] tabular-nums">
              {summary.totalStaffFilled} staff
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              aria-label="Cari nama staff di Skema Break"
              value={searchQuery}
              placeholder="Cari nama staff atau shift..."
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
              onClick={() => onSelectGroup(null)}
              className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedGroup === null
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              Semua
            </button>
            {BREAK_GROUP_NAMES.map((grp) => {
              const active = selectedGroup === grp;
              return (
                <button
                  key={grp}
                  type="button"
                  onClick={() => onSelectGroup(active ? null : grp)}
                  className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-neutral-800 text-white'
                      : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                  }`}
                >
                  {grp}
                </button>
              );
            })}
          </div>

          <ul className="mt-3 flex flex-col divide-y divide-neutral-100">
            {BREAK_GROUP_NAMES.map((grp) => {
              const meta = BREAK_GROUP_META[grp];
              return (
                <li
                  key={grp}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-neutral-900">
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] text-neutral-500 tabular-nums">
                      {meta.standardLabel}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-neutral-700 tabular-nums">
                    {summary.countsByGroup[grp]} orang
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-col gap-2 border-t border-neutral-100 pt-4">
            {isAuto ? (
              overrideCount > 0 ? (
                <button
                  type="button"
                  onClick={onClearAllOverrides}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-blue-300 bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-900 transition-colors hover:bg-blue-100 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset {overrideCount} Override ke Shift
                </button>
              ) : (
                <p className="text-center text-[11px] font-medium text-neutral-500">
                  Semua jam mengikuti shift Man Power secara otomatis.
                </p>
              )
            ) : (
              <>
                <button
                  type="button"
                  onClick={onResetDefault}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-[#FAF7EC] px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-[#F4ECCD] whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#8F6D0F]" />
                  Kembalikan Susunan Default
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950 whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Kosong
                  </button>
                ) : (
                  <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3">
                    <p className="text-xs font-medium text-red-900">
                      Kosongkan semua nama, shift, dan jam break manual untuk tanggal ini?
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
              </>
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
