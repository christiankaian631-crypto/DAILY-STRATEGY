import React from 'react';
import { FileDown, Printer } from 'lucide-react';
import type { PrinterSize } from '../types/roster';

export type SheetKind = 'mp' | 'com' | 'stock' | 'shs' | 'brk';

interface PrinterControlBlockProps {
  printerSize: PrinterSize;
  exportingKind: SheetKind | null;
  activeKind?: SheetKind;
  onChangePrinterSize: (size: PrinterSize) => void;
  onDownloadPdf: (kind: SheetKind) => void;
  onPrintDirect: () => void;
}

const PDF_LABELS: Record<SheetKind, { idle: string; busy: string }> = {
  mp: { idle: 'PDF Man Power - iWare', busy: 'Membuat PDF Man Power...' },
  com: { idle: 'PDF Commodity - iWare', busy: 'Membuat PDF Commodity...' },
  stock: { idle: 'PDF Guest Supply - iWare', busy: 'Membuat PDF Stock...' },
  shs: { idle: 'PDF Suggest / Hold - iWare', busy: 'Membuat PDF Suggest...' },
  brk: { idle: 'PDF Skema Break - iWare', busy: 'Membuat PDF Break...' },
};

export const PrinterControlBlock: React.FC<PrinterControlBlockProps> = ({
  printerSize,
  exportingKind,
  activeKind,
  onChangePrinterSize,
  onDownloadPdf,
  onPrintDirect,
}) => {
  const allKinds: SheetKind[] = ['mp', 'com', 'stock', 'shs', 'brk'];
  const kinds: SheetKind[] = activeKind
    ? [activeKind, ...allKinds.filter((k) => k !== activeKind)]
    : allKinds;

  return (
    <div className="p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold tracking-tight text-[#0A2A6B]">
          Printer iWare &amp; PDF
        </h2>
        <span className="font-mono text-xs font-semibold text-[#1E4ED8] tabular-nums">
          {printerSize === 'A4' ? 'A4' : `${printerSize}mm`}
        </span>
      </div>

      <div className="mt-3 flex flex-col gap-2.5">
        <label
          htmlFor="printer-size-select"
          className="block text-xs font-medium text-[#0A2A6B]/75"
        >
          Ukuran kertas printer
        </label>
        <select
          id="printer-size-select"
          value={printerSize}
          onChange={(e) => onChangePrinterSize(e.target.value as PrinterSize)}
          className="h-11 w-full rounded-lg border border-[#2563EB] bg-white px-3 text-xs font-semibold text-[#0A2A6B] outline-none transition-colors focus:border-[#0A2A6B]"
        >
          <option value="80">iWare 80mm (Thermal)</option>
          <option value="58">iWare 58mm (Mini)</option>
          <option value="A4">A4 (Biasa)</option>
        </select>

        <div className="grid grid-cols-1 gap-2 pt-1">
          {kinds.map((kind, idx) => (
            <button
              key={kind}
              type="button"
              disabled={exportingKind !== null}
              onClick={() => onDownloadPdf(kind)}
              className={`flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:opacity-60 whitespace-nowrap ${
                idx === 0
                  ? 'bg-[#DC2626] text-white hover:bg-[#B91C1C]'
                  : 'border border-[#2563EB]/40 bg-[#EAF0FF]/60 text-[#0A2A6B] hover:bg-[#EAF0FF]'
              }`}
            >
              <FileDown className={`h-4 w-4 ${idx === 0 ? 'text-white' : 'text-[#DC2626]'}`} />
              {exportingKind === kind
                ? PDF_LABELS[kind].busy
                : PDF_LABELS[kind].idle}
            </button>
          ))}

          <button
            type="button"
            onClick={onPrintDirect}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg border border-[#2563EB] bg-white px-4 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-[#1E4ED8]" />
            Print Langsung
          </button>
        </div>
      </div>
    </div>
  );
};
