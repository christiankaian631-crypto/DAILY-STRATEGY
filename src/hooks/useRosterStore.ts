import { useCallback, useEffect, useRef, useState } from 'react';
import { useFirebase } from '../contexts/FirebaseContext';
import {
  COMMODITY_ITEMS,
  COMMODITY_LEGACY_KEY,
  DATE_LEGACY_KEY,
} from '../data/defaultCommodity';
import {
  computeGuestSupplyOut,
  createCarryOverFromPrevious,
  formatIndonesianDate,
  GUEST_SUPPLY_ITEMS,
  GUEST_SUPPLY_LEGACY_PREFIX,
  hasAnyGuestSupplyData,
  shiftIsoDate,
} from '../data/defaultGuestSupply';
import {
  ARCHIVE_STORAGE_KEY,
  createDefaultSheet,
  createRowId,
  DEFAULT_ISO_DATE,
  formatIsoToEnglishDate,
  getNextIsoDate,
  LEGACY_STORAGE_KEY,
  rowsToTuples,
  tuplesToRows,
} from '../data/defaultRoster';
import {
  createFullSheetInFirestore,
  deleteSheetFromFirestore,
  fetchSheetSubcollections,
  fetchUserDailySheetHeaders,
  flushSheetPatchToFirestore,
  type HydratedSheetTracker,
  type SheetDirtyPatch,
} from '../services/firestoreSheetSync';
import {
  createEmptySuggestHold,
  normalizeSuggestHoldValues,
  SUGGEST_HOLD_LEGACY_PREFIX,
} from '../data/defaultSuggestHold';
import {
  BREAK_GROUP_NAMES,
  BREAK_LEGACY_PREFIX,
  BREAK_OVERRIDE_LEGACY_PREFIX,
  computeAutoBreakFromRoster,
  createDefaultBreakScheme,
  createEmptyBreakScheme,
  normalizeBreakSchemeValues,
  STANDARD_BREAK_TIMES,
} from '../data/defaultBreakScheme';
import type {
  BreakGroupName,
  BreakMode,
  BreakOverridesMap,
  BreakSchemeValues,
  CommodityValuesMap,
  GuestSupplyValuesMap,
  MenuStatusCategory,
  RosterRow,
  RosterRowType,
  RosterSheet,
  SuggestHoldValues,
} from '../types/roster';
import { BLUEPRINT_LIMITS, sanitizeBounded } from '../utils/firestoreValidation';

interface ArchiveStore {
  activeId: string;
  sheets: Record<string, RosterSheet>;
}

export type CloudSyncStatus = 'local' | 'syncing' | 'synced' | 'error';

function loadLegacyCommodityMap(): CommodityValuesMap {
  try {
    const rawCom = localStorage.getItem(COMMODITY_LEGACY_KEY);
    if (!rawCom) return {};
    const parsed = JSON.parse(rawCom) as Record<string, unknown>;
    const result: CommodityValuesMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (typeof val === 'string') {
        result[key] = { qty: val, r: '', f: '', t: '' };
      } else if (val && typeof val === 'object') {
        const obj = val as Partial<Record<'qty' | 'r' | 'f' | 't', string>>;
        result[key] = {
          qty: obj.qty ?? '',
          r: obj.r ?? '',
          f: obj.f ?? '',
          t: obj.t ?? '',
        };
      }
    }
    return result;
  } catch {
    return {};
  }
}

