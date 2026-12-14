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
        className="print-paper mx-auto w-full max-w-[780px] border-2 border-black bg-white shadow-[0_1px_3px_rgba(0,0,0,0.06)]"
      >
        {/* Sheet Header */}
        <div className="border-b-2 border-black px-4 pt-4 pb-3 text-center">
          <div className="inline-flex flex-col items-center">
            <div className="font-sans text-[44px] leading-none font-black tracking-[-0.03em] text-black sm:text-[50px]">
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
              className="w-full bg-transparent text-center text-[17px] font-extrabold tracking-[0.02em] text-black uppercase outline-none focus:bg-[#FAF7EC] sm:text-[19px]"
            />
          </div>
          <h2 className="mt-0.5 text-[17px] font-extrabold tracking-[0.02em] text-black uppercase sm:text-[19px]">
            MAN POWER STRATEGY
          </h2>
        </div>

        {/* Date Row */}
        <div className="border-b border-black px-3 py-2.5 text-center">
          <input
            type="text"
            aria-label="Tanggal Strategi Man Power"
            value={sheet.dateLabel}
            onChange={(e) => onUpdateDateLabel(e.target.value)}
            className="w-full max-w-[420px] bg-transparent text-center text-[15px] font-extrabold text-black outline-none focus:bg-[#FAF7EC] sm:text-[16px]"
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
                        isHighlighted ? 'bg-[#FAF7EC]' : 'bg-white'
                      }`}
                    >
                      <td
                        colSpan={3}
                        className="border border-black px-2 py-2 text-center align-middle"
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
                          className="w-full bg-transparent text-center text-[13px] font-extrabold tracking-[0.04em] text-black uppercase outline-none focus:bg-[#FAF7EC]"
                        />
                      </td>
                      {editStructureMode && (
                        <td className="no-print border border-black bg-[#FAF9F6] px-1.5 py-1 text-center align-middle">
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
                      <td className="h-[28px] border border-black px-2 py-1 align-middle">
                        {editStructureMode && (
                          <span className="no-print block text-[11px] font-medium text-neutral-400">
                            Baris spasi
                          </span>
                        )}
                      </td>
                      <td className="h-[28px] border border-black px-2 py-1 align-middle" />
                      <td className="h-[28px] border border-black px-2 py-1 align-middle" />
                      {editStructureMode && (
                        <td className="no-print border border-black bg-[#FAF9F6] px-1.5 py-1 text-center align-middle">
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

                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      isHighlighted
                        ? 'bg-[#C9A227]/15'
                        : 'bg-white hover:bg-[#FAF9F5]'
                    }`}
                  >
                    <td className="border border-black px-2 py-2 align-middle">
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
                        className="w-full bg-transparent text-left text-[12.5px] font-bold text-black uppercase outline-none focus:bg-[#FAF7EC] sm:text-[13px]"
                      />
                    </td>
                    <td
                      className={`border border-black px-2 py-2 align-middle ${
                        isVacant ? 'bg-amber-50/40 print:bg-transparent' : ''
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
                        className="w-full bg-transparent text-center text-[12.5px] font-bold text-black uppercase placeholder:text-neutral-300 outline-none focus:bg-[#FAF7EC] print:placeholder:text-transparent sm:text-[13px]"
                      />
                    </td>
                    <td className="border border-black px-1.5 py-2 align-middle">
                      <select
                        aria-label={`Kode shift untuk ${row.position || `baris ${index + 1}`}`}
                        value={row.shiftCode.trim().toUpperCase()}
                        onChange={(e) =>
                          onUpdateRowField(row.id, 'shiftCode', e.target.value)
                        }
                        className="w-full cursor-pointer bg-transparent text-center font-mono text-[12px] font-bold text-black uppercase tabular-nums outline-none focus:bg-[#FAF7EC] sm:text-[13px]"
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
                      <td className="no-print border border-black bg-[#FAF9F6] px-1.5 py-1 text-center align-middle">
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
        <div className="no-print border-t border-neutral-200 bg-[#FAF9F6] px-4 py-2.5 text-center text-xs text-neutral-600">
          Shift baru: <strong className="font-semibold text-neutral-900">M74, M85, M96, M10, M1, M12, M13, M14, P, OFF</strong> · Pilih Shift di sini → Skema Break otomatis berubah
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
        className="flex h-7 w-6 items-center justify-center rounded text-neutral-600 transition-colors hover:bg-neutral-200 hover:text-black disabled:opacity-25"
      >
        <ArrowUp className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Pindah ke bawah"
        disabled={isLast}
        onClick={onMoveDown}
        className="flex h-7 w-6 items-center justify-center rounded text-neutral-600 transition-colors hover:bg-neutral-200 hover:text-black disabled:opacity-25"
      >
        <ArrowDown className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Tambah baris di bawah"
        onClick={onInsertAfter}
        className="flex h-7 w-6 items-center justify-center rounded text-neutral-600 transition-colors hover:bg-neutral-200 hover:text-black"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        title="Hapus baris"
        onClick={onDelete}
        className="flex h-7 w-6 items-center justify-center rounded text-red-700 transition-colors hover:bg-red-50"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
