import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  CloudUpload,
  Download,
  FileDown,
  LogIn,
  LogOut,
  MessageSquare,
  Printer,
  Table2,
} from 'lucide-react';
import { useFirebase } from './contexts/FirebaseContext';
import { BreakSheetPaper } from './components/BreakSheetPaper';
import { BreakSidebar } from './components/BreakSidebar';
import { CommoditySheetPaper } from './components/CommoditySheetPaper';
import { CommoditySidebar } from './components/CommoditySidebar';
import {
  GuestSupplySheetPaper,
  type GuestSupplySubTab,
} from './components/GuestSupplySheetPaper';
import { GuestSupplySidebar } from './components/GuestSupplySidebar';
import type { SheetKind } from './components/PrinterControlBlock';
import { RosterSheetPaper } from './components/RosterSheetPaper';
import { RosterSidebar } from './components/RosterSidebar';
import { SuggestHoldSheetPaper } from './components/SuggestHoldSheetPaper';
import { SuggestHoldSidebar } from './components/SuggestHoldSidebar';
import {
  buildBreakCSV,
  buildBreakWhatsAppText,
  buildManPowerBreakCSV,
  computeAutoBreakFromRoster,
  computeBreakSummary,
  formatBreakHeadDate,
} from './data/defaultBreakScheme';
import {
  buildCommodityCSV,
  computeCommoditySummary,
  triggerCsvDownload,
} from './data/defaultCommodity';
import {
  buildGuestSupplyCSV,
  buildGuestSupplyRecapCSV,
  buildGuestSupplyWhatsAppText,
  computeGuestSupplySummary,
  formatIndonesianDate,
} from './data/defaultGuestSupply';
import { computeRosterSummary, formatIsoToEnglishDate } from './data/defaultRoster';
import {
  buildSuggestHoldCSV,
  buildSuggestHoldWhatsAppText,
  computeSuggestHoldSummary,
} from './data/defaultSuggestHold';
import { useRosterStore } from './hooks/useRosterStore';
import type {
  BreakGroupName,
  MenuStatusCategory,
  PrinterSize,
  RosterRowType,
} from './types/roster';
import {
  exportSheetToPdf,
  getPrinterLabel,
  PRINTER_STORAGE_KEY,
} from './utils/pdfExporter';

type MobilePane = 'sheet' | 'tools';

function loadPrinterSize(): PrinterSize {
  try {
    const saved = localStorage.getItem(PRINTER_STORAGE_KEY);
    if (saved === '80' || saved === '58' || saved === 'A4') {
      return saved;
    }
  } catch {
    // Ignore storage issues
  }
  return '80';
}

