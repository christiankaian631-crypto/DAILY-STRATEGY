import html2canvas from 'html2canvas-pro';
import { jsPDF } from 'jspdf';
import type { PrinterSize } from '../types/roster';

export const PRINTER_STORAGE_KEY = 'justus_printer_size';

export function getPrinterLabel(size: PrinterSize): string {
  if (size === '58') return 'iWare 58mm (Mini)';
  if (size === 'A4') return 'A4 (Biasa)';
  return 'iWare 80mm (Thermal)';
}

export async function exportSheetToPdf(
  element: HTMLElement,
  jenis: 'mp' | 'com' | 'stock' | 'shs' | 'brk',
  printerSize: PrinterSize,
  isoDate?: string
): Promise<string> {
  const baseName =
    jenis === 'mp'
      ? 'MAN-POWER-JUSTUS-CIBUBUR'
      : jenis === 'com'
        ? 'COMMODITY-QTY-JUSTUS-CIBUBUR'
        : jenis === 'shs'
          ? isoDate
            ? `SUGGEST-HOLD-SOLDOUT-${isoDate}`
            : 'SUGGEST-HOLD-SOLDOUT-JUSTUS'
          : jenis === 'brk'
            ? isoDate
              ? `BREAK-${isoDate}`
              : 'BREAK-JUSTUS'
            : isoDate
              ? `STOCK-${isoDate}`
              : 'STOCK-JUSTUS';
  const suffix =
    printerSize === '58'
      ? '58mm'
      : printerSize === 'A4'
        ? 'A4'
        : 'iWare-80mm';
  const filename = `${baseName}-${suffix}.pdf`;

  const cloneWidth =
    printerSize === '58' ? '460px' : printerSize === '80' ? '540px' : '760px';

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    backgroundColor: '#ffffff',
    onclone: (clonedDoc, clonedEl) => {
      clonedEl.style.width = cloneWidth;
      clonedEl.style.maxWidth = 'none';
      clonedEl.style.margin = '0';
      clonedEl.style.boxShadow = 'none';
      clonedEl.style.borderRadius = '0';

      // Remove screen-only controls inside the cloned sheet
      clonedEl.querySelectorAll('.no-print').forEach((node) => node.remove());

      // Replace inputs and selects with plain spans so text never clips in PDF snapshots
      clonedEl.querySelectorAll('input').forEach((inp) => {
        const span = clonedDoc.createElement('span');
        const computed = clonedDoc.defaultView?.getComputedStyle(inp);
        const rawVal = inp.value ?? '';
        const shouldUpper =
          computed?.textTransform === 'uppercase' ||
          inp.className.includes('uppercase');
        span.textContent = shouldUpper ? rawVal.toUpperCase() : rawVal;
        span.style.display = 'block';
        span.style.width = '100%';
        span.style.textAlign = computed?.textAlign || 'center';
        span.style.fontWeight = computed?.fontWeight || '700';
        span.style.fontSize = computed?.fontSize || '13px';
        span.style.fontFamily = computed?.fontFamily || 'Arial, sans-serif';
        span.style.color = computed?.color || '#000000';
        span.style.lineHeight = '1.35';
        span.style.minHeight = '1.2em';
        inp.replaceWith(span);
      });

      clonedEl.querySelectorAll('select').forEach((sel) => {
        const span = clonedDoc.createElement('span');
        const computed = clonedDoc.defaultView?.getComputedStyle(sel);
        const selectedOption = sel.options[sel.selectedIndex];
        const rawVal = selectedOption?.textContent ?? sel.value ?? '';
        span.textContent = rawVal === '-' ? '' : rawVal.toUpperCase();
        span.style.display = 'block';
        span.style.width = '100%';
        span.style.textAlign = computed?.textAlign || 'center';
        span.style.fontWeight = computed?.fontWeight || '700';
        span.style.fontSize = computed?.fontSize || '12.5px';
        span.style.fontFamily = computed?.fontFamily || 'Arial, sans-serif';
        span.style.color = computed?.color || '#000000';
        span.style.lineHeight = '1.35';
        span.style.minHeight = '1.2em';
        sel.replaceWith(span);
      });
    },
  });

  const imgData = canvas.toDataURL('image/jpeg', 0.98);

  if (printerSize === 'A4') {
    const margin = 5;
    const pageWidth = 210;
    const pageHeight = 297;
    const contentWidth = pageWidth - margin * 2;
    const contentHeight = (canvas.height * contentWidth) / canvas.width;
    const printableHeight = pageHeight - margin * 2;

    const pdf = new jsPDF({
      unit: 'mm',
      format: 'a4',
      orientation: 'portrait',
    });

    let heightLeft = contentHeight;
    let positionY = margin;

    pdf.addImage(imgData, 'JPEG', margin, positionY, contentWidth, contentHeight);
    heightLeft -= printableHeight;

    while (heightLeft > 0.5) {
      positionY = margin - (contentHeight - heightLeft);
      pdf.addPage();
      pdf.addImage(imgData, 'JPEG', margin, positionY, contentWidth, contentHeight);
      heightLeft -= printableHeight;
    }

    pdf.save(filename);
    return filename;
  }

  // Continuous thermal roll PDF for iWare 80mm or 58mm
  const margin = 2;
  const paperWidth = printerSize === '58' ? 58 : 80;
  const contentWidth = paperWidth - margin * 2;
  const contentHeight = (canvas.height * contentWidth) / canvas.width;
  const rollHeight = Math.max(120, Math.ceil(contentHeight + margin * 2));

  const pdf = new jsPDF({
    unit: 'mm',
    format: [paperWidth, rollHeight],
    orientation: 'portrait',
  });

  pdf.addImage(imgData, 'JPEG', margin, margin, contentWidth, contentHeight);
  pdf.save(filename);
  return filename;
}
