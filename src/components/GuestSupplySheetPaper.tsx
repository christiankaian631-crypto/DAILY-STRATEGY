import React from 'react';
import {
  buildRecapByItemAndDate,
  formatIndonesianDate,
  GUEST_SUPPLY_GROUPS,
} from '../data/defaultGuestSupply';
import type { GuestSupplyValuesMap, RosterSheet } from '../types/roster';

export type GuestSupplySubTab = 'input' | 'rekap';

interface GuestSupplySheetPaperProps {
  activeSheet: RosterSheet;
  savedSheets: RosterSheet[];
  subTab: GuestSupplySubTab;
  paperRef?: React.RefObject<HTMLDivElement | null>;
  values: GuestSupplyValuesMap;
  searchQuery: string;
  selectedCategory: string | null;
  onChangeSubTab: (tab: GuestSupplySubTab) => void;
  onSwitchIsoDate: (isoDate: string) => void;
  onUpdateDateLabel: (value: string) => void;
  onUpdateField: (
    itemKey: string,
    field: 'awal' | 'add' | 'sisa',
    value: string
  ) => void;
}

export const GuestSupplySheetPaper: React.FC<GuestSupplySheetPaperProps> = ({
  activeSheet,
  savedSheets,
  subTab,
  paperRef,
  values,
  searchQuery,
  selectedCategory,
  onChangeSubTab,
  onSwitchIsoDate,
  onUpdateDateLabel,
  onUpdateField,
}) => {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const displayDateId =
    formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel;

  const visibleGroups = GUEST_SUPPLY_GROUPS.filter(
    (group) => !selectedCategory || group.category === selectedCategory
  )
    .map((group) => ({
      category: group.category,
      items: group.items.filter((itemName) => {
        if (!normalizedQuery) return true;
        return (
          itemName.toLowerCase().includes(normalizedQuery) ||
          group.category.toLowerCase().includes(normalizedQuery)
        );
      }),
    }))
    .filter((group) => group.items.length > 0);

  const { datedSheets, rows: recapRows } = buildRecapByItemAndDate(savedSheets);
  const filteredRecapRows = recapRows.filter((row) => {
    if (selectedCategory && row.category !== selectedCategory) return false;
    if (!normalizedQuery) return true;
    return (
      row.itemName.toLowerCase().includes(normalizedQuery) ||
      row.category.toLowerCase().includes(normalizedQuery) ||
      row.dateFormatted.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="print-sheet-wrapper w-full">
      {/* Sub-Tabs: INPUT HARIAN vs REKAP PER TANGGAL */}
      <div className="no-print mx-auto mb-3 grid max-w-[780px] grid-cols-2 gap-1 rounded-lg border border-[#2563EB]/40 bg-white p-1">
        <button
          type="button"
          onClick={() => onChangeSubTab('input')}
          className={`min-h-[42px] rounded-md px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
            subTab === 'input'
              ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
              : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
          }`}
        >
          Input Harian
        </button>
        <button
          type="button"
          onClick={() => onChangeSubTab('rekap')}
          className={`min-h-[42px] rounded-md px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
            subTab === 'rekap'
              ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
              : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
          }`}
        >
          Rekap Per Tanggal ({datedSheets.length})
        </button>
      </div>

      {subTab === 'input' ? (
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
              GUEST SUPPLY &amp; STOCK HARIAN
            </h3>
          </div>

          {/* Date Row with ISO Picker + Indonesian Date Label */}
          <div className="border-b border-[#0A2A6B] bg-[#EAF0FF] px-3 py-2.5 text-center">
            <div className="text-[11px] font-medium text-[#1E4ED8]">
              PENGINPUTAN HARI / TANGGAL · SISA kemarin otomatis jadi AWAL hari ini
            </div>
            <div className="mt-1 flex flex-col items-center gap-1">
              <input
                type="date"
                aria-label="Pilih tanggal stock harian"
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

          {/* Stock Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse table-fixed">
              <colgroup>
                <col className="w-[46%]" />
                <col className="w-[13%]" />
                <col className="w-[13%]" />
                <col className="w-[14%]" />
                <col className="w-[14%]" />
              </colgroup>
              <thead>
                <tr className="bg-[#EAF0FF]">
                  <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                    NAMA BARANG
                  </th>
                  <th className="border border-[#0A2A6B] px-1 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                    AWAL
                  </th>
                  <th className="border border-[#0A2A6B] px-1 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                    ADD
                  </th>
                  <th className="border border-[#0A2A6B] px-1 py-1.5 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                    SISA
                    <span className="block text-[9px] font-medium text-[#1E4ED8]">
                      Hitung Fisik
                    </span>
                  </th>
                  <th className="border border-[#0A2A6B] px-1 py-1.5 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                    OUT
                    <span className="block text-[9px] font-medium text-[#1E4ED8]">
                      Auto
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visibleGroups.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="border border-[#0A2A6B] px-4 py-8 text-center text-xs font-medium text-[#1E4ED8]/75"
                    >
                      Tidak ada barang yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  visibleGroups.map((group) => (
                    <React.Fragment key={group.category}>
                      <tr className="bg-[#0A2A6B]">
                        <td
                          colSpan={5}
                          className="border border-[#0A2A6B] px-2 py-2 text-center text-[15px] font-extrabold tracking-[0.04em] text-white uppercase sm:text-[16px]"
                        >
                          {group.category}
                        </td>
                      </tr>
                      {group.items.map((itemName) => {
                        const key = `${group.category}|${itemName}`;
                        const entry = values[key] ?? {
                          awal: '',
                          add: '',
                          sisa: '',
                          out: '',
                        };
                        const isOutNegative =
                          entry.out !== '' && Number(entry.out) < 0;

                        return (
                          <tr key={key} className="bg-white hover:bg-[#EAF0FF]/45">
                            <td className="border border-[#0A2A6B] px-2 py-1.5 text-left align-middle">
                              <input
                                type="text"
                                readOnly
                                tabIndex={-1}
                                aria-label={itemName}
                                value={itemName}
                                className="w-full bg-transparent text-left text-[12px] font-bold text-[#0A2A6B] uppercase outline-none sm:text-[12.5px]"
                              />
                            </td>
                            <td className="border border-[#0A2A6B] p-0.5 align-middle">
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`AWAL ${itemName}`}
                                value={entry.awal}
                                placeholder="0"
                                onChange={(e) =>
                                  onUpdateField(key, 'awal', e.target.value)
                                }
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-[#0A2A6B] tabular-nums placeholder:text-[#2563EB]/30 outline-none focus:bg-[#EAF0FF]"
                              />
                            </td>
                            <td className="border border-[#0A2A6B] p-0.5 align-middle">
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`ADD ${itemName}`}
                                value={entry.add}
                                placeholder="0"
                                onChange={(e) =>
                                  onUpdateField(key, 'add', e.target.value)
                                }
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-[#0A2A6B] tabular-nums placeholder:text-[#2563EB]/30 outline-none focus:bg-[#EAF0FF]"
                              />
                            </td>
                            <td className="border border-[#0A2A6B] bg-[#FEF9C3] p-0.5 align-middle print:bg-[#FEF9C3]">
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`SISA Fisik ${itemName}`}
                                value={entry.sisa}
                                placeholder="Fisik"
                                onChange={(e) =>
                                  onUpdateField(key, 'sisa', e.target.value)
                                }
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-extrabold text-[#0A2A6B] tabular-nums placeholder:text-[10px] placeholder:font-semibold placeholder:text-[#0A2A6B]/45 outline-none focus:bg-[#FEF08A]"
                              />
                            </td>
                            <td className="border border-[#0A2A6B] bg-[#DCFCE7] p-0.5 align-middle print:bg-[#DCFCE7]">
                              <input
                                type="number"
                                readOnly
                                tabIndex={-1}
                                aria-label={`OUT Auto ${itemName}`}
                                value={entry.out}
                                placeholder="Auto"
                                className={`w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-extrabold tabular-nums placeholder:text-[10px] placeholder:font-semibold placeholder:text-[#0A2A6B]/45 outline-none ${
                                  isOutNegative ? 'text-[#DC2626]' : 'text-[#0A2A6B]'
                                }`}
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Synced Navy Footer Date Bar */}
          <div className="border-t-2 border-[#0A2A6B] bg-[#0A2A6B] px-3 py-3 text-center text-white">
            <input
              type="text"
              aria-label="Tanggal Footer"
              value={displayDateId}
              onChange={(e) => onUpdateDateLabel(e.target.value)}
              className="w-full max-w-[420px] bg-transparent text-center text-[16px] font-black text-white outline-none focus:bg-white/15 sm:text-[18px]"
            />
          </div>

          {/* Screen-only Formula Note */}
          <div className="no-print border-t border-[#2563EB]/25 bg-[#EAF0FF]/70 px-4 py-2.5 text-center text-xs text-[#0A2A6B]/80">
            Rumus: <strong className="font-semibold text-[#0A2A6B]">OUT = AWAL + ADD - SISA</strong> · Input: AWAL (otomatis dari SISA kemarin), ADD, SISA (hitung fisik) · OUT kehitung sendiri
          </div>
        </div>
      ) : (
        /* REKAP PER BARANG, PER TANGGAL - TANPA TOTAL GABUNGAN */
        <div
          ref={paperRef}
          className="print-paper mx-auto w-full max-w-[780px] border-2 border-[#0A2A6B] bg-white shadow-[0_1px_4px_rgba(10,42,107,0.1)]"
        >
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
              REKAPAN STOCK PER TANGGAL
            </h2>
            <h3 className="mt-0.5 text-[17px] font-extrabold tracking-[0.02em] text-white uppercase sm:text-[19px]">
              JUSTUS STEAK HOUSE CIBUBUR
            </h3>
          </div>

          <div className="p-3 sm:p-4">
            <p className="mb-2.5 text-xs font-medium text-[#0A2A6B]">
              Rekap per barang, per tanggal. Tidak ada total gabungan karena satuan barang beda-beda.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#0A2A6B] text-white">
                    <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[11px] font-extrabold">
                      TANGGAL
                    </th>
                    <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[11px] font-extrabold">
                      KATEGORI
                    </th>
                    <th className="border border-[#0A2A6B] px-2 py-2 text-left text-[11px] font-extrabold">
                      NAMA BARANG
                    </th>
                    <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[11px] font-extrabold">
                      AWAL
                    </th>
                    <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[11px] font-extrabold">
                      ADD
                    </th>
                    <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[11px] font-extrabold">
                      SISA
                    </th>
                    <th className="border border-[#0A2A6B] px-2 py-2 text-center text-[11px] font-extrabold">
                      OUT
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecapRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        className="border border-[#0A2A6B] px-4 py-8 text-center text-xs font-medium text-[#1E4ED8]/75"
                      >
                        Belum ada data.
                      </td>
                    </tr>
                  ) : (
                    filteredRecapRows.map((row) => (
                      <tr
                        key={`${row.sheetId}-${row.category}-${row.itemName}`}
                        className="bg-white hover:bg-[#EAF0FF]/45"
                      >
                        <td className="border border-[#0A2A6B] px-2 py-1.5 text-center text-[11px] font-semibold text-[#0A2A6B]">
                          {row.dateFormatted}
                        </td>
                        <td className="border border-[#0A2A6B] px-2 py-1.5 text-center text-[11px] font-bold text-[#0A2A6B]">
                          {row.category}
                        </td>
                        <td className="border border-[#0A2A6B] px-2 py-1.5 text-left text-[11.5px] font-bold text-[#0A2A6B]">
                          {row.itemName}
                        </td>
                        <td className="border border-[#0A2A6B] px-2 py-1.5 text-center font-mono text-[12px] font-semibold text-[#0A2A6B] tabular-nums">
                          {row.awal}
                        </td>
                        <td className="border border-[#0A2A6B] px-2 py-1.5 text-center font-mono text-[12px] font-semibold text-[#0A2A6B] tabular-nums">
                          {row.add}
                        </td>
                        <td className="border border-[#0A2A6B] bg-[#FEF9C3] px-2 py-1.5 text-center font-mono text-[12px] font-bold text-[#0A2A6B] tabular-nums">
                          {row.sisa}
                        </td>
                        <td
                          className={`border border-[#0A2A6B] bg-[#DCFCE7] px-2 py-1.5 text-center font-mono text-[12px] font-extrabold tabular-nums ${
                            row.out < 0 ? 'text-[#DC2626]' : 'text-[#0A2A6B]'
                          }`}
                        >
                          {row.out}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {datedSheets.length > 0 && (
              <div className="no-print mt-4 border-t border-[#EAF0FF] pt-3">
                <div className="text-xs text-[#0A2A6B]/80">
                  <strong className="font-semibold text-[#0A2A6B]">Cara baca:</strong>{' '}
                  Klik tanggal di bawah untuk membuka detail Input Harian hari tersebut.
                </div>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {datedSheets.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        onSwitchIsoDate(s.isoDate);
                        onChangeSubTab('input');
                      }}
                      className={`min-h-[38px] rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        s.id === activeSheet.id
                          ? 'border-[#0A2A6B] bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white'
                          : 'border-[#2563EB] bg-white text-[#0A2A6B] hover:bg-[#EAF0FF]'
                      }`}
                    >
                      {formatIndonesianDate(s.isoDate) || s.dateLabel}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
