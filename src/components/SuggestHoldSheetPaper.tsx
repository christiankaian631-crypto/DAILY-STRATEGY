import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { formatIndonesianDate } from '../data/defaultGuestSupply';
import {
  MENU_STATUS_SECTIONS,
  normalizeSuggestHoldValues,
} from '../data/defaultSuggestHold';
import type {
  MenuStatusCategory,
  RosterSheet,
  SuggestHoldValues,
} from '../types/roster';

interface SuggestHoldSheetPaperProps {
  activeSheet: RosterSheet;
  paperRef?: React.RefObject<HTMLDivElement | null>;
  values?: SuggestHoldValues;
  searchQuery: string;
  selectedCategory: MenuStatusCategory | null;
  onSwitchIsoDate: (isoDate: string) => void;
  onUpdateDateLabel: (value: string) => void;
  onUpdateRow: (
    category: MenuStatusCategory,
    index: number,
    value: string
  ) => void;
  onAddRow: (category: MenuStatusCategory) => void;
  onRemoveRow: (category: MenuStatusCategory, index: number) => void;
}

export const SuggestHoldSheetPaper: React.FC<SuggestHoldSheetPaperProps> = ({
  activeSheet,
  paperRef,
  values,
  searchQuery,
  selectedCategory,
  onSwitchIsoDate,
  onUpdateDateLabel,
  onUpdateRow,
  onAddRow,
  onRemoveRow,
}) => {
  const normalized = normalizeSuggestHoldValues(values);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const displayDateId =
    formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel;

  const visibleSections = MENU_STATUS_SECTIONS.filter(
    (section) => !selectedCategory || section.key === selectedCategory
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

          <h2 className="mt-2 text-[17px] font-extrabold tracking-[0.02em] text-white uppercase sm:text-[19px]">
            JUSTUS STEAK HOUSE CIBUBUR
          </h2>
          <h3 className="mt-0.5 text-[17px] font-extrabold tracking-[0.02em] text-white uppercase sm:text-[19px]">
            SUGGEST - HOLD / LIMIT - SOLD OUT
          </h3>
        </div>

        {/* Date Bar */}
        <div className="border-b border-[#0A2A6B] bg-[#EAF0FF] px-3 py-2.5 text-center">
          <div className="mt-0.5 flex flex-col items-center gap-1">
            <input
              type="date"
              aria-label="Pilih tanggal Suggest Hold Sold Out"
              value={activeSheet.isoDate}
              onChange={(e) => {
                if (e.target.value) onSwitchIsoDate(e.target.value);
              }}
              className="no-print rounded border border-[#2563EB] bg-white px-2.5 py-1 font-mono text-xs font-bold text-[#0A2A6B] tabular-nums outline-none focus:border-[#0A2A6B]"
            />
            <div className="text-[15px] font-extrabold text-[#0A2A6B] sm:text-[16px]">
              {displayDateId}
            </div>
          </div>
        </div>

        {/* Menu Status Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse table-fixed">
            <colgroup>
              <col className="w-[46px]" />
              <col />
              <col className="no-print w-[88px]" />
            </colgroup>
            <tbody>
              {visibleSections.map((section) => {
                const items = normalized[section.key];
                const indexedRows = items
                  .map((item, idx) => ({ item, idx }))
                  .filter(({ item }) => {
                    if (!normalizedQuery) return true;
                    return item.toLowerCase().includes(normalizedQuery);
                  });

                return (
                  <React.Fragment key={section.key}>
                    <tr className="bg-[#0A2A6B]">
                      <td
                        colSpan={3}
                        className="border border-[#0A2A6B] px-2 py-2.5 text-center text-[18px] font-black tracking-[0.04em] text-white uppercase sm:text-[20px]"
                      >
                        {section.title}
                      </td>
                    </tr>
                    <tr className="bg-[#EAF0FF]">
                      <th className="border border-[#0A2A6B] px-1 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                        NO
                      </th>
                      <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                        ITEM / MENU
                      </th>
                      <th className="no-print border border-[#0A2A6B] px-1 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                        AKSI
                      </th>
                    </tr>

                    {indexedRows.length === 0 ? (
                      <tr>
                        <td
                          colSpan={3}
                          className="border border-[#0A2A6B] px-4 py-4 text-center text-xs font-medium text-[#1E4ED8]/75"
                        >
                          {normalizedQuery
                            ? `Tidak ada item cocok dengan "${searchQuery}" di ${section.title}.`
                            : `Belum ada baris di ${section.title}. Klik + ${section.addLabel}.`}
                        </td>
                      </tr>
                    ) : (
                      indexedRows.map(({ item, idx }) => (
                        <tr
                          key={`${section.key}-${idx}`}
                          className="bg-white hover:bg-[#EAF0FF]/45"
                        >
                          <td className="border border-[#0A2A6B] px-1 py-1.5 text-center font-mono text-[13px] font-bold text-[#0A2A6B] tabular-nums">
                            {idx + 1}
                          </td>
                          <td className="border border-[#0A2A6B] p-1 align-middle">
                            <input
                              type="text"
                              aria-label={`${section.title} baris ${idx + 1}`}
                              value={item}
                              maxLength={120}
                              placeholder="Ketik nama menu / item..."
                              onChange={(e) =>
                                onUpdateRow(section.key, idx, e.target.value)
                              }
                              className="w-full bg-transparent px-1.5 py-1 text-[13px] font-bold text-[#0A2A6B] uppercase placeholder:text-[12px] placeholder:font-medium placeholder:normal-case placeholder:text-[#2563EB]/35 outline-none focus:bg-[#EAF0FF]"
                            />
                          </td>
                          <td className="no-print border border-[#0A2A6B] p-1 text-center align-middle">
                            <button
                              type="button"
                              aria-label={`Hapus baris ${idx + 1} di ${section.title}`}
                              onClick={() => onRemoveRow(section.key, idx)}
                              className="inline-flex min-h-[32px] items-center justify-center gap-1 rounded border border-[#2563EB]/40 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0A2A6B] transition-colors hover:border-[#DC2626] hover:bg-red-50 hover:text-[#DC2626] whitespace-nowrap"
                            >
                              <Trash2 className="h-3 w-3" />
                              Hapus
                            </button>
                          </td>
                        </tr>
                      ))
                    )}

                    <tr className="no-print bg-[#EAF0FF] hover:bg-[#DBE6FF]">
                      <td colSpan={3} className="border border-[#0A2A6B] p-0">
                        <button
                          type="button"
                          onClick={() => onAddRow(section.key)}
                          className="flex min-h-[38px] w-full items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#0A2A6B] transition-colors"
                        >
                          <Plus className="h-3.5 w-3.5 text-[#1E4ED8]" />
                          {section.addLabel}
                        </button>
                      </td>
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Navy Footer Date Bar */}
        <div className="border-t-2 border-[#0A2A6B] bg-[#0A2A6B] px-3 py-3 text-center text-white">
          <input
            type="text"
            aria-label="Tanggal Footer"
            value={displayDateId}
            onChange={(e) => onUpdateDateLabel(e.target.value)}
            className="w-full max-w-[420px] bg-transparent text-center text-[16px] font-black text-white outline-none focus:bg-white/15 sm:text-[18px]"
          />
        </div>

        {/* Screen-only Daily Info Note */}
        <div className="no-print border-t border-[#2563EB]/25 bg-[#EAF0FF]/70 px-4 py-2.5 text-center text-xs text-[#0A2A6B]/80">
          Template draft kosong · Klik kolom <strong className="font-semibold text-[#0A2A6B]">ITEM / MENU</strong> untuk isi · Info harian per tanggal (tidak terbawa dari sisa kemarin)
        </div>
      </div>
    </div>
  );
};