function loadLegacyGuestSupplyMap(isoOrLabel: string): GuestSupplyValuesMap {
  try {
    const raw = localStorage.getItem(`${GUEST_SUPPLY_LEGACY_PREFIX}${isoOrLabel}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<
      string,
      Partial<Record<'awal' | 'add' | 'sisa' | 'out', string>>
    >;
    const result: GuestSupplyValuesMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (val && typeof val === 'object') {
        const awal = val.awal ?? '';
        const add = val.add ?? '';
        const sisa = val.sisa ?? '';
        const out =
          val.out !== undefined && val.out !== ''
            ? val.out
            : computeGuestSupplyOut(awal, add, sisa);
        result[key] = { awal, add, sisa, out };
      }
    }
    return result;
  } catch {
    return {};
  }
}

function loadLegacySuggestHold(isoDate: string): SuggestHoldValues | undefined {
  try {
    const raw = localStorage.getItem(`${SUGGEST_HOLD_LEGACY_PREFIX}${isoDate}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<SuggestHoldValues>;
    return normalizeSuggestHoldValues(parsed);
  } catch {
    return undefined;
  }
}

function loadLegacyBreakScheme(isoDate: string): BreakSchemeValues | undefined {
  try {
    const raw = localStorage.getItem(`${BREAK_LEGACY_PREFIX}${isoDate}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as Partial<BreakSchemeValues>;
    return normalizeBreakSchemeValues(parsed);
  } catch {
    return undefined;
  }
}

function loadLegacyBreakOverrides(isoDate: string): BreakOverridesMap | undefined {
  try {
    const raw = localStorage.getItem(`${BREAK_OVERRIDE_LEGACY_PREFIX}${isoDate}`);
    if (!raw) return undefined;
    const parsed = JSON.parse(raw) as BreakOverridesMap;
    if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
      return parsed;
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function findPreviousSheetWithStock(
  sheets: Record<string, RosterSheet>,
  targetIso: string
): RosterSheet | null {
  const candidates = Object.values(sheets)
    .filter(
      (s) => s.isoDate < targetIso && hasAnyGuestSupplyData(s.guestSupplyValues)
    )
    .sort((a, b) => b.isoDate.localeCompare(a.isoDate));
  return candidates[0] ?? null;
}

function loadInitialStore(): ArchiveStore {
  const defaultSheet = createDefaultSheet();
  const legacyCom = loadLegacyCommodityMap();

  try {
    const rawArchive = localStorage.getItem(ARCHIVE_STORAGE_KEY);
    if (rawArchive) {
      const parsed = JSON.parse(rawArchive) as ArchiveStore;
      if (parsed && parsed.sheets && Object.keys(parsed.sheets).length > 0) {
        const activeId = parsed.sheets[parsed.activeId]
          ? parsed.activeId
          : Object.keys(parsed.sheets)[0];
        const active = parsed.sheets[activeId];
        if (active) {
          const nextActive = { ...active };
          if (!nextActive.commodityValues && Object.keys(legacyCom).length > 0) {
            nextActive.commodityValues = legacyCom;
          }
          if (!nextActive.guestSupplyValues) {
            const legacyGuest = loadLegacyGuestSupplyMap(nextActive.isoDate);
            if (Object.keys(legacyGuest).length > 0) {
              nextActive.guestSupplyValues = legacyGuest;
            }
          }
          if (!nextActive.suggestHoldValues) {
            const legacyShs = loadLegacySuggestHold(nextActive.isoDate);
            if (legacyShs) {
              nextActive.suggestHoldValues = legacyShs;
            }
          }
          if (!nextActive.breakValues) {
            const legacyBreak = loadLegacyBreakScheme(nextActive.isoDate);
            if (legacyBreak) {
              nextActive.breakValues = legacyBreak;
            }
          }
          if (!nextActive.breakOverrides) {
            const legacyOvr = loadLegacyBreakOverrides(nextActive.isoDate);
            if (legacyOvr) {
              nextActive.breakOverrides = legacyOvr;
            }
          }
          parsed.sheets[activeId] = nextActive;
        }
        return { activeId, sheets: parsed.sheets };
      }
    }

    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy) as {
        tgl?: string;
        data?: [string, string, string][];
      };
      if (legacy && Array.isArray(legacy.data) && legacy.data.length > 0) {
        const dateLabel = legacy.tgl || defaultSheet.dateLabel;
        const migrated: RosterSheet = {
          ...defaultSheet,
          dateLabel,
          rows: tuplesToRows(legacy.data),
          commodityValues: legacyCom,
          guestSupplyValues: loadLegacyGuestSupplyMap(defaultSheet.isoDate),
          suggestHoldValues: loadLegacySuggestHold(defaultSheet.isoDate),
          breakValues: loadLegacyBreakScheme(defaultSheet.isoDate),
          breakOverrides: loadLegacyBreakOverrides(defaultSheet.isoDate),
          updatedAt: new Date().toISOString(),
        };
        return {
          activeId: migrated.id,
          sheets: { [migrated.id]: migrated },
        };
      }
    }
  } catch {
    // Fallback cleanly to default sheet if localStorage is malformed
  }

  return {
    activeId: defaultSheet.id,
    sheets: {
      [defaultSheet.id]: {
        ...defaultSheet,
        commodityValues: legacyCom,
        guestSupplyValues: loadLegacyGuestSupplyMap(defaultSheet.isoDate),
        suggestHoldValues: loadLegacySuggestHold(defaultSheet.isoDate),
        breakValues: loadLegacyBreakScheme(defaultSheet.isoDate),
        breakOverrides: loadLegacyBreakOverrides(defaultSheet.isoDate),
      },
    },
  };
}

function createEmptyPatch(): SheetDirtyPatch {
  return {
    metaDirty: false,
    dirtyRowIds: new Set<string>(),
    deletedRowIds: new Set<string>(),
    dirtyCommodityKeys: new Set<string>(),
    dirtyGuestSupplyKeys: new Set<string>(),
    dirtyMenuCategories: new Set<MenuStatusCategory>(),
    dirtyBreakGroups: new Set<BreakGroupName>(),
    dirtyBreakOverrideNames: new Set<string>(),
  };
}

export function useRosterStore() {
  const { authReady, user, reportAsyncError } = useFirebase();
  const [store, setStore] = useState<ArchiveStore>(() => loadInitialStore());
  const [lastSavedAt, setLastSavedAt] = useState<string>(() => new Date().toISOString());
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>('local');
  const [dirtyRevision, setDirtyRevision] = useState(0);

  const trackersRef = useRef<Record<string, HydratedSheetTracker>>({});
  const hydratedSheetsRef = useRef<Set<string>>(new Set());
  const dirtyPatchesRef = useRef<Record<string, SheetDirtyPatch>>({});
  const loadedUidRef = useRef<string | null>(null);
  const storeRef = useRef(store);
  storeRef.current = store;

  const activeSheet =
    store.sheets[store.activeId] ?? Object.values(store.sheets)[0] ?? createDefaultSheet();

  const savedSheets = Object.values(store.sheets).sort((a, b) =>
    b.isoDate.localeCompare(a.isoDate)
  );

  const getOrInitPatch = useCallback((sheetId: string): SheetDirtyPatch => {
    if (!dirtyPatchesRef.current[sheetId]) {
      dirtyPatchesRef.current[sheetId] = createEmptyPatch();
    }
    return dirtyPatchesRef.current[sheetId];
  }, []);

  // Local persistence
  useEffect(() => {
    try {
      localStorage.setItem(ARCHIVE_STORAGE_KEY, JSON.stringify(store));
      const active = store.sheets[store.activeId];
      if (active) {
        localStorage.setItem(
          LEGACY_STORAGE_KEY,
          JSON.stringify({
            tgl: active.dateLabel,
            data: rowsToTuples(active.rows),
          })
        );
        localStorage.setItem(DATE_LEGACY_KEY, active.dateLabel);

        const flatQty: Record<string, string> = {};
        for (const [key, entry] of Object.entries(active.commodityValues ?? {})) {
          if (entry.qty) flatQty[key] = entry.qty;
        }
        localStorage.setItem(COMMODITY_LEGACY_KEY, JSON.stringify(flatQty));

        localStorage.setItem(
          `${GUEST_SUPPLY_LEGACY_PREFIX}${active.isoDate}`,
          JSON.stringify(active.guestSupplyValues ?? {})
        );

        if (active.suggestHoldValues) {
          localStorage.setItem(
            `${SUGGEST_HOLD_LEGACY_PREFIX}${active.isoDate}`,
            JSON.stringify(active.suggestHoldValues)
          );
        }

        if (active.breakValues) {
          localStorage.setItem(
            `${BREAK_LEGACY_PREFIX}${active.isoDate}`,
            JSON.stringify(active.breakValues)
          );
        }

        localStorage.setItem(
          `${BREAK_OVERRIDE_LEGACY_PREFIX}${active.isoDate}`,
          JSON.stringify(active.breakOverrides ?? {})
        );

        const stockDates = Object.values(store.sheets)
          .filter((s) => hasAnyGuestSupplyData(s.guestSupplyValues))
          .map((s) => s.isoDate)
          .sort();
        localStorage.setItem('justus_stock_dates', JSON.stringify(stockDates));
      }
    } catch {
      // Ignore storage quota issues safely
    }
  }, [store]);

  // Reset cloud tracking on sign-out, or fetch remote sheet headers on sign-in
  const uid = user?.uid ?? null;
  const isVerified = Boolean(user?.emailVerified);

  useEffect(() => {
    if (!authReady) return;
    if (!uid || !isVerified) {
      loadedUidRef.current = null;
      trackersRef.current = {};
      hydratedSheetsRef.current.clear();
      dirtyPatchesRef.current = {};
      setCloudStatus('local');
      return;
    }

    if (loadedUidRef.current === uid) return;
    loadedUidRef.current = uid;

    let cancelled = false;
    setCloudStatus('syncing');

    fetchUserDailySheetHeaders(uid)
      .then((remoteHeaders) => {
        if (cancelled) return;
        for (const header of remoteHeaders) {
          trackersRef.current[header.isoDate] = {
            existsRemotely: true,
            rowIds: new Set<string>(),
            commodityIds: new Set<string>(),
            guestSupplyIds: new Set<string>(),
            menuStatusIds: new Set<string>(),
            breakIds: new Set<string>(),
            breakOverrideIds: new Set<string>(),
          };
        }

        if (remoteHeaders.length > 0) {
          setStore((prev) => {
            const nextSheets = { ...prev.sheets };
            for (const header of remoteHeaders) {
              const existing = nextSheets[header.isoDate];
              if (!existing) {
                nextSheets[header.isoDate] = {
                  ...header,
                  rows: createDefaultSheet().rows,
                };
              } else {
                nextSheets[header.isoDate] = {
                  ...existing,
                  dateLabel: header.dateLabel || existing.dateLabel,
                  outletName: header.outletName || existing.outletName,
                };
              }
            }
            return { ...prev, sheets: nextSheets };
          });
        }
        setCloudStatus('synced');
      })
      .catch((err) => {
        if (cancelled) return;
        setCloudStatus('error');
        reportAsyncError(err instanceof Error ? err : new Error(String(err)));
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, isVerified, reportAsyncError]);

  // Lazy-hydrate active sheet subcollections from Firestore if it exists remotely
  const activeIso = activeSheet.isoDate;
  useEffect(() => {
    if (!authReady || !uid || !isVerified || !activeIso) return;
    const tracker = trackersRef.current[activeIso];
    if (!tracker?.existsRemotely) return;
    if (hydratedSheetsRef.current.has(activeIso)) return;

    let cancelled = false;
    hydratedSheetsRef.current.add(activeIso);

    fetchSheetSubcollections(uid, activeIso)
      .then((sub) => {
        if (cancelled) return;
        trackersRef.current[activeIso] = sub.tracker;
        setStore((prev) => {
          const current = prev.sheets[activeIso];
          if (!current) return prev;
          return {
            ...prev,
            sheets: {
              ...prev.sheets,
              [activeIso]: {
                ...current,
                rows: sub.rows.length > 0 ? sub.rows : current.rows,
                commodityValues:
                  Object.keys(sub.commodityValues).length > 0
                    ? sub.commodityValues
                    : current.commodityValues,
                guestSupplyValues:
                  Object.keys(sub.guestSupplyValues).length > 0
                    ? sub.guestSupplyValues
                    : current.guestSupplyValues,
                suggestHoldValues:
                  sub.suggestHoldValues ?? current.suggestHoldValues,
                breakValues: sub.breakValues ?? current.breakValues,
                breakOverrides: sub.breakOverrides ?? current.breakOverrides,
              },
            },
          };
        });
      })
      .catch((err) => {
        hydratedSheetsRef.current.delete(activeIso);
        if (!cancelled) {
          setCloudStatus('error');
          reportAsyncError(err instanceof Error ? err : new Error(String(err)));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, uid, isVerified, activeIso, reportAsyncError]);

  // Debounced (>= 1.2s) Firestore write flush on dirty changes
  useEffect(() => {
    if (!authReady || !uid || !isVerified || dirtyRevision === 0) return;

    const timer = window.setTimeout(async () => {
      const entries = Object.entries(dirtyPatchesRef.current);
      if (entries.length === 0) return;

      dirtyPatchesRef.current = {};
      setCloudStatus('syncing');

      try {
        for (const [sheetIso, patch] of entries) {
          const sheet = storeRef.current.sheets[sheetIso];
          if (!sheet) continue;
          const updatedTracker = await flushSheetPatchToFirestore(
            uid,
            sheet,
            patch,
            trackersRef.current[sheetIso]
          );
          trackersRef.current[sheetIso] = updatedTracker;
          hydratedSheetsRef.current.add(sheetIso);
        }
        setCloudStatus('synced');
      } catch (err) {
        setCloudStatus('error');
        reportAsyncError(err instanceof Error ? err : new Error(String(err)));
      }
    }, 1200);

    return () => {
      window.clearTimeout(timer);
    };
  }, [authReady, uid, isVerified, dirtyRevision, reportAsyncError]);

  const touchSave = useCallback(() => {
    setLastSavedAt(new Date().toISOString());
    setDirtyRevision((r) => r + 1);
  }, []);

  const hydrateAllRemoteSheets = useCallback(async () => {
    if (!authReady || !uid || !isVerified) return;
    const pendingDates = Object.keys(trackersRef.current).filter(
      (iso) =>
        trackersRef.current[iso]?.existsRemotely &&
        !hydratedSheetsRef.current.has(iso)
    );
    if (pendingDates.length === 0) return;

    setCloudStatus('syncing');
    try {
      for (const iso of pendingDates.slice(0, 20)) {
        hydratedSheetsRef.current.add(iso);
        const sub = await fetchSheetSubcollections(uid, iso);
        trackersRef.current[iso] = sub.tracker;
        setStore((prev) => {
          const current = prev.sheets[iso];
          if (!current) return prev;
          return {
            ...prev,
            sheets: {
              ...prev.sheets,
              [iso]: {
                ...current,
                rows: sub.rows.length > 0 ? sub.rows : current.rows,
                commodityValues:
                  Object.keys(sub.commodityValues).length > 0
                    ? sub.commodityValues
                    : current.commodityValues,
                guestSupplyValues:
                  Object.keys(sub.guestSupplyValues).length > 0
                    ? sub.guestSupplyValues
                    : current.guestSupplyValues,
                suggestHoldValues:
                  sub.suggestHoldValues ?? current.suggestHoldValues,
                breakValues: sub.breakValues ?? current.breakValues,
                breakOverrides: sub.breakOverrides ?? current.breakOverrides,
              },
            },
          };
        });
      }
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      reportAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [authReady, uid, isVerified, reportAsyncError]);

  const syncActiveSheetNow = useCallback(async () => {
    if (!authReady || !uid || !isVerified) return;
    const sheet = storeRef.current.sheets[storeRef.current.activeId];
    if (!sheet) return;
    setCloudStatus('syncing');
    try {
      const tracker = await createFullSheetInFirestore(uid, sheet);
      trackersRef.current[sheet.isoDate] = tracker;
      hydratedSheetsRef.current.add(sheet.isoDate);
      delete dirtyPatchesRef.current[sheet.isoDate];
      setCloudStatus('synced');
    } catch (err) {
      setCloudStatus('error');
      reportAsyncError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [authReady, uid, isVerified, reportAsyncError]);

  const updateActiveSheet = useCallback(
    (updater: (sheet: RosterSheet) => RosterSheet) => {
      setStore((prev) => {
        const current = prev.sheets[prev.activeId];
        if (!current) return prev;
        const updated = {
          ...updater(current),
          updatedAt: new Date().toISOString(),
        };
        return {
          ...prev,
          sheets: {
            ...prev.sheets,
            [prev.activeId]: updated,
          },
        };
      });
      touchSave();
    },
    [touchSave]
  );

  const updateRowField = useCallback(
    (rowId: string, field: 'position' | 'staffName' | 'shiftCode', value: string) => {
      const maxLen =
        field === 'shiftCode'
          ? BLUEPRINT_LIMITS.shiftCodeMax
          : field === 'position'
            ? BLUEPRINT_LIMITS.positionMax
            : BLUEPRINT_LIMITS.staffNameMax;
      const cleanVal = sanitizeBounded(value, maxLen);

      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyRowIds.add(rowId);

      updateActiveSheet((sheet) => ({
        ...sheet,
        rows: sheet.rows.map((row) =>
          row.id === rowId ? { ...row, [field]: cleanVal } : row
        ),
      }));
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const updateCommodityField = useCallback(
    (itemKey: string, field: 'qty' | 'r' | 'f' | 't', value: string) => {
      const cleanVal = sanitizeBounded(value, BLUEPRINT_LIMITS.stockValMax);
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyCommodityKeys.add(itemKey);

      updateActiveSheet((sheet) => {
        const currentMap = sheet.commodityValues ?? {};
        const prevEntry = currentMap[itemKey] ?? { qty: '', r: '', f: '', t: '' };
        const nextEntry = { ...prevEntry, [field]: cleanVal };

        if (field === 'r' || field === 'f') {
          const rStr = nextEntry.r.trim();
          const fStr = nextEntry.f.trim();
          if (rStr === '' && fStr === '') {
            nextEntry.t = '';
          } else {
            const sum = (Number(rStr || 0) || 0) + (Number(fStr || 0) || 0);
            nextEntry.t = sanitizeBounded(String(sum), BLUEPRINT_LIMITS.stockValMax);
          }
        }

        return {
          ...sheet,
          commodityValues: {
            ...currentMap,
            [itemKey]: nextEntry,
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const clearCommodityValues = useCallback(() => {
    const sheetId = storeRef.current.activeId;
    const current = storeRef.current.sheets[sheetId];
    const patch = getOrInitPatch(sheetId);
    for (const key of Object.keys(current?.commodityValues ?? {})) {
      patch.dirtyCommodityKeys.add(key);
    }
    for (const item of COMMODITY_ITEMS) {
      if (current?.commodityValues?.[item.key]) {
        patch.dirtyCommodityKeys.add(item.key);
      }
    }

    updateActiveSheet((sheet) => ({
      ...sheet,
      commodityValues: {},
    }));
  }, [getOrInitPatch, updateActiveSheet]);

  const updateGuestSupplyField = useCallback(
    (itemKey: string, field: 'awal' | 'add' | 'sisa', value: string) => {
      const cleanVal = sanitizeBounded(value, BLUEPRINT_LIMITS.stockValMax);
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyGuestSupplyKeys.add(itemKey);

      updateActiveSheet((sheet) => {
        const currentMap = sheet.guestSupplyValues ?? {};
        const prevEntry = currentMap[itemKey] ?? {
          awal: '',
          add: '',
          sisa: '',
          out: '',
        };
        const nextAwal = field === 'awal' ? cleanVal : prevEntry.awal;
        const nextAdd = field === 'add' ? cleanVal : prevEntry.add;
        const nextSisa = field === 'sisa' ? cleanVal : prevEntry.sisa;

        return {
          ...sheet,
          guestSupplyValues: {
            ...currentMap,
            [itemKey]: {
              awal: nextAwal,
              add: nextAdd,
              sisa: nextSisa,
              out: sanitizeBounded(
                computeGuestSupplyOut(nextAwal, nextAdd, nextSisa),
                BLUEPRINT_LIMITS.stockValMax
              ),
            },
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const clearGuestSupplyValues = useCallback(() => {
    const sheetId = storeRef.current.activeId;
    const current = storeRef.current.sheets[sheetId];
    const patch = getOrInitPatch(sheetId);
    for (const key of Object.keys(current?.guestSupplyValues ?? {})) {
      patch.dirtyGuestSupplyKeys.add(key);
    }
    for (const item of GUEST_SUPPLY_ITEMS) {
      if (current?.guestSupplyValues?.[item.key]) {
        patch.dirtyGuestSupplyKeys.add(item.key);
      }
    }

    updateActiveSheet((sheet) => {
      try {
        localStorage.removeItem(`${GUEST_SUPPLY_LEGACY_PREFIX}${sheet.isoDate}`);
      } catch {
        // Ignore storage errors
      }
      return {
        ...sheet,
        guestSupplyValues: {},
      };
    });
  }, [getOrInitPatch, updateActiveSheet]);

  const updateSuggestHoldRow = useCallback(
    (category: MenuStatusCategory, index: number, value: string) => {
      const cleanVal = sanitizeBounded(
        value,
        BLUEPRINT_LIMITS.menuItemNameMax
      ).toUpperCase();
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyMenuCategories.add(category);

      updateActiveSheet((sheet) => {
        const current = normalizeSuggestHoldValues(sheet.suggestHoldValues);
        const nextArr = [...current[category]];
        while (nextArr.length <= index) nextArr.push('');
        nextArr[index] = cleanVal;
        return {
          ...sheet,
          suggestHoldValues: {
            ...current,
            [category]: nextArr,
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const addSuggestHoldRow = useCallback(
    (category: MenuStatusCategory) => {
      updateActiveSheet((sheet) => {
        const current = normalizeSuggestHoldValues(sheet.suggestHoldValues);
        return {
          ...sheet,
          suggestHoldValues: {
            ...current,
            [category]: [...current[category], ''],
          },
        };
      });
    },
    [updateActiveSheet]
  );

  const removeSuggestHoldRow = useCallback(
    (category: MenuStatusCategory, index: number) => {
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyMenuCategories.add(category);

      updateActiveSheet((sheet) => {
        const current = normalizeSuggestHoldValues(sheet.suggestHoldValues);
        const nextArr = current[category].filter((_, idx) => idx !== index);
        return {
          ...sheet,
          suggestHoldValues: {
            ...current,
            [category]: nextArr,
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const clearSuggestHoldValues = useCallback(() => {
    const sheetId = storeRef.current.activeId;
    const patch = getOrInitPatch(sheetId);
    patch.dirtyMenuCategories.add('SUGGEST');
    patch.dirtyMenuCategories.add('HOLD');
    patch.dirtyMenuCategories.add('SOLD');

    updateActiveSheet((sheet) => {
      try {
        localStorage.removeItem(`${SUGGEST_HOLD_LEGACY_PREFIX}${sheet.isoDate}`);
      } catch {
        // Ignore storage errors
      }
      return {
        ...sheet,
        suggestHoldValues: createEmptySuggestHold(5),
      };
    });
  }, [getOrInitPatch, updateActiveSheet]);

  const updateBreakField = useCallback(
    (
      group: BreakGroupName,
      index: number,
      field: 'nama' | 'shift' | 'out' | 'in',
      value: string
    ) => {
      const cleanVal =
        field === 'nama'
          ? sanitizeBounded(value, BLUEPRINT_LIMITS.staffNameMax).toUpperCase()
          : field === 'shift'
            ? sanitizeBounded(value, BLUEPRINT_LIMITS.shiftCodeMax).toUpperCase()
            : sanitizeBounded(value, BLUEPRINT_LIMITS.timeMax);

      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyBreakGroups.add(group);

      updateActiveSheet((sheet) => {
        const current = normalizeBreakSchemeValues(sheet.breakValues);
        const nextArr = [...current[group]];
        while (nextArr.length <= index) {
          nextArr.push({ nama: '', shift: '', out: '', in: '' });
        }
        nextArr[index] = { ...nextArr[index], [field]: cleanVal };
        return {
          ...sheet,
          breakValues: {
            ...current,
            [group]: nextArr,
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const addBreakRow = useCallback(
    (group: BreakGroupName) => {
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyBreakGroups.add(group);
      const std = STANDARD_BREAK_TIMES[group];

      updateActiveSheet((sheet) => {
        const current = normalizeBreakSchemeValues(sheet.breakValues);
        return {
          ...sheet,
          breakValues: {
            ...current,
            [group]: [
              ...current[group],
              { nama: '', shift: '', out: std.out, in: std.in },
            ],
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const removeBreakRow = useCallback(
    (group: BreakGroupName, index: number) => {
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyBreakGroups.add(group);

      updateActiveSheet((sheet) => {
        const current = normalizeBreakSchemeValues(sheet.breakValues);
        const nextArr = current[group].filter((_, idx) => idx !== index);
        return {
          ...sheet,
          breakValues: {
            ...current,
            [group]: nextArr.length > 0 ? nextArr : [{ nama: '', shift: '', out: '', in: '' }],
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const autoFillBreakTimes = useCallback(() => {
    const patch = getOrInitPatch(storeRef.current.activeId);
    for (const grp of BREAK_GROUP_NAMES) {
      patch.dirtyBreakGroups.add(grp);
    }

    updateActiveSheet((sheet) => {
      const current = normalizeBreakSchemeValues(sheet.breakValues);
      const next: BreakSchemeValues = {
        'BREAK 1': current['BREAK 1'].map((r) => ({
          ...r,
          out: r.out.trim() || STANDARD_BREAK_TIMES['BREAK 1'].out,
          in: r.in.trim() || STANDARD_BREAK_TIMES['BREAK 1'].in,
        })),
        'BREAK 2': current['BREAK 2'].map((r) => ({
          ...r,
          out: r.out.trim() || STANDARD_BREAK_TIMES['BREAK 2'].out,
          in: r.in.trim() || STANDARD_BREAK_TIMES['BREAK 2'].in,
        })),
        'BREAK 3': current['BREAK 3'].map((r) => ({
          ...r,
          out: r.out.trim() || STANDARD_BREAK_TIMES['BREAK 3'].out,
          in: r.in.trim() || STANDARD_BREAK_TIMES['BREAK 3'].in,
        })),
        'BREAK 4': current['BREAK 4'].map((r) => ({
          ...r,
          out: r.out.trim() || STANDARD_BREAK_TIMES['BREAK 4'].out,
          in: r.in.trim() || STANDARD_BREAK_TIMES['BREAK 4'].in,
        })),
      };
      return {
        ...sheet,
        breakValues: next,
      };
    });
  }, [getOrInitPatch, updateActiveSheet]);

  const clearBreakValues = useCallback(() => {
    const sheetId = storeRef.current.activeId;
    const patch = getOrInitPatch(sheetId);
    for (const grp of BREAK_GROUP_NAMES) {
      patch.dirtyBreakGroups.add(grp);
    }

    updateActiveSheet((sheet) => ({
      ...sheet,
      breakValues: createEmptyBreakScheme(),
    }));
  }, [getOrInitPatch, updateActiveSheet]);

  const resetBreakToDefault = useCallback(() => {
    const sheetId = storeRef.current.activeId;
    const patch = getOrInitPatch(sheetId);
    for (const grp of BREAK_GROUP_NAMES) {
      patch.dirtyBreakGroups.add(grp);
    }

    updateActiveSheet((sheet) => ({
      ...sheet,
      breakValues: createDefaultBreakScheme(),
    }));
  }, [getOrInitPatch, updateActiveSheet]);

  const setBreakMode = useCallback(
    (mode: BreakMode) => {
      updateActiveSheet((sheet) => ({
        ...sheet,
        breakMode: mode,
      }));
    },
    [updateActiveSheet]
  );

  const updateBreakOverride = useCallback(
    (
      staffName: string,
      field: 'out' | 'in' | 'breakGroup',
      value: string
    ) => {
      const cleanName = sanitizeBounded(
        staffName,
        BLUEPRINT_LIMITS.staffNameMax
      ).toUpperCase();
      if (!cleanName) return;

      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyBreakOverrideNames.add(cleanName);

      updateActiveSheet((sheet) => {
        const currentOverrides = sheet.breakOverrides ?? {};
        const computed = computeAutoBreakFromRoster(
          sheet.rows,
          currentOverrides
        );
        let currentEntry:
          | { breakGroup: BreakGroupName; shift: string; out: string; in: string }
          | undefined;

        for (const grp of BREAK_GROUP_NAMES) {
          const found = computed[grp].find((r) => r.nama === cleanName);
          if (found) {
            currentEntry = {
              breakGroup: grp,
              shift: found.shift,
              out: found.out,
              in: found.in,
            };
            break;
          }
        }

        const existing = currentOverrides[cleanName];
        const base = existing ?? currentEntry;
        if (!base) return sheet;

        const nextOverride = {
          breakGroup:
            field === 'breakGroup'
              ? (value as BreakGroupName)
              : base.breakGroup,
          shift: base.shift,
          out:
            field === 'out'
              ? sanitizeBounded(value, BLUEPRINT_LIMITS.timeMax)
              : base.out,
          in:
            field === 'in'
              ? sanitizeBounded(value, BLUEPRINT_LIMITS.timeMax)
              : base.in,
        };

        return {
          ...sheet,
          breakOverrides: {
            ...currentOverrides,
            [cleanName]: nextOverride,
          },
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const clearSingleBreakOverride = useCallback(
    (staffName: string) => {
      const cleanName = sanitizeBounded(
        staffName,
        BLUEPRINT_LIMITS.staffNameMax
      ).toUpperCase();
      if (!cleanName) return;

      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyBreakOverrideNames.add(cleanName);

      updateActiveSheet((sheet) => {
        if (!sheet.breakOverrides || !sheet.breakOverrides[cleanName]) {
          return sheet;
        }
        const nextOverrides = { ...sheet.breakOverrides };
        delete nextOverrides[cleanName];
        return {
          ...sheet,
          breakOverrides: nextOverrides,
        };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const clearAllBreakOverrides = useCallback(() => {
    const sheetId = storeRef.current.activeId;
    const current = storeRef.current.sheets[sheetId];
    const patch = getOrInitPatch(sheetId);
    for (const name of Object.keys(current?.breakOverrides ?? {})) {
      patch.dirtyBreakOverrideNames.add(name);
    }

    updateActiveSheet((sheet) => ({
      ...sheet,
      breakOverrides: {},
    }));
  }, [getOrInitPatch, updateActiveSheet]);

  const updateDateLabel = useCallback(
    (dateLabel: string) => {
      const clean = sanitizeBounded(dateLabel, BLUEPRINT_LIMITS.dateLabelMax);
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.metaDirty = true;

      updateActiveSheet((sheet) => ({
        ...sheet,
        dateLabel: clean,
      }));
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const updateOutletName = useCallback(
    (outletName: string) => {
      const clean = sanitizeBounded(outletName, BLUEPRINT_LIMITS.outletNameMax);
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.metaDirty = true;

      updateActiveSheet((sheet) => ({
        ...sheet,
        outletName: clean,
      }));
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const switchToIsoDate = useCallback(
    (isoDate: string, copyFromCurrent = true): { carriedFromLabel: string | null } => {
      if (!isoDate) return { carriedFromLabel: null };

      let carriedFromLabel: string | null = null;
      let mutated = false;

      setStore((prev) => {
        const existing = prev.sheets[isoDate];
        if (existing) {
          if (!hasAnyGuestSupplyData(existing.guestSupplyValues)) {
            const prevWithStock = findPreviousSheetWithStock(prev.sheets, isoDate);
            if (prevWithStock?.guestSupplyValues) {
              carriedFromLabel =
                formatIndonesianDate(prevWithStock.isoDate) ||
                prevWithStock.dateLabel;
              const carried = createCarryOverFromPrevious(
                prevWithStock.guestSupplyValues
              );
              const patch = getOrInitPatch(isoDate);
              for (const k of Object.keys(carried)) {
                patch.dirtyGuestSupplyKeys.add(k);
              }
              mutated = true;
              return {
                activeId: isoDate,
                sheets: {
                  ...prev.sheets,
                  [isoDate]: {
                    ...existing,
                    guestSupplyValues: carried,
                    updatedAt: new Date().toISOString(),
                  },
                },
              };
            }
          }
          return { ...prev, activeId: isoDate };
        }

        const source = prev.sheets[prev.activeId] ?? createDefaultSheet();
        const dateLabel = formatIsoToEnglishDate(isoDate);
        const baseRows: RosterRow[] = copyFromCurrent
          ? source.rows.map((r) => ({ ...r, id: createRowId('row') }))
          : createDefaultSheet().rows;

        let initialGuestValues = loadLegacyGuestSupplyMap(isoDate);
        if (!hasAnyGuestSupplyData(initialGuestValues)) {
          const prevWithStock = findPreviousSheetWithStock(prev.sheets, isoDate);
          if (prevWithStock?.guestSupplyValues) {
            initialGuestValues = createCarryOverFromPrevious(
              prevWithStock.guestSupplyValues
            );
            carriedFromLabel =
              formatIndonesianDate(prevWithStock.isoDate) ||
              prevWithStock.dateLabel;
          }
        }

        const newSheet: RosterSheet = {
          id: isoDate,
          isoDate,
          dateLabel,
          outletName: source.outletName,
          rows: baseRows,
          commodityValues: {},
          guestSupplyValues: initialGuestValues,
          suggestHoldValues: loadLegacySuggestHold(isoDate),
          breakValues: loadLegacyBreakScheme(isoDate),
          breakOverrides: loadLegacyBreakOverrides(isoDate),
          updatedAt: new Date().toISOString(),
        };

        const patch = getOrInitPatch(isoDate);
        patch.metaDirty = true;
        mutated = true;

        return {
          activeId: isoDate,
          sheets: {
            ...prev.sheets,
            [isoDate]: newSheet,
          },
        };
      });

      if (mutated) {
        touchSave();
      }
      return { carriedFromLabel };
    },
    [getOrInitPatch, touchSave]
  );

  const stepIsoDate = useCallback(
    (deltaDays: number) => {
      const targetIso = shiftIsoDate(
        activeSheet.isoDate || DEFAULT_ISO_DATE,
        deltaDays
      );
      const result = switchToIsoDate(targetIso, true);
      return { isoDate: targetIso, ...result };
    },
    [activeSheet.isoDate, switchToIsoDate]
  );

  const applyCarryOverFromPrevious = useCallback((): string | null => {
    let sourceLabel: string | null = null;
    setStore((prev) => {
      const current = prev.sheets[prev.activeId];
      if (!current) return prev;
      const prevWithStock = findPreviousSheetWithStock(
        prev.sheets,
        current.isoDate
      );
      if (!prevWithStock?.guestSupplyValues) return prev;
      sourceLabel =
        formatIndonesianDate(prevWithStock.isoDate) || prevWithStock.dateLabel;
      const carried = createCarryOverFromPrevious(prevWithStock.guestSupplyValues);
      const merged: GuestSupplyValuesMap = { ...carried };
      for (const [key, entry] of Object.entries(current.guestSupplyValues ?? {})) {
        const awal = carried[key]?.awal ?? entry.awal;
        merged[key] = {
          awal,
          add: entry.add,
          sisa: entry.sisa,
          out: computeGuestSupplyOut(awal, entry.add, entry.sisa),
        };
      }
      const patch = getOrInitPatch(prev.activeId);
      for (const key of Object.keys(merged)) {
        patch.dirtyGuestSupplyKeys.add(key);
      }
      return {
        ...prev,
        sheets: {
          ...prev.sheets,
          [prev.activeId]: {
            ...current,
            guestSupplyValues: merged,
            updatedAt: new Date().toISOString(),
          },
        },
      };
    });
    touchSave();
    return sourceLabel;
  }, [getOrInitPatch, touchSave]);

  const selectSavedSheet = useCallback(
    (sheetId: string) => {
      switchToIsoDate(sheetId, true);
    },
    [switchToIsoDate]
  );

  const duplicateToNextDay = useCallback(() => {
    const nextIso = getNextIsoDate(activeSheet.isoDate || DEFAULT_ISO_DATE);
    const result = switchToIsoDate(nextIso, true);
    return { nextIso, ...result };
  }, [activeSheet.isoDate, switchToIsoDate]);

  const deleteSavedSheet = useCallback(
    (sheetId: string) => {
      setStore((prev) => {
        const keys = Object.keys(prev.sheets);
        if (keys.length <= 1) return prev;
        const nextSheets = { ...prev.sheets };
        delete nextSheets[sheetId];
        const nextActiveId =
          prev.activeId === sheetId ? Object.keys(nextSheets)[0] : prev.activeId;
        return {
          activeId: nextActiveId,
          sheets: nextSheets,
        };
      });

      delete dirtyPatchesRef.current[sheetId];
      if (authReady && uid && isVerified && trackersRef.current[sheetId]?.existsRemotely) {
        const tracker = trackersRef.current[sheetId];
        delete trackersRef.current[sheetId];
        hydratedSheetsRef.current.delete(sheetId);
        void deleteSheetFromFirestore(uid, sheetId, tracker).catch((err) => {
          reportAsyncError(err instanceof Error ? err : new Error(String(err)));
        });
      }

      setLastSavedAt(new Date().toISOString());
    },
    [authReady, uid, isVerified, reportAsyncError]
  );

  const addRow = useCallback(
    (type: RosterRowType, afterRowId?: string) => {
      const newRow: RosterRow =
        type === 'section'
          ? {
              id: createRowId('sec'),
              type: 'section',
              position: 'SECTION',
              staffName: 'NEW SECTION',
              shiftCode: '',
            }
          : type === 'empty'
            ? {
                id: createRowId('emp'),
                type: 'empty',
                position: '',
                staffName: '',
                shiftCode: '',
              }
            : {
                id: createRowId('role'),
                type: 'role',
                position: 'NEW POSITION',
                staffName: '',
                shiftCode: '(P)',
              };

      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyRowIds.add(newRow.id);

      updateActiveSheet((sheet) => {
        if (!afterRowId) {
          return { ...sheet, rows: [...sheet.rows, newRow] };
        }
        const idx = sheet.rows.findIndex((r) => r.id === afterRowId);
        if (idx === -1) {
          return { ...sheet, rows: [...sheet.rows, newRow] };
        }
        const nextRows = [...sheet.rows];
        nextRows.splice(idx + 1, 0, newRow);
        for (let i = idx + 1; i < nextRows.length; i++) {
          patch.dirtyRowIds.add(nextRows[i].id);
        }
        return { ...sheet, rows: nextRows };
      });
      return newRow.id;
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const removeRow = useCallback(
    (rowId: string) => {
      const patch = getOrInitPatch(storeRef.current.activeId);
      patch.dirtyRowIds.delete(rowId);
      patch.deletedRowIds.add(rowId);

      updateActiveSheet((sheet) => ({
        ...sheet,
        rows: sheet.rows.filter((r) => r.id !== rowId),
      }));
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const moveRow = useCallback(
    (rowId: string, direction: 'up' | 'down') => {
      const patch = getOrInitPatch(storeRef.current.activeId);

      updateActiveSheet((sheet) => {
        const idx = sheet.rows.findIndex((r) => r.id === rowId);
        if (idx === -1) return sheet;
        const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= sheet.rows.length) return sheet;
        const nextRows = [...sheet.rows];
        const [moved] = nextRows.splice(idx, 1);
        nextRows.splice(targetIdx, 0, moved);
        patch.dirtyRowIds.add(nextRows[idx].id);
        patch.dirtyRowIds.add(nextRows[targetIdx].id);
        return { ...sheet, rows: nextRows };
      });
    },
    [getOrInitPatch, updateActiveSheet]
  );

  const resetActiveToDefault = useCallback(() => {
    const fresh = createDefaultSheet();
    const prevSheet = storeRef.current.sheets[fresh.id];
    const patch = getOrInitPatch(fresh.id);
    patch.metaDirty = true;
    for (const oldRow of prevSheet?.rows ?? []) {
      patch.deletedRowIds.add(oldRow.id);
    }
    for (const r of fresh.rows) {
      patch.deletedRowIds.delete(r.id);
      patch.dirtyRowIds.add(r.id);
    }
    for (const k of Object.keys(prevSheet?.commodityValues ?? {})) {
      patch.dirtyCommodityKeys.add(k);
    }
    for (const k of Object.keys(prevSheet?.guestSupplyValues ?? {})) {
      patch.dirtyGuestSupplyKeys.add(k);
    }
    patch.dirtyMenuCategories.add('SUGGEST');
    patch.dirtyMenuCategories.add('HOLD');
    patch.dirtyMenuCategories.add('SOLD');
    for (const grp of BREAK_GROUP_NAMES) {
      patch.dirtyBreakGroups.add(grp);
    }
    for (const name of Object.keys(prevSheet?.breakOverrides ?? {})) {
      patch.dirtyBreakOverrideNames.add(name);
    }

    setStore((prev) => ({
      activeId: fresh.id,
      sheets: {
        ...prev.sheets,
        [fresh.id]: {
          ...fresh,
          commodityValues: {},
          guestSupplyValues: {},
          suggestHoldValues: createEmptySuggestHold(5),
          breakValues: createDefaultBreakScheme(),
          breakOverrides: {},
          breakMode: 'auto',
        },
      },
    }));
    touchSave();
  }, [getOrInitPatch, touchSave]);

  return {
    activeSheet,
    savedSheets,
    lastSavedAt,
    cloudStatus,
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
  };
}
