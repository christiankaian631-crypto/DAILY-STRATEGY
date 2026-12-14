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
      <div className="rounded-xl border border-[#2563EB]/30 bg-white shadow-xs">
        {/* Section 1: Printer iWare & PDF */}
        <PrinterControlBlock
          printerSize={printerSize}
          exportingKind={exportingKind}
          activeKind="brk"
          onChangePrinterSize={onChangePrinterSize}
          onDownloadPdf={onDownloadPdf}
          onPrintDirect={onPrintDirect}
        />

        <hr className="border-[#EAF0FF]" />

        {/* Section 2: Mode Auto / Manual & Ekspor */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
              Mode Break &amp; Ekspor
            </h2>
            <span className="font-mono text-[11px] font-semibold text-[#15803D]">
              {isAuto ? 'AUTO SHIFT' : 'MANUAL'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-lg border border-[#2563EB]/30 bg-[#EAF0FF]/60 p-1">
            <button
              type="button"
              onClick={() => onChangeMode('auto')}
              className={`min-h-[36px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                isAuto
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
                  : 'text-[#0A2A6B] hover:bg-white'
              }`}
            >
              Auto Man Power
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('manual')}
              className={`min-h-[36px] rounded-md px-2 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                !isAuto
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
                  : 'text-[#0A2A6B] hover:bg-white'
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
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B48F1E] whitespace-nowrap"
              >
                <Users className="h-4 w-4" />
                Edit Shift di Man Power
              </button>
            ) : (
              <button
                type="button"
                onClick={onAutoFillTimes}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#B48F1E] whitespace-nowrap"
              >
                <Clock className="h-4 w-4" />
                Isi Jam Otomatis
              </button>
            )}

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
              onClick={onDownloadManPowerBreakCsv}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian MP + Break
            </button>

            <button
              type="button"
              onClick={onDownloadFilled}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50/70 px-4 py-2 text-xs font-semibold text-[#15803D] transition-colors hover:bg-emerald-100 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian Break (CSV)
            </button>

            <button
              type="button"
              onClick={onDownloadTemplate}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#C9A227]" />
              Download Template Kosong
            </button>
          </div>
        </div>

        <hr className="border-[#EAF0FF]" />

        {/* Section 3: Ringkasan & Filter Break */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
              Ringkasan &amp; Filter Break
            </h2>
            <span className="font-mono text-xs font-semibold text-[#1E4ED8] tabular-nums">
              {summary.totalStaffFilled} staff
            </span>
          </div>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1E4ED8]" />
            <input
              type="text"
              aria-label="Cari nama staff di Skema Break"
              value={searchQuery}
              placeholder="Cari nama staff atau shift..."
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
              onClick={() => onSelectGroup(null)}
              className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                selectedGroup === null
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
                  : 'bg-[#EAF0FF] text-[#0A2A6B] hover:bg-[#DBE6FF]'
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
                      ? 'bg-[#C9A227] text-white'
                      : 'bg-[#EAF0FF] text-[#0A2A6B] hover:bg-[#DBE6FF]'
                  }`}
                >
                  {grp}
                </button>
              );
            })}
          </div>

          <ul className="mt-3 flex flex-col divide-y divide-[#EAF0FF]">
            {BREAK_GROUP_NAMES.map((grp) => {
              const meta = BREAK_GROUP_META[grp];
              return (
                <li
                  key={grp}
                  className="flex items-center justify-between gap-3 py-2"
                >
                  <div className="min-w-0">
                    <span className="block truncate text-xs font-semibold text-[#0A2A6B]">
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] text-[#1E4ED8]/75 tabular-nums">
                      {meta.standardLabel}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-semibold text-[#0A2A6B] tabular-nums">
                    {summary.countsByGroup[grp]} orang
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#EAF0FF] pt-4">
            {isAuto ? (
              overrideCount > 0 ? (
                <button
                  type="button"
                  onClick={onClearAllOverrides}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB] bg-[#EAF0FF] px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#DBE6FF] whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#1E4ED8]" />
                  Reset {overrideCount} Override ke Shift
                </button>
              ) : (
                <p className="text-center text-[11px] font-medium text-[#1E4ED8]/75">
                  Semua jam mengikuti shift Man Power secara otomatis.
                </p>
              )
            ) : (
              <>
                <button
                  type="button"
                  onClick={onResetDefault}
                  className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB] bg-[#EAF0FF]/60 px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#C9A227]" />
                  Kembalikan Susunan Default
                </button>

                {!confirmReset ? (
                  <button
                    type="button"
                    onClick={() => setConfirmReset(true)}
                    className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB]/50 bg-white px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-[#1E4ED8]" />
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
              </>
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
