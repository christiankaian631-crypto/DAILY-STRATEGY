import React, { useState } from 'react';
import { Clock, Download, Plus, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type {
  PrinterSize,
  RosterRowType,
  RosterSheet,
  RosterSummary,
} from '../types/roster';
import { DateArchiveBlock } from './DateArchiveBlock';
import { PrinterControlBlock, type SheetKind } from './PrinterControlBlock';

interface RosterSidebarProps {
  activeSheet: RosterSheet;
  savedSheets: RosterSheet[];
  summary: RosterSummary;
  activeShiftFilter: string | null;
  editStructureMode: boolean;
  printerSize: PrinterSize;
  exportingKind: SheetKind | null;
  onChangePrinterSize: (size: PrinterSize) => void;
  onDownloadPdf: (kind: SheetKind) => void;
  onPrintDirect: () => void;
  onOpenBreakAuto: () => void;
  onDownloadManPowerCsv: () => void;
  onDownloadManPowerTemplate: () => void;
  onSelectShiftFilter: (code: string | null) => void;
  onToggleStructureMode: () => void;
  onSwitchIsoDate: (isoDate: string) => void;
  onSelectSavedSheet: (sheetId: string) => void;
  onDuplicateNextDay: () => void;
  onDeleteSavedSheet: (sheetId: string) => void;
  onAddRow: (type: RosterRowType) => void;
  onFocusRow: (rowId: string) => void;
  onResetDefault: () => void;
}

export const RosterSidebar: React.FC<RosterSidebarProps> = ({
  activeSheet,
  savedSheets,
  summary,
  activeShiftFilter,
  editStructureMode,
  printerSize,
  exportingKind,
  onChangePrinterSize,
  onDownloadPdf,
  onPrintDirect,
  onOpenBreakAuto,
  onDownloadManPowerCsv,
  onDownloadManPowerTemplate,
  onSelectShiftFilter,
  onToggleStructureMode,
  onSwitchIsoDate,
  onSelectSavedSheet,
  onDuplicateNextDay,
  onDeleteSavedSheet,
  onAddRow,
  onFocusRow,
  onResetDefault,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <aside className="no-print flex flex-col gap-5">
      <div className="rounded-xl border border-neutral-200 bg-white">
        {/* Section 0: Printer iWare & PDF */}
        <PrinterControlBlock
          printerSize={printerSize}
          exportingKind={exportingKind}
          activeKind="mp"
          onChangePrinterSize={onChangePrinterSize}
          onDownloadPdf={onDownloadPdf}
          onPrintDirect={onPrintDirect}
        />

        <hr className="border-neutral-200" />

        {/* Section 0b: Auto Break & Ekspor CSV */}
        <div className="p-5">
          <h2 className="text-sm font-bold tracking-tight text-neutral-900">
            Auto Break &amp; Ekspor CSV
          </h2>
          <div className="mt-3 flex flex-col gap-2">
            <button
              type="button"
              onClick={onOpenBreakAuto}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#C9A227] px-4 py-2 text-xs font-bold text-black transition-colors hover:bg-[#B48F1E] whitespace-nowrap"
            >
              <Clock className="h-4 w-4" />
              Lihat Skema Break (Auto)
            </button>
            <button
              type="button"
              onClick={onDownloadManPowerCsv}
              className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#166534] whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              Download Isian MP + Break
            </button>
            <button
              type="button"
              onClick={onDownloadManPowerTemplate}
              className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg border border-[#C9A227] bg-[#FAF7EC] px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-[#F4ECCD] whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-[#8F6D0F]" />
              Template Kosong Man Power
            </button>
          </div>
        </div>

        <hr className="border-neutral-200" />

        {/* Section 1: Date & Archive */}
        <DateArchiveBlock
          activeSheet={activeSheet}
          savedSheets={savedSheets}
          onSwitchIsoDate={onSwitchIsoDate}
          onSelectSavedSheet={onSelectSavedSheet}
          onDuplicateNextDay={onDuplicateNextDay}
          onDeleteSavedSheet={onDeleteSavedSheet}
        />

        <hr className="border-neutral-200" />

        {/* Section 2: Staffing & Shift Summary */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-bold tracking-tight text-neutral-900">
              Ringkasan Kehadiran
            </h2>
            <span className="font-mono text-xs font-semibold text-[#8F6D0F] tabular-nums">
              {summary.filledSlots}/{summary.activeSlots} posisi terisi
            </span>
          </div>

          <dl className="mt-3 grid grid-cols-3 gap-3 border-b border-neutral-100 pb-4">
            <div>
              <dt className="text-[11px] font-medium text-neutral-500">Posisi Aktif</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-neutral-900 tabular-nums">
                {summary.activeSlots}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-neutral-500">Kru Bertugas</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-neutral-900 tabular-nums">
                {summary.uniqueStaffCount}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-medium text-neutral-500">Kru Off</dt>
              <dd className="mt-0.5 font-mono text-lg font-bold text-neutral-900 tabular-nums">
                {summary.offDutyStaff.length}
              </dd>
            </div>
          </dl>

          {/* Shift Filter Controls */}
          <div className="mt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600">
                Sorot kode shift di tabel
              </span>
              {activeShiftFilter && (
                <button
                  type="button"
                  onClick={() => onSelectShiftFilter(null)}
                  className="text-xs font-semibold text-[#8F6D0F] hover:underline"
                >
                  Tampilkan semua
                </button>
              )}
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => onSelectShiftFilter(null)}
                className={`min-h-[36px] rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeShiftFilter === null
                    ? 'bg-neutral-900 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                Semua
              </button>
              {summary.shiftCounts.map((item) => {
                const isSelected = activeShiftFilter === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() =>
                      onSelectShiftFilter(isSelected ? null : item.code)
                    }
                    className={`min-h-[36px] rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#C9A227] text-black'
                        : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                    }`}
                  >
                    {item.code} · {item.count}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Vacant Positions */}
          <div className="mt-4 border-t border-neutral-100 pt-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-600">
                Posisi belum terisi
              </span>
              <span className="font-mono text-xs font-semibold text-neutral-500 tabular-nums">
                {summary.vacantRows.length}
              </span>
            </div>

            {summary.vacantRows.length === 0 ? (
              <p className="mt-2 text-xs text-neutral-500">
                Semua posisi aktif sudah memiliki nama petugas.
              </p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1.5">
                {summary.vacantRows.map((vacant) => (
                  <li key={vacant.id}>
                    <button
                      type="button"
                      onClick={() => onFocusRow(vacant.id)}
                      className="flex w-full items-center justify-between gap-2 rounded-lg border border-neutral-200 bg-[#FAF9F6] px-3 py-2 text-left transition-colors hover:border-[#C9A227] hover:bg-[#FAF7EC]"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold text-neutral-900">
                          {vacant.position}
                        </div>
                        <div className="truncate text-[11px] text-neutral-500">
                          {vacant.sectionName}
                        </div>
                      </div>
                      <span className="shrink-0 text-[11px] font-semibold text-[#8F6D0F]">
                        Isi
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <hr className="border-neutral-200" />

        {/* Section 3: Row Structure & Reset */}
        <div className="p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold tracking-tight text-neutral-900">
              Struktur Tabel
            </h2>
            <button
              type="button"
              onClick={onToggleStructureMode}
              className={`flex min-h-[36px] items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                editStructureMode
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-800 hover:bg-neutral-200'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              {editStructureMode ? 'Selesai Atur' : 'Atur Baris'}
            </button>
          </div>

          <div className="mt-3 grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => onAddRow('role')}
              className="flex min-h-[42px] items-center justify-center gap-1 rounded-lg border border-neutral-300 bg-white px-2 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Posisi
            </button>
            <button
              type="button"
              onClick={() => onAddRow('section')}
              className="flex min-h-[42px] items-center justify-center gap-1 rounded-lg border border-neutral-300 bg-white px-2 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Seksi
            </button>
            <button
              type="button"
              onClick={() => onAddRow('empty')}
              className="flex min-h-[42px] items-center justify-center gap-1 rounded-lg border border-neutral-300 bg-white px-2 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-50 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Spasi
            </button>
          </div>

          <div className="mt-4 border-t border-neutral-100 pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 hover:text-neutral-950 whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset ke 14 Des 2026
              </button>
            ) : (
              <div className="flex flex-col gap-2 rounded-lg border border-red-200 bg-red-50/70 p-3">
                <p className="text-xs font-medium text-red-900">
                  Kembalikan jadwal 14 Des 2026 ke susunan awal?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefault();
                      setConfirmReset(false);
                    }}
                    className="min-h-[38px] flex-1 rounded-md bg-red-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 whitespace-nowrap"
                  >
                    Ya, Reset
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
      </div>
    </aside>
  );
};