export default function App() {
  const {
    user,
    isSigningIn,
    authNotice,
    signIn,
    signOut,
    clearAuthNotice,
  } = useFirebase();

  const {
    activeSheet,
    savedSheets,
    hydrateAllRemoteSheets,
    syncActiveSheetNow,
    updateRowField,
    updateCommodityField,
    clearCommodityValues,
    updateGuestSupplyField,
    clearGuestSupplyValues,
    updateSuggestHoldRow,
    addSuggestHoldRow,
    removeSuggestHoldRow,
    clearSuggestHoldValues,
    updateBreakField,
    addBreakRow,
    removeBreakRow,
    autoFillBreakTimes,
    clearBreakValues,
    resetBreakToDefault,
    setBreakMode,
    updateBreakOverride,
    clearSingleBreakOverride,
    clearAllBreakOverrides,
    updateDateLabel,
    updateOutletName,
    switchToIsoDate,
    stepIsoDate,
    applyCarryOverFromPrevious,
    selectSavedSheet,
    duplicateToNextDay,
    deleteSavedSheet,
    addRow,
    removeRow,
    moveRow,
    resetActiveToDefault,
  } = useRosterStore();

  const [activeModule, setActiveModule] = useState<SheetKind>('mp');
  const [mobilePane, setMobilePane] = useState<MobilePane>('sheet');
  const [guestSubTab, setGuestSubTab] = useState<GuestSupplySubTab>('input');
  const [editStructureMode, setEditStructureMode] = useState(false);
  const [activeShiftFilter, setActiveShiftFilter] = useState<string | null>(null);
  const [focusedRowId, setFocusedRowId] = useState<string | null>(null);
  const [commoditySearch, setCommoditySearch] = useState('');
  const [commodityCategory, setCommodityCategory] = useState<string | null>(null);
  const [guestSearch, setGuestSearch] = useState('');
  const [guestCategory, setGuestCategory] = useState<string | null>(null);
  const [shsSearch, setShsSearch] = useState('');
  const [shsCategory, setShsCategory] = useState<MenuStatusCategory | null>(null);
  const [brkSearch, setBrkSearch] = useState('');
  const [brkGroup, setBrkGroup] = useState<BreakGroupName | null>(null);
  const [printerSize, setPrinterSize] = useState<PrinterSize>(() => loadPrinterSize());
  const [exportingKind, setExportingKind] = useState<SheetKind | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const staffInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const mpPaperRef = useRef<HTMLDivElement | null>(null);
  const comPaperRef = useRef<HTMLDivElement | null>(null);
  const stockPaperRef = useRef<HTMLDivElement | null>(null);
  const shsPaperRef = useRef<HTMLDivElement | null>(null);
  const brkPaperRef = useRef<HTMLDivElement | null>(null);

  const commodityValues = activeSheet.commodityValues ?? {};
  const guestSupplyValues = activeSheet.guestSupplyValues ?? {};
  const suggestHoldValues = activeSheet.suggestHoldValues;
  const breakMode = activeSheet.breakMode ?? 'auto';
  const breakValues = activeSheet.breakValues;
  const breakOverrides = activeSheet.breakOverrides;

  const mpSummary = useMemo(
    () => computeRosterSummary(activeSheet.rows),
    [activeSheet.rows]
  );

  const comSummary = useMemo(
    () => computeCommoditySummary(commodityValues),
    [commodityValues]
  );

  const guestSummary = useMemo(
    () => computeGuestSupplySummary(guestSupplyValues),
    [guestSupplyValues]
  );

  const shsSummary = useMemo(
    () => computeSuggestHoldSummary(suggestHoldValues),
    [suggestHoldValues]
  );

  const effectiveBreakValues = useMemo(
    () =>
      breakMode === 'auto'
        ? computeAutoBreakFromRoster(activeSheet.rows, breakOverrides)
        : breakValues,
    [breakMode, activeSheet.rows, breakOverrides, breakValues]
  );

  const brkSummary = useMemo(
    () => computeBreakSummary(effectiveBreakValues),
    [effectiveBreakValues]
  );

  // Sync printer size to localStorage and dynamic @page rule for window.print()
  useEffect(() => {
    try {
      localStorage.setItem(PRINTER_STORAGE_KEY, printerSize);
    } catch {
      // Ignore storage issues
    }

    const styleId = 'justus-dynamic-page-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }

    if (printerSize === '58') {
      styleEl.textContent = '@media print { @page { size: 58mm auto; margin: 2mm; } }';
    } else if (printerSize === 'A4') {
      styleEl.textContent = '@media print { @page { size: A4 portrait; margin: 10mm; } }';
    } else {
      styleEl.textContent = '@media print { @page { size: 80mm auto; margin: 2mm; } }';
    }
  }, [printerSize]);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((prev) => (prev === message ? null : prev));
    }, 3800);
  };

  const handleChangePrinterSize = (size: PrinterSize) => {
    setPrinterSize(size);
    showNotice(`Printer diset ke: ${getPrinterLabel(size)}`);
  };

  const handleSwitchDate = (isoDate: string) => {
    const { carriedFromLabel } = switchToIsoDate(isoDate, true);
    if (carriedFromLabel) {
      showNotice(
        `AWAL hari ini diambil dari SISA ${carriedFromLabel} per barang`
      );
    } else {
      showNotice(`Membuka tanggal ${formatIndonesianDate(isoDate)}`);
    }
  };

  const handleStepDay = (delta: number) => {
    const { isoDate, carriedFromLabel } = stepIsoDate(delta);
    if (carriedFromLabel) {
      showNotice(
        `AWAL ${formatIndonesianDate(isoDate)} diambil dari SISA ${carriedFromLabel} per barang`
      );
    } else {
      showNotice(`Membuka tanggal ${formatIndonesianDate(isoDate)}`);
    }
  };

  const handleCarryOverRefresh = () => {
    const sourceLabel = applyCarryOverFromPrevious();
    if (sourceLabel) {
      showNotice(`AWAL diperbarui dari SISA ${sourceLabel} per barang`);
    } else {
      showNotice('Belum ada data SISA dari hari sebelumnya untuk disalin.');
    }
  };

  const handleFocusRow = (rowId: string) => {
    setActiveModule('mp');
    setMobilePane('sheet');
    setFocusedRowId(rowId);
    window.requestAnimationFrame(() => {
      const inputEl = staffInputRefs.current[rowId];
      if (inputEl) {
        inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        inputEl.focus();
      }
    });
    window.setTimeout(() => {
      setFocusedRowId((prev) => (prev === rowId ? null : prev));
    }, 1800);
  };

  const handleAddRow = (type: RosterRowType, afterRowId?: string) => {
    const newId = addRow(type, afterRowId);
    setMobilePane('sheet');
    if (type === 'role') {
      window.requestAnimationFrame(() => {
        const inputEl = staffInputRefs.current[newId];
        if (inputEl) {
          inputEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          inputEl.focus();
        }
      });
    }
  };

  const handleDuplicateNextDay = () => {
    const { nextIso, carriedFromLabel } = duplicateToNextDay();
    if (carriedFromLabel) {
      showNotice(
        `Jadwal disalin ke ${formatIsoToEnglishDate(nextIso)} · AWAL diambil dari SISA ${carriedFromLabel} per barang`
      );
    } else {
      showNotice(`Jadwal disalin ke ${formatIsoToEnglishDate(nextIso)}`);
    }
  };

  const handleResetDefault = () => {
    resetActiveToDefault();
    setActiveShiftFilter(null);
    setEditStructureMode(false);
    showNotice('Jadwal 14 Des 2026 dikembalikan ke susunan awal');
  };

  const handleClearCommodity = () => {
    clearCommodityValues();
    showNotice('Seluruh isian QTY, R, F, T dikosongkan');
  };

  const handleClearGuestSupply = () => {
    clearGuestSupplyValues();
    showNotice('Seluruh input Guest Supply & Stock hari ini dikosongkan');
  };

  const handleDownloadComTemplate = () => {
    const csv = buildCommodityCSV(activeSheet.dateLabel, commodityValues, true);
    triggerCsvDownload('TEMPLATE-COMMODITY-JUSTUS-CIBUBUR-KOSONG.csv', csv);
    showNotice('Template kosong berhasil di-download. Tinggal isi QTY-nya.');
  };

  const handleDownloadComFilled = () => {
    const safeDate = activeSheet.dateLabel.replace(/[\\/:*?"<>|]/g, '-');
    const csv = buildCommodityCSV(activeSheet.dateLabel, commodityValues, false);
    triggerCsvDownload(`ISIAN-QTY-COMMODITY-${safeDate}.csv`, csv);
    showNotice('Isian QTY berhasil di-download. Bisa dibuka di Excel / Google Sheets.');
  };

  const handleDownloadStockTemplate = () => {
    const csv = buildGuestSupplyCSV(
      formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel,
      guestSupplyValues,
      true
    );
    triggerCsvDownload('TEMPLATE-KOSONG-STOCK.csv', csv);
    showNotice('Template kosong berhasil di-download. Tinggal isi di Excel atau cetak manual.');
  };

  const handleDownloadStockFilled = () => {
    const csv = buildGuestSupplyCSV(
      formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel,
      guestSupplyValues,
      false
    );
    triggerCsvDownload(`ISIAN-STOCK-${activeSheet.isoDate}.csv`, csv);
    showNotice('Isian harian Guest Supply & Stock berhasil di-download.');
  };

  const handleDownloadStockRecap = async () => {
    await hydrateAllRemoteSheets();
    const csv = buildGuestSupplyRecapCSV(savedSheets);
    triggerCsvDownload('REKAP-PER-BARANG-PER-TANGGAL.csv', csv);
    showNotice(
      'Rekap per barang per tanggal berhasil di-download. Tidak ada total gabungan.'
    );
  };

  const handleSyncActiveNow = async () => {
    await syncActiveSheetNow();
    showNotice('Lembar tanggal aktif berhasil disimpan ke Firestore.');
  };

  const handleClearSuggestHold = () => {
    clearSuggestHoldValues();
    showNotice('Suggest, Hold / Limit, dan Sold Out hari ini dikosongkan');
  };

  const handleDownloadShsTemplate = () => {
    const csv = buildSuggestHoldCSV(
      formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel,
      suggestHoldValues,
      true
    );
    triggerCsvDownload('TEMPLATE-KOSONG-SUGGEST-HOLD-SOLDOUT.csv', csv);
    showNotice('Template kosong berhasil di-download. 5 baris kosong per kategori.');
  };

  const handleDownloadShsFilled = () => {
    const csv = buildSuggestHoldCSV(
      formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel,
      suggestHoldValues,
      false
    );
    triggerCsvDownload(`ISIAN-SUGGEST-HOLD-SOLDOUT-${activeSheet.isoDate}.csv`, csv);
    showNotice('Isian Suggest / Hold / Sold Out berhasil di-download.');
  };

  const handleCopyShsWhatsApp = async () => {
    const text = buildSuggestHoldWhatsAppText(
      formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel,
      suggestHoldValues
    );
    try {
      await navigator.clipboard.writeText(text);
      showNotice('Sudah di-copy. Tinggal paste ke WhatsApp.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showNotice('Sudah di-copy. Tinggal paste ke WhatsApp.');
    }
  };

  const handleCopyWhatsApp = async () => {
    const text = buildGuestSupplyWhatsAppText(
      formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel,
      guestSupplyValues
    );
    try {
      await navigator.clipboard.writeText(text);
      showNotice('Sudah di-copy. Tinggal paste ke WhatsApp grup.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showNotice('Sudah di-copy. Tinggal paste ke WhatsApp grup.');
    }
  };

  const handleCopyBreakWhatsApp = async () => {
    const text = buildBreakWhatsAppText(
      activeSheet.isoDate,
      effectiveBreakValues,
      breakMode === 'auto'
    );
    try {
      await navigator.clipboard.writeText(text);
      showNotice('Skema Break sudah di-copy. Tinggal paste ke WhatsApp.');
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      showNotice('Skema Break sudah di-copy. Tinggal paste ke WhatsApp.');
    }
  };

  const handleAutoFillBreakTimes = () => {
    autoFillBreakTimes();
    showNotice('Jam break kosong diisi otomatis sesuai jam standar B1–B4.');
  };

  const handleClearBreakValues = () => {
    clearBreakValues();
    showNotice('Semua isian Skema Break manual hari ini dikosongkan.');
  };

  const handleResetBreakDefault = () => {
    resetBreakToDefault();
    showNotice('Skema Break manual dikembalikan ke susunan default.');
  };

  const handleClearAllBreakOverrides = () => {
    clearAllBreakOverrides();
    showNotice('Semua override jam dikembalikan mengikuti shift Man Power.');
  };

  const handleDownloadManPowerTemplate = () => {
    const csv = buildManPowerBreakCSV(
      activeSheet.dateLabel,
      activeSheet.rows,
      breakOverrides,
      true
    );
    triggerCsvDownload('TEMPLATE-KOSONG-MANPOWER.csv', csv);
    showNotice('Template kosong Man Power berhasil di-download.');
  };

  const handleDownloadManPowerBreakCsv = () => {
    const csv = buildManPowerBreakCSV(
      formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel,
      activeSheet.rows,
      breakOverrides,
      false
    );
    triggerCsvDownload(`ISIAN-MANPOWER-BREAK-${activeSheet.isoDate}.csv`, csv);
    showNotice('Isian Man Power + Auto Break berhasil di-download.');
  };

  const handleDownloadBreakTemplate = () => {
    const csv = buildBreakCSV(activeSheet.isoDate, effectiveBreakValues, true);
    triggerCsvDownload('TEMPLATE-KOSONG-SKEMA-BREAK.csv', csv);
    showNotice('Template kosong Skema Break berhasil di-download.');
  };

  const handleDownloadBreakFilled = () => {
    const csv = buildBreakCSV(activeSheet.isoDate, effectiveBreakValues, false);
    triggerCsvDownload(`ISIAN-BREAK-${activeSheet.isoDate}.csv`, csv);
    showNotice('Isian Skema Break berhasil di-download.');
  };

  const handleDownloadPdf = async (kind: SheetKind) => {
    if (exportingKind !== null) return;
    setExportingKind(kind);

    if (activeModule !== kind) {
      setActiveModule(kind);
    }
    if (mobilePane !== 'sheet') {
      setMobilePane('sheet');
    }

    const wasEditing = editStructureMode;
    if (wasEditing) setEditStructureMode(false);

    window.setTimeout(async () => {
      try {
        const targetEl =
          kind === 'mp'
            ? mpPaperRef.current
            : kind === 'com'
              ? comPaperRef.current
              : kind === 'shs'
                ? shsPaperRef.current
                : kind === 'brk'
                  ? brkPaperRef.current
                  : stockPaperRef.current;
        if (!targetEl) {
          showNotice('Gagal menyiapkan lembar PDF. Silakan coba lagi.');
          return;
        }
        await exportSheetToPdf(
          targetEl,
          kind,
          printerSize,
          activeSheet.isoDate
        );
        const sizeText = printerSize === 'A4' ? 'A4' : `${printerSize}mm`;
        showNotice(
          `PDF ${sizeText} berhasil di-download. Tinggal print di Printer iWare.`
        );
      } catch {
        showNotice('Gagal membuat file PDF. Coba gunakan Print Langsung.');
      } finally {
        if (wasEditing) setEditStructureMode(true);
        setExportingKind(null);
      }
    }, 180);
  };

  const handlePrint = () => {
    window.print();
  };

  const mobileCountSummary =
    activeModule === 'mp'
      ? `${mpSummary.filledSlots}/${mpSummary.activeSlots} posisi`
      : activeModule === 'com'
        ? `${comSummary.filledItems}/${comSummary.totalItems} item`
        : activeModule === 'shs'
          ? `${shsSummary.totalFilled} menu`
          : activeModule === 'brk'
            ? `${brkSummary.totalStaffFilled} staff`
            : `${guestSummary.filledItems}/${guestSummary.totalItems} barang`;

  return (
    <div className="min-h-screen bg-[#EAF0FF] text-[#0A2A6B]">
      {/* 3-Zone Top Navigation Bar */}
      <header className="no-print sticky top-0 z-30 border-b border-[#2563EB]/25 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-[1220px] items-center justify-between gap-8 px-4 sm:px-6">
          {/* Zone 1: Single-line Brand Wordmark */}
          <a
            href="#top"
            className="font-display text-lg font-extrabold tracking-tight text-[#0A2A6B] whitespace-nowrap shrink-0"
          >
            JUST<span className="text-[#C9A227]">US</span> CIBUBUR
          </a>

          {/* Zone 2: Clean single-line 5-module navigation links */}
          <nav className="hidden items-center gap-5 text-sm font-medium text-[#0A2A6B]/70 md:flex">
            <button
              type="button"
              onClick={() => setActiveModule('mp')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeModule === 'mp'
                  ? 'border-[#1E4ED8] font-semibold text-[#0A2A6B]'
                  : 'border-transparent hover:text-[#0A2A6B]'
              }`}
            >
              Man Power
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('com')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeModule === 'com'
                  ? 'border-[#1E4ED8] font-semibold text-[#0A2A6B]'
                  : 'border-transparent hover:text-[#0A2A6B]'
              }`}
            >
              Commodity / QTY
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('stock')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeModule === 'stock'
                  ? 'border-[#1E4ED8] font-semibold text-[#0A2A6B]'
                  : 'border-transparent hover:text-[#0A2A6B]'
              }`}
            >
              Guest Supply &amp; Stock
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('shs')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeModule === 'shs'
                  ? 'border-[#1E4ED8] font-semibold text-[#0A2A6B]'
                  : 'border-transparent hover:text-[#0A2A6B]'
              }`}
            >
              Suggest / Hold
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('brk')}
              className={`border-b-2 py-1 transition-colors whitespace-nowrap shrink-0 ${
                activeModule === 'brk'
                  ? 'border-[#1E4ED8] font-semibold text-[#0A2A6B]'
                  : 'border-transparent hover:text-[#0A2A6B]'
              }`}
            >
              Skema Break
            </button>
          </nav>

          {/* Zone 3: Cloud Account & Primary Print Action */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <>
                <button
                  type="button"
                  onClick={() => void handleSyncActiveNow()}
                  title={`Tersambung: ${user.email || user.displayName || 'Akun Google'}`}
                  className="hidden sm:inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap shrink-0"
                >
                  <CloudUpload className="h-3.5 w-3.5 text-[#15803D]" />
                  Simpan Cloud
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap shrink-0"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                disabled={isSigningIn}
                onClick={() => void signIn()}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2563EB] bg-white px-3 py-2 text-xs font-semibold text-[#0A2A6B] transition-colors hover:bg-[#EAF0FF] whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="h-3.5 w-3.5 text-[#C9A227]" />
                {isSigningIn ? 'Masuk...' : 'Masuk Cloud'}
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-95 whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5 text-[#C9A227]" />
              Print Langsung
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main id="top" className="mx-auto max-w-[1220px] px-3 py-5 sm:px-6 sm:py-7">
        {/* Mobile Controls (5-Module Switcher + Sheet/Tools Toggle + Quick Export Bar) */}
        <div className="no-print mb-4 flex flex-col gap-3 lg:hidden">
          <div className="flex items-center justify-between gap-2 text-xs text-[#0A2A6B]/80">
            <span className="truncate font-semibold text-[#0A2A6B]">
              {activeModule === 'stock' || activeModule === 'shs'
                ? formatIndonesianDate(activeSheet.isoDate) || activeSheet.dateLabel
                : activeModule === 'brk'
                  ? formatBreakHeadDate(activeSheet.isoDate)
                  : activeSheet.dateLabel}
            </span>
            <span className="shrink-0 font-mono tabular-nums">
              {mobileCountSummary}
            </span>
          </div>

          {/* Primary 5-Module Switcher on Mobile */}
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#2563EB]/30 bg-white/80 p-1 sm:grid-cols-5">
            <button
              type="button"
              onClick={() => setActiveModule('mp')}
              className={`min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeModule === 'mp'
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white shadow-xs'
                  : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
              }`}
            >
              Man Power
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('com')}
              className={`min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeModule === 'com'
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white shadow-xs'
                  : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
              }`}
            >
              Commodity
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('stock')}
              className={`min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeModule === 'stock'
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white shadow-xs'
                  : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
              }`}
            >
              Guest Supply
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('shs')}
              className={`min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                activeModule === 'shs'
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white shadow-xs'
                  : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
              }`}
            >
              Suggest / Hold
            </button>
            <button
              type="button"
              onClick={() => setActiveModule('brk')}
              className={`col-span-2 min-h-[44px] rounded-md px-2 py-2 text-xs font-semibold transition-colors whitespace-nowrap sm:col-span-1 ${
                activeModule === 'brk'
                  ? 'bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] text-white shadow-xs'
                  : 'text-[#0A2A6B] hover:bg-[#EAF0FF]'
              }`}
            >
              Skema Break
            </button>
          </div>

          {/* Secondary Sheet vs Tools Switcher on Mobile */}
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#2563EB]/30 bg-white p-1">
            <button
              type="button"
              onClick={() => setMobilePane('sheet')}
              className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mobilePane === 'sheet'
                  ? 'bg-[#EAF0FF] text-[#0A2A6B]'
                  : 'text-[#0A2A6B]/70 hover:text-[#0A2A6B]'
              }`}
            >
              {activeModule === 'mp'
                ? 'Lembar Roster'
                : activeModule === 'com'
                  ? 'Tabel Commodity'
                  : activeModule === 'shs'
                    ? 'Suggest & Sold Out'
                    : activeModule === 'brk'
                      ? 'Jadwal Break'
                      : 'Input & Rekap Stock'}
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('tools')}
              className={`min-h-[40px] rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                mobilePane === 'tools'
                  ? 'bg-[#EAF0FF] text-[#0A2A6B]'
                  : 'text-[#0A2A6B]/70 hover:text-[#0A2A6B]'
              }`}
            >
              Printer &amp; Ringkasan
            </button>
          </div>

          {/* Mobile Quick Printer, Prev/Next Day & Export Bar */}
          {mobilePane === 'sheet' && (
            <div className="flex flex-col gap-2">
              {activeModule === 'stock' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleStepDay(-1)}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Hari Sebelumnya
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStepDay(1)}
                    className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    Hari Berikutnya
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2">
                <select
                  aria-label="Pilih ukuran printer"
                  value={printerSize}
                  onChange={(e) =>
                    handleChangePrinterSize(e.target.value as PrinterSize)
                  }
                  className="h-11 flex-1 rounded-lg border border-[#2563EB] bg-white px-3 text-xs font-semibold text-[#0A2A6B] outline-none"
                >
                  <option value="80">Printer: iWare 80mm (Thermal)</option>
                  <option value="58">Printer: iWare 58mm (Mini)</option>
                  <option value="A4">Printer: A4 (Biasa)</option>
                </select>
                <button
                  type="button"
                  disabled={exportingKind !== null}
                  onClick={() => handleDownloadPdf(activeModule)}
                  className="flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#DC2626] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap disabled:opacity-60"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  {exportingKind ? 'PDF...' : 'PDF iWare'}
                </button>
              </div>

              {activeModule === 'com' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadComTemplate}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#C9A227] px-3 py-2 text-xs font-bold text-white whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Template Kosong
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadComFilled}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Isian QTY CSV
                  </button>
                </div>
              )}

              {activeModule === 'stock' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadStockRecap}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Table2 className="h-3.5 w-3.5" />
                    Rekap Tanggal CSV
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadStockFilled}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Isian Harian CSV
                  </button>
                </div>
              )}

              {activeModule === 'shs' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleCopyShsWhatsApp}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Copy WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadShsFilled}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Isian CSV
                  </button>
                </div>
              )}

              {activeModule === 'mp' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveModule('brk')}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#C9A227] px-3 py-2 text-xs font-bold text-white whitespace-nowrap"
                  >
                    <Clock className="h-3.5 w-3.5" />
                    Skema Break Auto
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadManPowerBreakCsv}
                    className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg bg-[#15803D] px-3 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    MP + Break CSV
                  </button>
                </div>
              )}

              {activeModule === 'brk' && (
                <div className="grid grid-cols-3 gap-2">
                  {breakMode === 'auto' ? (
                    <button
                      type="button"
                      onClick={() => setActiveModule('mp')}
                      className="flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-[#C9A227] px-2 py-2 text-xs font-bold text-white whitespace-nowrap"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Edit Shift
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleAutoFillBreakTimes}
                      className="flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-[#C9A227] px-2 py-2 text-xs font-bold text-white whitespace-nowrap"
                    >
                      <Clock className="h-3.5 w-3.5" />
                      Isi Jam
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyBreakWhatsApp}
                    className="flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-[linear-gradient(135deg,#0A2A6B,#2563EB)] px-2 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Copy WA
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadBreakFilled}
                    className="flex min-h-[44px] items-center justify-center gap-1 rounded-lg bg-[#15803D] px-2 py-2 text-xs font-semibold text-white whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Isian CSV
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Transient Action or Auth Notice */}
        {(notice || authNotice) && (
          <div
            role="status"
            className="no-print mb-4 flex items-center justify-between gap-4 rounded-lg border border-[#2563EB]/40 bg-white px-4 py-2.5 text-xs font-medium text-[#0A2A6B] shadow-xs"
          >
            <span>{authNotice || notice}</span>
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                clearAuthNotice();
              }}
              className="font-semibold text-[#1E4ED8] hover:underline whitespace-nowrap"
            >
              Tutup
            </button>
          </div>
        )}

        {/* Two-Column Desktop Workspace / Print Sheet Anchor */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
          <section
            aria-label={
              activeModule === 'mp'
                ? 'Lembar Man Power Strategy'
                : activeModule === 'com'
                  ? 'Lembar Commodity Stock QTY'
                  : activeModule === 'shs'
                    ? 'Lembar Suggest Hold dan Sold Out'
                    : activeModule === 'brk'
                      ? 'Lembar Skema Break'
                      : 'Lembar Guest Supply dan Stock Harian Berlanjut'
            }
            className={mobilePane === 'sheet' ? 'block' : 'hidden lg:block'}
          >
            {activeModule === 'mp' ? (
              <RosterSheetPaper
                sheet={activeSheet}
                paperRef={mpPaperRef}
                editStructureMode={editStructureMode}
                activeShiftFilter={activeShiftFilter}
                focusedRowId={focusedRowId}
                staffInputRefs={staffInputRefs}
                onUpdateDateLabel={updateDateLabel}
                onUpdateOutletName={updateOutletName}
                onUpdateRowField={updateRowField}
                onMoveRow={moveRow}
                onRemoveRow={removeRow}
                onInsertRowAfter={(rowId) => handleAddRow('role', rowId)}
              />
            ) : activeModule === 'com' ? (
              <CommoditySheetPaper
                dateLabel={activeSheet.dateLabel}
                paperRef={comPaperRef}
                commodityValues={commodityValues}
                searchQuery={commoditySearch}
                selectedCategory={commodityCategory}
                onUpdateDateLabel={updateDateLabel}
                onUpdateCommodityField={updateCommodityField}
              />
            ) : activeModule === 'shs' ? (
              <SuggestHoldSheetPaper
                activeSheet={activeSheet}
                paperRef={shsPaperRef}
                values={suggestHoldValues}
                searchQuery={shsSearch}
                selectedCategory={shsCategory}
                onSwitchIsoDate={handleSwitchDate}
                onUpdateDateLabel={updateDateLabel}
                onUpdateRow={updateSuggestHoldRow}
                onAddRow={addSuggestHoldRow}
                onRemoveRow={removeSuggestHoldRow}
              />
            ) : activeModule === 'brk' ? (
              <BreakSheetPaper
                activeSheet={activeSheet}
                paperRef={brkPaperRef}
                mode={breakMode}
                manualValues={breakValues}
                overrides={breakOverrides}
                searchQuery={brkSearch}
                selectedGroup={brkGroup}
                onChangeMode={setBreakMode}
                onSwitchIsoDate={handleSwitchDate}
                onUpdateManualField={updateBreakField}
                onAddManualRow={addBreakRow}
                onRemoveManualRow={removeBreakRow}
                onUpdateOverride={updateBreakOverride}
                onClearSingleOverride={clearSingleBreakOverride}
              />
            ) : (
              <GuestSupplySheetPaper
                activeSheet={activeSheet}
                savedSheets={savedSheets}
                subTab={guestSubTab}
                paperRef={stockPaperRef}
                values={guestSupplyValues}
                searchQuery={guestSearch}
                selectedCategory={guestCategory}
                onChangeSubTab={(tab) => {
                  setGuestSubTab(tab);
                  if (tab === 'rekap') {
                    void hydrateAllRemoteSheets();
                  }
                }}
                onSwitchIsoDate={handleSwitchDate}
                onUpdateDateLabel={updateDateLabel}
                onUpdateField={updateGuestSupplyField}
              />
            )}
          </section>

          <div className={mobilePane === 'tools' ? 'block' : 'hidden lg:block'}>
            {activeModule === 'mp' ? (
              <RosterSidebar
                activeSheet={activeSheet}
                savedSheets={savedSheets}
                summary={mpSummary}
                activeShiftFilter={activeShiftFilter}
                editStructureMode={editStructureMode}
                printerSize={printerSize}
                exportingKind={exportingKind}
                onChangePrinterSize={handleChangePrinterSize}
                onDownloadPdf={handleDownloadPdf}
                onPrintDirect={handlePrint}
                onOpenBreakAuto={() => setActiveModule('brk')}
                onDownloadManPowerCsv={handleDownloadManPowerBreakCsv}
                onDownloadManPowerTemplate={handleDownloadManPowerTemplate}
                onSelectShiftFilter={setActiveShiftFilter}
                onToggleStructureMode={() => setEditStructureMode((prev) => !prev)}
                onSwitchIsoDate={handleSwitchDate}
                onSelectSavedSheet={(id) => {
                  selectSavedSheet(id);
                  setActiveShiftFilter(null);
                }}
                onDuplicateNextDay={handleDuplicateNextDay}
                onDeleteSavedSheet={deleteSavedSheet}
                onAddRow={(type) => handleAddRow(type)}
                onFocusRow={handleFocusRow}
                onResetDefault={handleResetDefault}
              />
            ) : activeModule === 'com' ? (
              <CommoditySidebar
                activeSheet={activeSheet}
                savedSheets={savedSheets}
                commodityValues={commodityValues}
                searchQuery={commoditySearch}
                selectedCategory={commodityCategory}
                printerSize={printerSize}
                exportingKind={exportingKind}
                onChangePrinterSize={handleChangePrinterSize}
                onDownloadPdf={handleDownloadPdf}
                onPrintDirect={handlePrint}
                onSearchChange={setCommoditySearch}
                onSelectCategory={setCommodityCategory}
                onDownloadTemplate={handleDownloadComTemplate}
                onDownloadFilled={handleDownloadComFilled}
                onClearCommodity={handleClearCommodity}
                onSwitchIsoDate={handleSwitchDate}
                onSelectSavedSheet={(id) => selectSavedSheet(id)}
                onDuplicateNextDay={handleDuplicateNextDay}
                onDeleteSavedSheet={deleteSavedSheet}
              />
            ) : activeModule === 'shs' ? (
              <SuggestHoldSidebar
                activeSheet={activeSheet}
                savedSheets={savedSheets}
                values={suggestHoldValues}
                searchQuery={shsSearch}
                selectedCategory={shsCategory}
                printerSize={printerSize}
                exportingKind={exportingKind}
                onChangePrinterSize={handleChangePrinterSize}
                onDownloadPdf={handleDownloadPdf}
                onPrintDirect={handlePrint}
                onSearchChange={setShsSearch}
                onSelectCategory={setShsCategory}
                onDownloadTemplate={handleDownloadShsTemplate}
                onDownloadFilled={handleDownloadShsFilled}
                onCopyWhatsApp={handleCopyShsWhatsApp}
                onResetEmpty={handleClearSuggestHold}
                onSwitchIsoDate={handleSwitchDate}
                onSelectSavedSheet={(id) => selectSavedSheet(id)}
                onDuplicateNextDay={handleDuplicateNextDay}
                onDeleteSavedSheet={deleteSavedSheet}
              />
            ) : activeModule === 'brk' ? (
              <BreakSidebar
                activeSheet={activeSheet}
                savedSheets={savedSheets}
                mode={breakMode}
                manualValues={breakValues}
                overrides={breakOverrides}
                searchQuery={brkSearch}
                selectedGroup={brkGroup}
                printerSize={printerSize}
                exportingKind={exportingKind}
                onChangePrinterSize={handleChangePrinterSize}
                onDownloadPdf={handleDownloadPdf}
                onPrintDirect={handlePrint}
                onSearchChange={setBrkSearch}
                onSelectGroup={setBrkGroup}
                onChangeMode={setBreakMode}
                onOpenManPower={() => setActiveModule('mp')}
                onAutoFillTimes={handleAutoFillBreakTimes}
                onClearAllOverrides={handleClearAllBreakOverrides}
                onCopyWhatsApp={handleCopyBreakWhatsApp}
                onDownloadFilled={handleDownloadBreakFilled}
                onDownloadManPowerBreakCsv={handleDownloadManPowerBreakCsv}
                onDownloadTemplate={handleDownloadBreakTemplate}
                onResetEmpty={handleClearBreakValues}
                onResetDefault={handleResetBreakDefault}
                onSwitchIsoDate={handleSwitchDate}
                onSelectSavedSheet={(id) => selectSavedSheet(id)}
                onDuplicateNextDay={handleDuplicateNextDay}
                onDeleteSavedSheet={deleteSavedSheet}
              />
            ) : (
              <GuestSupplySidebar
                activeSheet={activeSheet}
                savedSheets={savedSheets}
                values={guestSupplyValues}
                searchQuery={guestSearch}
                selectedCategory={guestCategory}
                printerSize={printerSize}
                exportingKind={exportingKind}
                onChangePrinterSize={handleChangePrinterSize}
                onDownloadPdf={handleDownloadPdf}
                onPrintDirect={handlePrint}
                onSearchChange={setGuestSearch}
                onSelectCategory={setGuestCategory}
                onPrevDay={() => handleStepDay(-1)}
                onNextDay={() => handleStepDay(1)}
                onCarryOverFromPrev={handleCarryOverRefresh}
                onDownloadRecap={handleDownloadStockRecap}
                onCopyWhatsApp={handleCopyWhatsApp}
                onDownloadTemplate={handleDownloadStockTemplate}
                onDownloadFilled={handleDownloadStockFilled}
                onResetDay={handleClearGuestSupply}
                onSwitchIsoDate={handleSwitchDate}
                onSelectSavedSheet={(id) => selectSavedSheet(id)}
                onDuplicateNextDay={handleDuplicateNextDay}
                onDeleteSavedSheet={deleteSavedSheet}
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
