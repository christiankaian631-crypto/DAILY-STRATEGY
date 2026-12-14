import React from 'react';
import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { DAFTAR_SHIFT } from '../data/defaultBreakScheme';
import type { RosterRow, RosterSheet } from '../types/roster';

interface RosterSheetPaperProps {
  sheet: RosterSheet;
  paperRef?: React.RefObject<HTMLDivElement | null>;
  editStructureMode: boolean;
  activeShiftFilter: string | null;
  focusedRowId: string | null;
  staffInputRefs: React.MutableRefObject<Record<string, HTMLInputElement | null>>;
  onUpdateDateLabel: (value: string) => void;
  onUpdateOutletName: (value: string) => void;
  onUpdateRowField: (
    rowId: string,
    field: 'position' | 'staffName' | 'shiftCode',
    value: string
  ) => void;
  onMoveRow: (rowId: string, direction: 'up' | 'down') => void;
  onRemoveRow: (rowId: string) => void;
  onInsertRowAfter: (rowId: string) => void;
}

export const RosterSheetPaper: React.FC<RosterSheetPaperProps> = ({
  sheet,
  paperRef,
  editStructureMode,
  activeShiftFilter,
  focusedRowId,
  staffInputRefs,
  onUpdateDateLabel,
  onUpdateOutletName,
  onUpdateRowField,
  onMoveRow,
  onRemoveRow,
  onInsertRowAfter,
}) => {
  const handleUppercaseBlur = (
    row: RosterRow,
    field: 'position' | 'staffName' | 'shiftCode',
    value: string
  ) => {
    const normalized = value.toUpperCase();
    if (normalized !== value) {
      onUpdateRowField(row.id, field, normalized);
    }
  };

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

          <div className="mt-2">
            <input
              type="text"
              aria-label="Nama Outlet"
              value={sheet.outletName}
              onChange={(e) => onUpdateOutletName(e.target.value)}
              onBlur={(e) => onUpdateOutletName(e.target.value.toUpperCase())}
              className="w-full bg-transparent text-center text-[17px] font-extrabold tracking-[0.02em] text-white uppercase outline-none focus:bg-white/15 sm:text-[19px]"
            />
          </div>
          <h2 className="mt-0.5 text-[17px] font-extrabold tracking-[0.02em] text-white uppercase sm:text-[19px]">
            MAN POWER STRATEGY
          </h2>
        </div>

        {/* Date Row */}
        <div className="print-dark-text border-b border-[#0A2A6B] bg-[#EAF0FF] px-3 py-2.5 text-center">
          <input
            type="text"
            aria-label="Tanggal Strategi Man Power"
            value={sheet.dateLabel}
            onChange={(e) => onUpdateDateLabel(e.target.value)}
            className="w-full max-w-[420px] bg-transparent text-center text-[15px] font-extrabold text-[#0A2A6B] outline-none focus:bg-white sm:text-[16px]"
          />
        </div>

        {/* Roster Grid */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse table-fixed">
            <colgroup>
              <col className="w-[44%]" />
              <col className="w-[42%]" />
              <col className="w-[14%]" />
              {editStructureMode && <col className="no-print w-[104px]" />}
            </colgroup>
            <tbody>
              {sheet.rows.map((row, index) => {
                const isFirst = index === 0;
                const isLast = index === sheet.rows.length - 1;
                const matchesShiftFilter =
                  activeShiftFilter !== null &&
                  row.type === 'role' &&
                  row.shiftCode.trim().toUpperCase() === activeShiftFilter;
                const isHighlighted = focusedRowId === row.id || matchesShiftFilter;

                if (row.type === 'section') {
                  return (
                    <tr
                      key={row.id}
                      className={`group transition-colors ${
                        isHighlighted ? 'bg-[#C9A227]/20' : 'bg-[#EAF0FF]'
                      }`}
                    >
                      <td
                        colSpan={3}
                        className="border border-[#0A2A6B] px-2 py-2 text-center align-middle"
                      >
                        <input
                          type="text"
                          aria-label={`Nama Seksi ${index + 1}`}
                          value={row.staffName}
                          onChange={(e) =>
                            onUpdateRowField(row.id, 'staffName', e.target.value)
                          }
                          onBlur={(e) =>
                            handleUppercaseBlur(row, 'staffName', e.target.value)
                          }
                          className="w-full bg-transparent text-center text-[13px] font-extrabold tracking-[0.04em] text-[#0A2A6B] uppercase outline-none focus:bg-white"
                        />
                      </td>
                      {editStructureMode && (
                        <td className="no-print border border-[#0A2A6B] bg-[#EAF0FF]/70 px-1.5 py-1 text-center align-middle">
                          <RowStructureActions
                            isFirst={isFirst}
                            isLast={isLast}
                            onMoveUp={() => onMoveRow(row.id, 'up')}
                            onMoveDown={() => onMoveRow(row.id, 'down')}
                            onInsertAfter={() => onInsertRowAfter(row.id)}
                            onDelete={() => onRemoveRow(row.id)}
                          />
                        </td>
                      )}
                    </tr>
                  );
                }

                if (row.type === 'empty') {
                  return (
                    <tr key={row.id} className="bg-white">
                      <td className="h-[28px] border border-[#0A2A6B] px-2 py-1 align-middle">
                        {editStructureMode && (
                          <span className="no-print block text-[11px] font-medium text-[#1E4ED8]/60">
                            Baris spasi
                          </span>
                        )}
                      </td>
                      <td className="h-[28px] border border-[#0A2A6B] px-2 py-1 align-middle" />
                      <td className="h-[28px] border border-[#0A2A6B] px-2 py-1 align-middle" />
                      {editStructureMode && (
                        <td className="no-print border border-[#0A2A6B] bg-[#EAF0FF]/60 px-1.5 py-1 text-center align-middle">
                          <RowStructureActions
                            isFirst={isFirst}
                            isLast={isLast}
                            onMoveUp={() => onMoveRow(row.id, 'up')}
                            onMoveDown={() => onMoveRow(row.id, 'down')}
                            onInsertAfter={() => onInsertRowAfter(row.id)}
                            onDelete={() => onRemoveRow(row.id)}
                          />
                        </td>
                      )}
                    </tr>
                  );
                }

                const isVacant = row.staffName.trim() === '';
                const isOffShift = row.shiftCode.trim().toUpperCase() === 'OFF';

                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      isHighlighted
                        ? 'bg-[#C9A227]/15'
                        : 'bg-white hover:bg-[#EAF0FF]/45'
                    }`}
                  >
                    <td className="border border-[#0A2A6B] px-2 py-2 align-middle">
                      <input
                        type="text"
                        aria-label={`Posisi baris ${index + 1}`}
                        value={row.position}
                        onChange={(e) =>
                          onUpdateRowField(row.id, 'position', e.target.value)
                        }
                        onBlur={(e) =>
                          handleUppercaseBlur(row, 'position', e.target.value)
                        }
                        className="w-full bg-transparent text-left text-[12.5px] font-bold text-[#0A2A6B] uppercase outline-none focus:bg-[#EAF0FF] sm:text-[13px]"
                      />
                    </td>
                    <td
                      className={`border border-[#0A2A6B] px-2 py-2 align-middle ${
                        isVacant ? 'bg-[#FEF9C3]/45 print:bg-transparent' : ''
                      }`}
                    >
                      <input
                        ref={(el) => {
                          staffInputRefs.current[row.id] = el;
                        }}
                        type="text"
                        aria-label={`Nama kru untuk ${row.position || `baris ${index + 1}`}`}
                        value={row.staffName}
                        placeholder="—"
                        onChange={(e) =>
                          onUpdateRowField(row.id, 'staffName', e.target.value)
                        }
                        onBlur={(e) =>
                          handleUppercaseBlur(row, 'staffName', e.target.value)
                        }
                        className="w-full bg-transparent text-center text-[12.5px] font-bold text-[#0A2A6B] uppercase placeholder:text-[#2563EB]/30 outline-none focus:bg-[#EAF0FF] print:placeholder:text-transparent sm:text-[13px]"
                      />
                    </td>
                    <td className="border border-[#0A2A6B] px-1.5 py-2 align-middle">
                      <select
                        aria-label={`Kode shift untuk ${row.position || `baris ${index + 1}`}`}
                        value={row.shiftCode.trim().toUpperCase()}
                        onChange={(e) =>
                          onUpdateRowField(row.id, 'shiftCode', e.target.value)
                        }
                        className={`w-full cursor-pointer bg-transparent text-center font-mono text-[12px] font-extrabold uppercase tabular-nums outline-none focus:bg-[#EAF0FF] sm:text-[13px] ${
                          isOffShift ? 'text-[#DC2626]' : 'text-[#0A2A6B]'
                        }`}
                      >
                        <option value="">-</option>
                        {DAFTAR_SHIFT.map((code) => (
                          <option key={code} value={code}>
                            {code}
                          </option>
                        ))}
                        {row.shiftCode.trim() &&
                          !(DAFTAR_SHIFT as readonly string[]).includes(
                            row.shiftCode.trim().toUpperCase()
                          ) && (
                            <option value={row.shiftCode.trim().toUpperCase()}>
                              {row.shiftCode.trim().toUpperCase()}
                            </option>
                          )}
                      </select>
                    </td>
                    {editStructureMode && (
                      <td className="no-print border border-[#0A2A6B] bg-[#EAF0FF]/60 px-1.5 py-1 text-center align-middle">
                        <RowStructureActions
                          isFirst={isFirst}
                          isLast={isLast}
                          onMoveUp={() => onMoveRow(row.id, 'up')}
                          onMoveDown={() => onMoveRow(row.id, 'down')}
                          onInsertAfter={() => onInsertRowAfter(row.id)}
                          onDelete={() => onRemoveRow(row.id)}
                        />
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Sheet screen note */}
        <div className="no-print border-t border-[#2563EB]/25 bg-[#EAF0FF]/70 px-4 py-2.5 text-center text-xs text-[#0A2A6B]/80">
          Shift baru: <strong className="font-semibold text-[#0A2A6B]">M74, M85, M96, M10, M1, M12, M13, M14, P, OFF</strong> · Pilih Shift di sini → Skema Break otomatis berubah
        </div>
      </div>
    </div>
  );
};

interface RowStructureActionsProps {
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onInsertAfter: () => void;
  onDelete: () => void;
}

const RowStructureActions: React.FC<RowStructureActionsProps> = ({
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
  onInsertAfter,
  onDelete,
}) => {
  return (
    <div className="flex items-center justify-center gap-0.5">
      <button
        type="button"
        title="Pindah ke atas"
        disabled={isFirst}
        onClick={onMoveUp}
        className="flex h-7 w-6 items-center justify-center rounded text-[#0A2A6B]/75 transition-colors hover:bg-[#EAF0FF] hover:text-[#0A2A6B] disabled:opacity-25"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Pindah ke bawah"
        disabled={isLast}
        onClick={onMoveDown}
        className="flex h-7 w-6 items-center justify-center rounded text-[#0A2A6B]/75 transition-colors hover:bg-[#EAF0FF] hover:text-[#0A2A6B] disabled:opacity-25"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Tambah baris di bawah"
        onClick={onInsertAfter}
        className="flex h-7 w-6 items-center justify-center rounded text-[#0A2A6B]/75 transition-colors hover:bg-[#EAF0FF] hover:text-[#0A2A6B]"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Hapus baris"
        onClick={onDelete}
        className="flex h-7 w-6 items-center justify-center rounded text-[#DC2626] transition-colors hover:bg-red-50"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
