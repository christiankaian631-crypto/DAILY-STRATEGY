import React from 'react';
import { Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  BREAK_GROUP_META,
  BREAK_GROUP_NAMES,
  computeAutoBreakFromRoster,
  formatBreakHeadDate,
  normalizeBreakSchemeValues,
} from '../data/defaultBreakScheme';
import type {
  BreakGroupName,
  BreakMode,
  BreakOverridesMap,
  BreakSchemeValues,
  RosterSheet,
} from '../types/roster';

interface BreakSheetPaperProps {
  activeSheet: RosterSheet;
  paperRef?: React.RefObject<HTMLDivElement | null>;
  mode: BreakMode;
  manualValues?: BreakSchemeValues;
  overrides?: BreakOverridesMap;
  searchQuery: string;
  selectedGroup: BreakGroupName | null;
  onChangeMode: (mode: BreakMode) => void;
  onSwitchIsoDate: (isoDate: string) => void;
  onUpdateManualField: (
    group: BreakGroupName,
    index: number,
    field: 'nama' | 'shift' | 'out' | 'in',
    value: string
  ) => void;
  onAddManualRow: (group: BreakGroupName) => void;
  onRemoveManualRow: (group: BreakGroupName, index: number) => void;
  onUpdateOverride: (
    staffName: string,
    field: 'out' | 'in' | 'breakGroup',
    value: string
  ) => void;
  onClearSingleOverride: (staffName: string) => void;
}

