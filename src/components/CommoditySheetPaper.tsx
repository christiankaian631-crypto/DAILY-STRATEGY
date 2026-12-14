import React from 'react';
import { COMMODITY_CATEGORIES, COMMODITY_ITEMS } from '../data/defaultCommodity';
import type { CommodityValuesMap } from '../types/roster';

interface CommoditySheetPaperProps {
  dateLabel: string;
  paperRef?: React.RefObject<HTMLDivElement | null>;
  commodityValues: CommodityValuesMap;
  searchQuery: string;
  selectedCategory: string | null;
  onUpdateDateLabel: (value: string) => void;
  onUpdateCommodityField: (
    itemKey: string,
    field: 'qty' | 'r' | 'f' | 't',
    value: string
  ) => void;
}

export const CommoditySheetPaper: React.FC<CommoditySheetPaperProps> = ({
  dateLabel,
  paperRef,
  commodityValues,
  searchQuery,
  selectedCategory,
  onUpdateDateLabel,
  onUpdateCommodityField,
}) => {
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const categoriesToShow = selectedCategory
    ? COMMODITY_CATEGORIES.filter((c) => c === selectedCategory)
    : COMMODITY_CATEGORIES;

  const visibleSections = categoriesToShow
    .map((category) => {
      const items = COMMODITY_ITEMS.filter((item) => {
        if (item.category !== category) return false;
        if (!normalizedQuery) return true;
        return (
          item.name.toLowerCase().includes(normalizedQuery) ||
          item.category.toLowerCase().includes(normalizedQuery) ||
          item.no.toLowerCase() === normalizedQuery
        );
      });
      return { category, items };
    })
    .filter((section) => section.items.length > 0);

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
            SH CIBUBUR - COMMODITY
          </h2>
          <h3 className="mt-0.5 text-[17px] font-extrabold tracking-[0.02em] text-white uppercase sm:text-[19px]">
            PRIME SELECTION &amp; STOCK QTY
          </h3>
        </div>

        {/* Date Row */}
        <div className="print-dark-text border-b border-[#0A2A6B] bg-[#EAF0FF] px-3 py-2.5 text-center">
          <input
            type="text"
            aria-label="Tanggal Commodity Stock"
            value={dateLabel}
            onChange={(e) => onUpdateDateLabel(e.target.value)}
            className="w-full max-w-[420px] bg-transparent text-center text-[15px] font-extrabold text-[#0A2A6B] outline-none focus:bg-white sm:text-[16px]"
          />
        </div>

        {/* Commodity Stock Table */}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse table-fixed">
            <colgroup>
              <col className="w-[44px]" />
              <col />
              <col className="w-[74px]" />
              <col className="w-[52px]" />
              <col className="w-[52px]" />
              <col className="w-[52px]" />
            </colgroup>
            <thead>
              <tr className="bg-[#EAF0FF]">
                <th className="border border-[#0A2A6B] px-1.5 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                  NO
                </th>
                <th className="border border-[#0A2A6B] px-2 py-2 text-left text-[12px] font-extrabold text-[#0A2A6B]">
                  ITEM
                </th>
                <th className="border border-[#0A2A6B] px-1.5 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                  QTY
                </th>
                <th className="border border-[#0A2A6B] px-1.5 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                  R
                </th>
                <th className="border border-[#0A2A6B] px-1.5 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                  F
                </th>
                <th className="border border-[#0A2A6B] px-1.5 py-2 text-center text-[12px] font-extrabold text-[#0A2A6B]">
                  T
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleSections.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="border border-[#0A2A6B] px-4 py-8 text-center text-xs font-medium text-[#1E4ED8]/75"
                  >
                    Tidak ada item commodity yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                visibleSections.map((section) => (
                  <React.Fragment key={section.category}>
                    <tr className="bg-[#0A2A6B]">
                      <td
                        colSpan={6}
                        className="border border-[#0A2A6B] px-2 py-2 text-center text-[13px] font-extrabold tracking-[0.04em] text-white uppercase"
                      >
                        {section.category}
                      </td>
                    </tr>
                    {section.items.map((item) => {
                      const entry = commodityValues[item.key] ?? {
                        qty: '',
                        r: '',
                        f: '',
                        t: '',
                      };
                      return (
                        <React.Fragment key={item.key}>
                          <tr className="bg-white hover:bg-[#EAF0FF]/45">
                            <td className="border border-[#0A2A6B] px-1.5 py-1.5 text-center font-mono text-[12px] font-bold text-[#0A2A6B] tabular-nums align-middle">
                              {item.no}
                            </td>
                            <td className="border border-[#0A2A6B] px-2 py-1.5 text-left text-[12px] font-bold text-[#0A2A6B] align-middle sm:text-[12.5px]">
                              {item.name}
                            </td>
                            <td className="border border-[#0A2A6B] bg-[#FEF9C3] p-0.5 align-middle print:bg-[#FEF9C3]">
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`QTY ${item.name}`}
                                value={entry.qty}
                                placeholder="0"
                                onChange={(e) =>
                                  onUpdateCommodityField(item.key, 'qty', e.target.value)
                                }
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[14px] font-extrabold text-[#0A2A6B] tabular-nums placeholder:text-[#0A2A6B]/40 outline-none focus:bg-[#FEF08A]"
                              />
                            </td>
                            <td className="border border-[#0A2A6B] p-0.5 align-middle">
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`Ready ${item.name}`}
                                value={entry.r}
                                placeholder="-"
                                onChange={(e) =>
                                  onUpdateCommodityField(item.key, 'r', e.target.value)
                                }
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-[#0A2A6B] tabular-nums placeholder:text-[#2563EB]/30 outline-none focus:bg-[#EAF0FF]"
                              />
                            </td>
                            <td className="border border-[#0A2A6B] p-0.5 align-middle">
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`Frozen ${item.name}`}
                                value={entry.f}
                                placeholder="-"
                                onChange={(e) =>
                                  onUpdateCommodityField(item.key, 'f', e.target.value)
                                }
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-[#0A2A6B] tabular-nums placeholder:text-[#2563EB]/30 outline-none focus:bg-[#EAF0FF]"
                              />
                            </td>
                            <td className="border border-[#0A2A6B] p-0.5 align-middle">
                              <input
                                type="number"
                                min={0}
                                inputMode="numeric"
                                aria-label={`Total ${item.name}`}
                                value={entry.t}
                                placeholder="-"
                                onChange={(e) =>
                                  onUpdateCommodityField(item.key, 't', e.target.value)
                                }
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-[#0A2A6B] tabular-nums placeholder:text-[#2563EB]/30 outline-none focus:bg-[#EAF0FF]"
                              />
                            </td>
                          </tr>
                          <tr className="bg-white">
                            <td
                              colSpan={6}
                              className="border border-[#0A2A6B] px-2 py-0.5 text-left text-[10px] font-semibold tracking-[0.02em] text-[#1E4ED8]/75"
                            >
                              QTY &nbsp; {item.name}
                            </td>
                          </tr>
                        </React.Fragment>
                      );
                    })}
                  </React.Fragment>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Sheet screen note */}
        <div className="no-print border-t border-[#2563EB]/25 bg-[#EAF0FF]/70 px-4 py-2.5 text-center text-xs text-[#0A2A6B]/80">
          Isi QTY per item · R = Ready, F = Frozen, T = Total (otomatis R + F) · Gunakan tombol Download untuk kirim ke grup
        </div>
      </div>
    </div>
  );
};
