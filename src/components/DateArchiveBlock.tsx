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
        <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
          Tanggal &amp; Jadwal Harian
        </h2>
        <span className="font-mono text-xs text-[#1E4ED8] tabular-nums">
          {savedSheets.length} tersimpan
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2.5">
        <label
          className="block text-xs font-medium text-[#0A2A6B]/75"
          htmlFor="iso-date-picker"
        >
          Pilih atau buat tanggal baru
        </label>
        <div className="relative">
          <Calendar className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#1E4ED8]" />
          <input
            id="iso-date-picker"
            type="date"
            value={activeSheet.isoDate}
            onChange={(e) => {
              if (e.target.value) onSwitchIsoDate(e.target.value);
            }}
            className="h-11 w-full rounded-lg border border-[#2563EB] bg-white pr-3 pl-9 font-mono text-sm font-medium text-[#0A2A6B] tabular-nums outline-none transition-colors focus:border-[#0A2A6B]"
          />
        </div>

        <button
          type="button"
          onClick={onDuplicateNextDay}
          className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB] bg-[#EAF0FF]/60 px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
        >
          <CopyPlus className="h-4 w-4 text-[#C9A227]" />
          Salin Roster ke Hari Berikutnya
        </button>
      </div>

      {savedSheets.length > 0 && (
        <div className="mt-4">
          <div className="text-xs font-medium text-[#0A2A6B]/70">
            Daftar tanggal tersimpan
          </div>
          <div className="mt-2 flex max-h-40 flex-col divide-y divide-[#EAF0FF] overflow-y-auto border-t border-b border-[#EAF0FF]">
            {savedSheets.map((item) => {
              const isActive = item.id === activeSheet.id;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between gap-2 py-2 ${
                    isActive ? 'bg-[#EAF0FF] px-2 -mx-2 rounded-md' : ''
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
                          ? 'font-bold text-[#0A2A6B]'
                          : 'font-medium text-[#0A2A6B]/80 hover:text-[#0A2A6B]'
                      }`}
                    >
                      {item.dateLabel}
                    </div>
                    <div className="font-mono text-[11px] text-[#1E4ED8]/80 tabular-nums">
                      {item.isoDate}
                    </div>
                  </button>
                  {savedSheets.length > 1 && (
                    <button
                      type="button"
                      title={`Hapus jadwal ${item.dateLabel}`}
                      onClick={() => onDeleteSavedSheet(item.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[#0A2A6B]/45 transition-colors hover:bg-red-50 hover:text-[#DC2626]"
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