export const BreakSheetPaper: React.FC<BreakSheetPaperProps> = ({
  activeSheet,
  paperRef,
  mode,
  manualValues,
  overrides,
  searchQuery,
  selectedGroup,
  onChangeMode,
  onSwitchIsoDate,
  onUpdateManualField,
  onAddManualRow,
  onRemoveManualRow,
  onUpdateOverride,
  onClearSingleOverride,
}) => {
  const isAuto = mode === 'auto';
  const activeValues = isAuto
    ? computeAutoBreakFromRoster(activeSheet.rows, overrides)
    : normalizeBreakSchemeValues(manualValues);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const displayHeadDate = formatBreakHeadDate(activeSheet.isoDate);

  const visibleGroups = BREAK_GROUP_NAMES.filter(
    (grp) => !selectedGroup || grp === selectedGroup
  );

  return (
    <div className="print-sheet-wrapper w-full">
      <div
        ref={paperRef}
        className="print-paper mx-auto w-full max-w-[780px] border-2 border-[#0A2A6B] bg-white shadow-[0_1px_4px_rgba(10,42,107,0.1)]"
      >
        {/* Sheet Header */}
        <div className="border-b-2 border-[#0A2A6B] bg-[linear-gradient(135deg,#0A2A6B_0%,#1E4ED8_55%,#2563EB_100%)] px-4 pt-4 pb-3 text-center text-white">
          <div className="inline-flex flex-col items-center">
            <div className="font-sans text-[44px] leading-none font-black tracking-[-0.03em] text-white sm:text-[50px]">
              JUST<span className="text-[#C9A227]">US</span>
            </div>
            <div className="mt-0.5 self-end pr-0.5 text-[10px] font-extrabold tracking-[0.42em] text-[#C9A227]">
              GROUP
            </div>
          </div>

          <h2 className="mt-2 text-[17px] font-extrabold tracking-[0.03em] text-white uppercase sm:text-[19px]">
            {isAuto ? 'SKEMA BREAK - AUTO DARI MAN POWER' : 'SKEMA BREAK'}
          </h2>
          <div className="mt-0.5 text-[14px] font-bold text-white/95 sm:text-[15px]">
            {displayHeadDate}
          </div>
        </div>

        {/* Date Picker & Mode Bar */}
        <div className="no-print border-b border-[#0A2A6B] bg-[#EAF0FF] px-3 py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <label
                htmlFor="break-iso-date"
                className="text-xs font-bold text-[#0A2A6B]"
              >
                Tanggal:
              </label>
              <input
                id="break-iso-date"
                type="date"
                aria-label="Pilih tanggal Skema Break"
                value={activeSheet.isoDate}
                onChange={(e) => {
                  if (e.target.value) onSwitchIsoDate(e.target.value);
                }}
                className="rounded border border-[#2563EB] bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#0A2A6B] tabular-nums outline-none focus:border-[#0A2A6B]"
              />
            </div>

            <div className="inline-flex rounded-md border border-[#2563EB] bg-white p-0.5">
              <button
                type="button"
                onClick={() => onChangeMode('auto')}
                className={`rounded px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  isAuto
                    ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
                    : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
                }`}
              >
                Auto Man Power
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('manual')}
                className={`rounded px-2.5 py-1 text-[11px] font-bold transition-colors whitespace-nowrap ${
                  !isAuto
                    ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
                    : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
                }`}
              >
                Manual
              </button>
            </div>
          </div>
        </div>

        {/* Break Groups Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse table-fixed">
            <colgroup>
              <col />
              <col className="w-[100px] sm:w-[114px]" />
              <col className="w-[100px] sm:w-[114px]" />
              <col className="no-print w-[108px]" />
            </colgroup>
            <tbody>
              {visibleGroups.map((group) => {
                const meta = BREAK_GROUP_META[group];
                const rows = activeValues[group];
                const indexedRows = rows
                  .map((entry, idx) => ({ entry, idx }))
                  .filter(({ entry }) => {
                    if (!normalizedQuery) return true;
                    return (
                      entry.nama.toLowerCase().includes(normalizedQuery) ||
                      entry.shift.toLowerCase().includes(normalizedQuery)
                    );
                  });

                return (
                  <React.Fragment key={group}>
                    {/* Navy Break Group Header */}
                    <tr className="bg-[#0A2A6B]">
                      <td
                        colSpan={4}
                        className="border-2 border-[#0A2A6B] px-2 py-2.5 text-center text-[18px] font-black tracking-[0.04em] text-white uppercase sm:text-[20px]"
                      >
                        {meta.label}
                      </td>
                    </tr>

                    {/* Column Subheaders */}
                    <tr className="bg-[#EAF0FF]">
                      <th className="border border-[#0A2A6B] px-2 py-1.5 text-center text-[12px] font-extrabold text-[#0A2A6B] uppercase">
                        NAMA
                      </th>
                      <th className="border border-[#0A2A6B] px-1 py-1.5 text-center text-[12px] font-extrabold text-[#0A2A6B] uppercase">
                        OUT
                      </th>
                      <th className="border border-[#0A2A6B] px-1 py-1.5 text-center text-[12px] font-extrabold text-[#0A2A6B] uppercase">
                        IN
                      </th>
                      <th className="no-print border border-[#0A2A6B] px-1 py-1.5 text-center text-[12px] font-extrabold text-[#0A2A6B] uppercase">
                        {isAuto ? 'PINDAH / AUTO' : 'AKSI'}
                      </th>
                    </tr>

                    {indexedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={4}
                          className="border border-[#0A2A6B] px-4 py-3 text-center text-xs font-medium text-[#1E4ED8]/75"
                        >
                          {normalizedQuery
                            ? `Tidak ada nama cocok dengan "${searchQuery}" di ${meta.label}.`
                            : '- Tidak ada -'}
                        </td>
                      </tr>
                    ) : (
                      indexedRows.map(({ entry, idx }) => {
                        return (
                          <tr
                            key={`${group}-${entry.nama || idx}-${idx}`}
                            className="bg-white hover:bg-[#EAF0FF]/45"
                          >
                            {/* NAMA + SHIFT */}
                            <td className="border border-[#0A2A6B] p-1 align-middle">
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  aria-label={`${meta.label} nama baris ${idx + 1}`}
                                  value={entry.nama}
                                  readOnly={isAuto}
                                  maxLength={80}
                                  placeholder="NAMA STAFF"
                                  onChange={(e) => {
                                    if (!isAuto) {
                                      onUpdateManualField(
                                        group,
                                        idx,
                                        'nama',
                                        e.target.value
                                      );
                                    }
                                  }}
                                  className={`min-w-0 flex-1 bg-transparent px-1.5 py-1 text-[13px] font-extrabold text-[#0A2A6B] uppercase placeholder:font-medium placeholder:text-[#2563EB]/35 outline-none focus:bg-[#EAF0FF] ${
                                    isAuto ? 'cursor-default' : ''
                                  }`}
                                />
                                <input
                                  type="text"
                                  aria-label={`${meta.label} shift baris ${idx + 1}`}
                                  value={entry.shift}
                                  readOnly={isAuto}
                                  maxLength={20}
                                  placeholder="M74"
                                  onChange={(e) => {
                                    if (!isAuto) {
                                      onUpdateManualField(
                                        group,
                                        idx,
                                        'shift',
                                        e.target.value
                                      );
                                    }
                                  }}
                                  className={`w-[58px] shrink-0 bg-transparent px-1 py-1 text-center font-mono text-[12px] font-bold text-[#1E4ED8] uppercase placeholder:font-medium placeholder:text-[#2563EB]/35 outline-none focus:bg-[#EAF0FF] ${
                                    isAuto ? 'cursor-default' : ''
                                  }`}
                                />
                              </div>
                            </td>

                            {/* OUT */}
                            <td className="border border-[#0A2A6B] p-1 text-center align-middle">
                              <input
                                type="time"
                                aria-label={`${meta.label} jam out ${entry.nama || idx + 1}`}
                                value={entry.out}
                                onChange={(e) => {
                                  if (isAuto) {
                                    onUpdateOverride(
                                      entry.nama,
                                      'out',
                                      e.target.value
                                    );
                                  } else {
                                    onUpdateManualField(
                                      group,
                                      idx,
                                      'out',
                                      e.target.value
                                    );
                                  }
                                }}
                                className={`w-full bg-transparent px-1 py-1 text-center font-mono text-[12px] font-bold tabular-nums outline-none focus:bg-[#EAF0FF] ${
                                  entry.isOverride
                                    ? 'text-[#2563EB]'
                                    : 'text-[#0A2A6B]'
                                }`}
                              />
                            </td>

                            {/* IN */}
                            <td className="border border-[#0A2A6B] p-1 text-center align-middle">
                              <input
                                type="time"
                                aria-label={`${meta.label} jam in ${entry.nama || idx + 1}`}
                                value={entry.in}
                                onChange={(e) => {
                                  if (isAuto) {
                                    onUpdateOverride(
                                      entry.nama,
                                      'in',
                                      e.target.value
                                    );
                                  } else {
                                    onUpdateManualField(
                                      group,
                                      idx,
                                      'in',
                                      e.target.value
                                    );
                                  }
                                }}
                                className={`w-full bg-transparent px-1 py-1 text-center font-mono text-[12px] font-bold tabular-nums outline-none focus:bg-[#EAF0FF] ${
                                  entry.isOverride
                                    ? 'text-[#2563EB]'
                                    : 'text-[#0A2A6B]'
                                }`}
                              />
                            </td>

                            {/* AKSI / OVERRIDE (Screen Only) */}
                            <td className="no-print border border-[#0A2A6B] p-1 text-center align-middle">
                              {isAuto ? (
                                <div className="flex items-center justify-center gap-1">
                                  <select
                                    aria-label={`Pindah grup break untuk ${entry.nama}`}
                                    value={group}
                                    onChange={(e) =>
                                      onUpdateOverride(
                                        entry.nama,
                                        'breakGroup',
                                        e.target.value
                                      )
                                    }
                                    className="h-[28px] w-[58px] rounded border border-[#2563EB] bg-white px-1 text-[10px] font-bold text-[#0A2A6B] outline-none"
                                  >
                                    {BREAK_GROUP_NAMES.map((g) => (
                                      <option key={g} value={g}>
                                        {g.replace('BREAK ', 'B')}
                                      </option>
                                    ))}
                                  </select>
                                  {entry.isOverride && (
                                    <button
                                      type="button"
                                      title="Kembalikan jam & grup ke aturan shift otomatis"
                                      onClick={() =>
                                        onClearSingleOverride(entry.nama)
                                      }
                                      className="inline-flex h-[28px] w-[28px] items-center justify-center rounded border border-[#2563EB]/50 bg-[#EAF0FF] text-[#1E4ED8] hover:bg-[#DBE6FF]"
                                    >
                                      <RotateCcw className="h-3 w-3" />
                                    </button>
                                  )}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  aria-label={`Hapus baris ${idx + 1} di ${meta.label}`}
                                  onClick={() => onRemoveManualRow(group, idx)}
                                  className="inline-flex min-h-[30px] items-center justify-center gap-1 rounded border border-[#2563EB]/40 bg-white px-2 py-1 text-[11px] font-semibold text-[#0A2A6B] transition-colors hover:border-[#DC2626] hover:bg-red-50 hover:text-[#DC2626] whitespace-nowrap"
                                >
                                  <Trash2 className="h-3 w-3" />
                                  Hapus
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    )}

                    {/* Screen-only Add Person Button per Group in Manual Mode */}
                    {!isAuto && (
                      <tr className="no-print bg-[#EAF0FF] hover:bg-[#DBE6FF]">
                        <td colSpan={4} className="border border-[#0A2A6B] p-0">
                          <button
                            type="button"
                            onClick={() => onAddManualRow(group)}
                            className="flex min-h-[36px] w-full items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-[#0A2A6B] transition-colors"
                          >
                            <Plus className="h-3.5 w-3.5 text-[#1E4ED8]" />
                            {meta.addLabel}
                          </button>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Navy Footer Banner */}
        <div className="border-t-2 border-[#0A2A6B] bg-[#0A2A6B] px-3 py-2.5 text-center text-[13px] font-extrabold tracking-[0.04em] text-white uppercase sm:text-[14px]">
          {isAuto
            ? 'JAM BREAK DIISI OLEH LEADER - AUTO DARI SHIFT'
            : 'JAM BREAK DIISI OLEH LEADER'}
        </div>

        {/* Screen-only Operational Footnote */}
        <div className="no-print border-t border-[#2563EB]/25 bg-[#EAF0FF]/70 px-4 py-2.5 text-center text-xs text-[#0A2A6B]/80">
          {isAuto
            ? 'Ubah Shift di Man Power untuk pindah otomatis, atau edit langsung jam OUT/IN & dropdown B1–B4 di atas untuk override manual.'
            : 'Mode Manual aktif · Klik Tambah Orang atau Isi Jam Otomatis di panel kanan.'}
        </div>
      </div>
    </div>
  );
};
