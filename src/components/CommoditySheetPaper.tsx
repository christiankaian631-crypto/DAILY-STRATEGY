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

          <h2 className="mt-2 text-[17px] font-extrabold tracking-[0.02em] text-black uppercase sm:text-[19px]">
            SH CIBUBUR - COMMODITY
          </h2>
          <h3 className="mt-0.5 text-[17px] font-extrabold tracking-[0.02em] text-black uppercase sm:text-[19px]">
            PRIME SELECTION &amp; STOCK QTY
          </h3>
        </div>

        {/* Date Row */}
        <div className="border-b border-black px-3 py-2.5 text-center">
          <input
            type="text"
            aria-label="Tanggal Commodity Stock"
            value={dateLabel}
            onChange={(e) => onUpdateDateLabel(e.target.value)}
            className="w-full max-w-[420px] bg-transparent text-center text-[15px] font-extrabold text-black outline-none focus:bg-[#FAF7EC] sm:text-[16px]"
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
              <tr className="bg-neutral-50 print:bg-white">
                <th className="border border-black px-1.5 py-2 text-center text-[12px] font-extrabold text-black">
                  NO
                </th>
                <th className="border border-black px-2 py-2 text-left text-[12px] font-extrabold text-black">
                  ITEM
                </th>
                <th className="border border-black px-1.5 py-2 text-center text-[12px] font-extrabold text-black">
                  QTY
                </th>
                <th className="border border-black px-1.5 py-2 text-center text-[12px] font-extrabold text-black">
                  R
                </th>
                <th className="border border-black px-1.5 py-2 text-center text-[12px] font-extrabold text-black">
                  F
                </th>
                <th className="border border-black px-1.5 py-2 text-center text-[12px] font-extrabold text-black">
                  T
                </th>
              </tr>
            </thead>
            <tbody>
              {visibleSections.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="border border-black px-4 py-8 text-center text-xs font-medium text-neutral-500"
                  >
                    Tidak ada item commodity yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                  </td>
                </tr>
              ) : (
                visibleSections.map((section) => (
                  <React.Fragment key={section.category}>
                    <tr className="bg-[#7A7A7A]">
                      <td
                        colSpan={6}
                        className="border border-black px-2 py-2 text-center text-[13px] font-extrabold tracking-[0.04em] text-white uppercase"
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
                          <tr className="bg-white hover:bg-[#FAF9F5]">
                            <td className="border border-black px-1.5 py-1.5 text-center font-mono text-[12px] font-bold text-black tabular-nums align-middle">
                              {item.no}
                            </td>
                            <td className="border border-black px-2 py-1.5 text-left text-[12px] font-bold text-black align-middle sm:text-[12.5px]">
                              {item.name}
                            </td>
                            <td className="border border-black bg-[#FEF9C3] p-0.5 align-middle print:bg-[#FEF9C3]">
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
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[14px] font-extrabold text-black tabular-nums placeholder:text-neutral-400 outline-none focus:bg-[#FEF08A]"
                              />
                            </td>
                            <td className="border border-black p-0.5 align-middle">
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
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-black tabular-nums placeholder:text-neutral-300 outline-none focus:bg-[#FAF7EC]"
                              />
                            </td>
                            <td className="border border-black p-0.5 align-middle">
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
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-black tabular-nums placeholder:text-neutral-300 outline-none focus:bg-[#FAF7EC]"
                              />
                            </td>
                            <td className="border border-black p-0.5 align-middle">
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
                                className="w-full bg-transparent py-1.5 text-center font-mono text-[13px] font-bold text-black tabular-nums placeholder:text-neutral-300 outline-none focus:bg-[#FAF7EC]"
                              />
                            </td>
                          </tr>
                          <tr className="bg-white">
                            <td
                              colSpan={6}
                              className="border border-black px-2 py-0.5 text-left text-[10px] font-semibold tracking-[0.02em] text-neutral-500"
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
        <div className="no-print border-t border-neutral-200 bg-[#FAF9F6] px-4 py-2.5 text-center text-xs text-neutral-600">
          Isi QTY per item · R = Ready, F = Frozen, T = Total (otomatis R + F) · Gunakan tombol Download untuk kirim ke grup
        </div>
      </div>
    </div>
  );
};
