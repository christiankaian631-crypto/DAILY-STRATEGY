import React from 'react';
import { Calendar, CopyPlus, Trash2 } from 'lucide-react';
import type { RosterSheet } from '../types/roster';

interface DateArchiveBlockProps {
  activeSheet: RosterSheet;
  savedSheets: RosterSheet[];
  onSwitchIsoDate: (isoDate: string) => void;
  onSelectSavedSheet: (sheetId: string) => void;
  onDuplicateNextDay: () => void;
  onDeleteSavedSheet: (sheetId: string) => void;
}

export const DateArchiveBlock: React.FC<DateArchiveBlockProps> = ({
  activeSheet,
  savedSheets,
  onSwitchIsoDate,
  onSelectSavedSheet,
  onDuplicateNextDay,
  onDeleteSavedSheet,
}) => {
  return (
    <div className="p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-bold tracking-tight text-neutral-900">
          Tanggal &amp; Jadwal Harian
        </h2>
        <span className="font-mono text-xs text-neutral-500 tabular-nums">
          {savedSheets.length} tersimpan
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2.5">
        <label
          className="block text-xs font-medium text-neutral-600"
          htmlFor="iso-date-picker"
        >
          Pilih atau buat tanggal baru
        </label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-500" />
          <input
            id="iso-date-picker"
            type="date"
            value={activeSheet.isoDate}
            onChange={(e) => {
              if (e.target.value) onSwitchIsoDate(e.target.value);
            }}
            className="h-11 w-full rounded-lg border border-neutral-300 bg-white pr-3 pl-9 font-mono text-sm font-medium text-neutral-900 tabular-nums outline-none transition-colors focus:border-[#8F6D0F]"
          />
        </div>

        <button
          type="button"
          onClick={onDuplicateNextDay}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-neutral-300 bg-[#FAF9F6] px-4 py-2 text-xs font-semibold text-neutral-900 transition-colors hover:bg-neutral-100 whitespace-nowrap"
        >
          <CopyPlus className="h-4 w-4 text-[#8F6D0F]" />
          Salin Roster ke Hari Berikutnya
        </button>
      </div>

      {savedSheets.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-medium text-neutral-500">
            Daftar tanggal tersimpan
          </div>
          <div className="mt-2 flex max-h-40 flex-col divide-y divide-neutral-100 overflow-y-auto border-t border-b border-neutral-100">
            {savedSheets.map((item) => {
              const isActive = item.id === activeSheet.id;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 py-2 ${
                    isActive ? 'bg-[#FAF7EC] px-2 -mx-2 rounded-md' : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectSavedSheet(item.id)}
                    className="min-w-0 flex-1 text-left"
                  >
                    <div
                      className={`truncate text-xs ${
                        isActive
                          ? 'font-bold text-neutral-900'
                          : 'font-medium text-neutral-700 hover:text-neutral-900'
                      }`}
                    >
                      {item.dateLabel}
                    </div>
                    <div className="font-mono text-[11px] text-neutral-500 tabular-nums">
                      {item.isoDate}
                    </div>
                  </button>
                  {savedSheets.length > 1 && (
                    <button
                      type="button"
                      title={`Hapus jadwal ${item.dateLabel}`}
                      onClick={() => onDeleteSavedSheet(item.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-neutral-400 transition-colors hover:bg-red-50 hover:text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
