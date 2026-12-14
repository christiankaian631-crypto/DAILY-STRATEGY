import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  BreakGroupName,
  BreakOverridesMap,
  BreakRowEntry,
  BreakSchemeValues,
  CommodityValuesMap,
  GuestSupplyValuesMap,
  MenuStatusCategory,
  RosterRow,
  RosterRowType,
  RosterSheet,
  SuggestHoldValues,
} from '../types/roster';
import {
  BLUEPRINT_LIMITS,
  buildSheetId,
  sanitizeBounded,
  sanitizeBreakEntryPayload,
  sanitizeCommodityEntryPayload,
  sanitizeGuestSupplyEntryPayload,
  sanitizeMenuStatusEntryPayload,
  sanitizeRosterRowPayload,
  sanitizeSheetMeta,
  toSafeDocId,
} from '../utils/firestoreValidation';

export interface HydratedSheetTracker {
  existsRemotely: boolean;
  rowIds: Set<string>;
  commodityIds: Set<string>;
  guestSupplyIds: Set<string>;
  menuStatusIds: Set<string>;
  breakIds: Set<string>;
  breakOverrideIds: Set<string>;
}

const MENU_CATEGORIES: MenuStatusCategory[] = ['SUGGEST', 'HOLD', 'SOLD'];

function reconstructSuggestHoldValues(
  buckets: Record<MenuStatusCategory, { sortOrder: number; itemName: string }[]>
): SuggestHoldValues | undefined {
  const hasAny = MENU_CATEGORIES.some((c) => buckets[c].length > 0);
  if (!hasAny) return undefined;

  const buildArr = (items: { sortOrder: number; itemName: string }[]) => {
    const maxIdx = items.reduce((m, item) => Math.max(m, item.sortOrder), -1);
    const len = Math.max(5, maxIdx + 1);
    const arr = Array.from({ length: len }, () => '');
    for (const item of items) {
      if (item.sortOrder >= 0 && item.sortOrder < arr.length) {
        arr[item.sortOrder] = item.itemName;
      }
    }
    return arr;
  };

  return {
    SUGGEST: buildArr(buckets.SUGGEST),
    HOLD: buildArr(buckets.HOLD),
    SOLD: buildArr(buckets.SOLD),
  };
}

const BREAK_GROUPS: BreakGroupName[] = ['BREAK 1', 'BREAK 2', 'BREAK 3', 'BREAK 4'];

function getBreakGroupPrefix(group: BreakGroupName): string {
  return group === 'BREAK 1'
    ? 'B1_'
    : group === 'BREAK 2'
      ? 'B2_'
      : group === 'BREAK 3'
        ? 'B3_'
        : 'B4_';
}

function reconstructBreakValues(
  buckets: Record<
    BreakGroupName,
    { sortOrder: number; entry: BreakRowEntry }[]
  >
): BreakSchemeValues | undefined {
  const hasAny = BREAK_GROUPS.some((g) => buckets[g].length > 0);
  if (!hasAny) return undefined;

  const buildArr = (
    items: { sortOrder: number; entry: BreakRowEntry }[],
    minLen: number
  ): BreakRowEntry[] => {
    const maxIdx = items.reduce((m, item) => Math.max(m, item.sortOrder), -1);
    const len = Math.max(minLen, maxIdx + 1);
    const arr: BreakRowEntry[] = Array.from({ length: len }, () => ({
      nama: '',
      shift: '',
      out: '',
      in: '',
    }));
    for (const item of items) {
      if (item.sortOrder >= 0 && item.sortOrder < arr.length) {
        arr[item.sortOrder] = item.entry;
      }
    }
    return arr;
  };

  return {
    'BREAK 1': buildArr(buckets['BREAK 1'], 4),
    'BREAK 2': buildArr(buckets['BREAK 2'], 3),
    'BREAK 3': buildArr(buckets['BREAK 3'], 4),
    'BREAK 4': buildArr(buckets['BREAK 4'], 2),
  };
}

export async function fetchUserDailySheetHeaders(
  uid: string
): Promise<RosterSheet[]> {
  const safeUid = toSafeDocId(uid, 'user');
  const path = 'dailySheets';
  try {
    const q = query(
      collection(db, path),
      where('ownerId', '==', safeUid),
      limit(45)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const data = docSnap.data();
      return {
        id: String(data.isoDate || docSnap.id),
        isoDate: String(data.isoDate || ''),
        dateLabel: String(data.dateLabel || ''),
        outletName: String(data.outletName || 'JUSTUS STEAK HOUSE CIBUBUR'),
        rows: [],
        commodityValues: {},
        guestSupplyValues: {},
        updatedAt:
          typeof data.updatedAt?.toDate === 'function'
            ? data.updatedAt.toDate().toISOString()
            : new Date().toISOString(),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchSheetSubcollections(
  uid: string,
  isoDate: string
): Promise<{
  rows: RosterRow[];
  commodityValues: CommodityValuesMap;
  guestSupplyValues: GuestSupplyValuesMap;
  suggestHoldValues?: SuggestHoldValues;
  breakValues?: BreakSchemeValues;
  breakOverrides?: BreakOverridesMap;
  tracker: HydratedSheetTracker;
}> {
  const safeUid = toSafeDocId(uid, 'user');
  const sheetId = buildSheetId(safeUid, isoDate);

  const tracker: HydratedSheetTracker = {
    existsRemotely: true,
    rowIds: new Set<string>(),
    commodityIds: new Set<string>(),
    guestSupplyIds: new Set<string>(),
    menuStatusIds: new Set<string>(),
    breakIds: new Set<string>(),
    breakOverrideIds: new Set<string>(),
  };

  // 1. Fetch Roster Rows
  const rowsPath = `dailySheets/${sheetId}/rosterRows`;
  let rows: RosterRow[] = [];
  try {
    const rowsQuery = query(
      collection(db, 'dailySheets', sheetId, 'rosterRows'),
      where('ownerId', '==', safeUid),
      orderBy('sortOrder', 'asc'),
      limit(150)
    );
    const rowsSnap = await getDocs(rowsQuery);
    rows = rowsSnap.docs.map((d) => {
      const data = d.data();
      tracker.rowIds.add(d.id);
      const rawType = String(data.type || 'role');
      const type: RosterRowType =
        rawType === 'section' || rawType === 'empty' ? rawType : 'role';
      return {
        id: d.id,
        type,
        position: String(data.position ?? ''),
        staffName: String(data.staffName ?? ''),
        shiftCode: String(data.shiftCode ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, rowsPath);
  }

  // 2. Fetch Commodity Entries
  const comPath = `dailySheets/${sheetId}/commodityEntries`;
  const commodityValues: CommodityValuesMap = {};
  try {
    const comQuery = query(
      collection(db, 'dailySheets', sheetId, 'commodityEntries'),
      where('ownerId', '==', safeUid),
      limit(100)
    );
    const comSnap = await getDocs(comQuery);
    for (const d of comSnap.docs) {
      const data = d.data();
      tracker.commodityIds.add(d.id);
      const itemKey = String(data.itemKey || d.id);
      commodityValues[itemKey] = {
        qty: String(data.qty ?? ''),
        r: String(data.r ?? ''),
        f: String(data.f ?? ''),
        t: String(data.t ?? ''),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, comPath);
  }

  // 3. Fetch Guest Supply Entries
  const guestPath = `dailySheets/${sheetId}/guestSupplyEntries`;
  const guestSupplyValues: GuestSupplyValuesMap = {};
  try {
    const guestQuery = query(
      collection(db, 'dailySheets', sheetId, 'guestSupplyEntries'),
      where('ownerId', '==', safeUid),
      limit(100)
    );
    const guestSnap = await getDocs(guestQuery);
    for (const d of guestSnap.docs) {
      const data = d.data();
      tracker.guestSupplyIds.add(d.id);
      const itemKey = String(data.itemKey || d.id);
      guestSupplyValues[itemKey] = {
        awal: String(data.awal ?? ''),
        add: String(data.add ?? ''),
        sisa: String(data.sisa ?? ''),
        out: String(data.out ?? ''),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, guestPath);
  }

  // 4. Fetch Menu Status (Suggest / Hold / Sold Out) Entries
  const menuPath = `dailySheets/${sheetId}/menuStatusEntries`;
  const buckets: Record<
    MenuStatusCategory,
    { sortOrder: number; itemName: string }[]
  > = {
    SUGGEST: [],
    HOLD: [],
    SOLD: [],
  };
  try {
    const menuQuery = query(
      collection(db, 'dailySheets', sheetId, 'menuStatusEntries'),
      where('ownerId', '==', safeUid),
      limit(200)
    );
    const menuSnap = await getDocs(menuQuery);
    for (const d of menuSnap.docs) {
      const data = d.data();
      tracker.menuStatusIds.add(d.id);
      const cat = String(data.category || 'SUGGEST') as MenuStatusCategory;
      if (cat === 'SUGGEST' || cat === 'HOLD' || cat === 'SOLD') {
        buckets[cat].push({
          sortOrder: Number(data.sortOrder ?? 0),
          itemName: String(data.itemName ?? ''),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, menuPath);
  }

  // 5. Fetch Skema Break & Override Entries
  const breakPath = `dailySheets/${sheetId}/breakEntries`;
  const breakBuckets: Record<
    BreakGroupName,
    { sortOrder: number; entry: BreakRowEntry }[]
  > = {
    'BREAK 1': [],
    'BREAK 2': [],
    'BREAK 3': [],
    'BREAK 4': [],
  };
  const breakOverrides: BreakOverridesMap = {};
  try {
    const breakQuery = query(
      collection(db, 'dailySheets', sheetId, 'breakEntries'),
      where('ownerId', '==', safeUid),
      limit(150)
    );
    const breakSnap = await getDocs(breakQuery);
    for (const d of breakSnap.docs) {
      const data = d.data();
      const grp = String(data.breakGroup || 'BREAK 1') as BreakGroupName;
      if (
        grp !== 'BREAK 1' &&
        grp !== 'BREAK 2' &&
        grp !== 'BREAK 3' &&
        grp !== 'BREAK 4'
      ) {
        continue;
      }

      if (d.id.startsWith('OVR_')) {
        tracker.breakOverrideIds.add(d.id);
        const staffName = String(data.staffName ?? '').trim().toUpperCase();
        if (staffName) {
          breakOverrides[staffName] = {
            breakGroup: grp,
            shift: String(data.shiftCode ?? ''),
            out: String(data.timeOut ?? ''),
            in: String(data.timeIn ?? ''),
          };
        }
      } else {
        tracker.breakIds.add(d.id);
        breakBuckets[grp].push({
          sortOrder: Number(data.sortOrder ?? 0),
          entry: {
            nama: String(data.staffName ?? ''),
            shift: String(data.shiftCode ?? ''),
            out: String(data.timeOut ?? ''),
            in: String(data.timeIn ?? ''),
          },
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, breakPath);
  }

  return {
    rows,
    commodityValues,
    guestSupplyValues,
    suggestHoldValues: reconstructSuggestHoldValues(buckets),
    breakValues: reconstructBreakValues(breakBuckets),
    breakOverrides:
      Object.keys(breakOverrides).length > 0 ? breakOverrides : undefined,
    tracker,
  };
}

export async function createFullSheetInFirestore(
  uid: string,
  sheet: RosterSheet
): Promise<HydratedSheetTracker> {
  const safeUid = toSafeDocId(uid, 'user');
  const sheetId = buildSheetId(safeUid, sheet.isoDate);
  const sheetPath = `dailySheets/${sheetId}`;

  const tracker: HydratedSheetTracker = {
    existsRemotely: true,
    rowIds: new Set<string>(),
    commodityIds: new Set<string>(),
    guestSupplyIds: new Set<string>(),
    menuStatusIds: new Set<string>(),
    breakIds: new Set<string>(),
    breakOverrideIds: new Set<string>(),
  };

  try {
    const batch = writeBatch(db);
    const sheetRef = doc(db, 'dailySheets', sheetId);
    const meta = sanitizeSheetMeta({
      ownerId: safeUid,
      isoDate: sheet.isoDate,
      dateLabel: sheet.dateLabel,
      outletName: sheet.outletName,
      status: 'draft',
    });

    batch.set(sheetRef, {
      ...meta,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    sheet.rows.forEach((row, index) => {
      const { id, data } = sanitizeRosterRowPayload(safeUid, row, index);
      tracker.rowIds.add(id);
      batch.set(doc(db, 'dailySheets', sheetId, 'rosterRows', id), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    for (const [itemKey, entry] of Object.entries(sheet.commodityValues ?? {})) {
      if (!entry.qty && !entry.r && !entry.f && !entry.t) continue;
      const { id, data } = sanitizeCommodityEntryPayload(safeUid, itemKey, entry);
      tracker.commodityIds.add(id);
      batch.set(doc(db, 'dailySheets', sheetId, 'commodityEntries', id), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    for (const [itemKey, entry] of Object.entries(sheet.guestSupplyValues ?? {})) {
      if (!entry.awal && !entry.add && !entry.sisa && !entry.out) continue;
      const { id, data } = sanitizeGuestSupplyEntryPayload(safeUid, itemKey, entry);
      tracker.guestSupplyIds.add(id);
      batch.set(doc(db, 'dailySheets', sheetId, 'guestSupplyEntries', id), {
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (sheet.suggestHoldValues) {
      for (const cat of MENU_CATEGORIES) {
        const items = sheet.suggestHoldValues[cat] ?? [];
        items.forEach((itemName, index) => {
          if (!itemName.trim()) return;
          const { id, data } = sanitizeMenuStatusEntryPayload(
            safeUid,
            cat,
            index,
            itemName
          );
          tracker.menuStatusIds.add(id);
          batch.set(doc(db, 'dailySheets', sheetId, 'menuStatusEntries', id), {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }
    }

    if (sheet.breakValues) {
      for (const grp of BREAK_GROUPS) {
        const entries = sheet.breakValues[grp] ?? [];
        entries.forEach((entry, index) => {
          if (
            !entry.nama.trim() &&
            !entry.shift.trim() &&
            !entry.out.trim() &&
            !entry.in.trim()
          ) {
            return;
          }
          const { id, data } = sanitizeBreakEntryPayload(
            safeUid,
            grp,
            index,
            entry
          );
          tracker.breakIds.add(id);
          batch.set(doc(db, 'dailySheets', sheetId, 'breakEntries', id), {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });
      }
    }

    if (sheet.breakOverrides) {
      for (const [staffName, ovr] of Object.entries(sheet.breakOverrides)) {
        const cleanName = sanitizeBounded(
          staffName,
          BLUEPRINT_LIMITS.staffNameMax
        ).toUpperCase();
        if (!cleanName) continue;
        const ovrId = `OVR_${toSafeDocId(cleanName, 'staff')}`.slice(
          0,
          BLUEPRINT_LIMITS.idMax
        );
        tracker.breakOverrideIds.add(ovrId);
        batch.set(doc(db, 'dailySheets', sheetId, 'breakEntries', ovrId), {
          ownerId: safeUid,
          breakGroup: ovr.breakGroup,
          sortOrder: 0,
          staffName: cleanName,
          shiftCode: sanitizeBounded(
            ovr.shift ?? '',
            BLUEPRINT_LIMITS.shiftCodeMax
          ).toUpperCase(),
          timeOut: sanitizeBounded(ovr.out ?? '', BLUEPRINT_LIMITS.timeMax),
          timeIn: sanitizeBounded(ovr.in ?? '', BLUEPRINT_LIMITS.timeMax),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    return tracker;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sheetPath);
  }
}

export interface SheetDirtyPatch {
  metaDirty: boolean;
  dirtyRowIds: Set<string>;
  deletedRowIds: Set<string>;
  dirtyCommodityKeys: Set<string>;
  dirtyGuestSupplyKeys: Set<string>;
  dirtyMenuCategories: Set<MenuStatusCategory>;
  dirtyBreakGroups: Set<BreakGroupName>;
  dirtyBreakOverrideNames: Set<string>;
}

export async function flushSheetPatchToFirestore(
  uid: string,
  sheet: RosterSheet,
  patch: SheetDirtyPatch,
  tracker: HydratedSheetTracker | undefined
): Promise<HydratedSheetTracker> {
  if (!tracker || !tracker.existsRemotely) {
    return createFullSheetInFirestore(uid, sheet);
  }

  const safeUid = toSafeDocId(uid, 'user');
  const sheetId = buildSheetId(safeUid, sheet.isoDate);
  const sheetPath = `dailySheets/${sheetId}`;

  try {
    const batch = writeBatch(db);
    let opCount = 0;

    if (patch.metaDirty) {
      const meta = sanitizeSheetMeta({
        ownerId: safeUid,
        isoDate: sheet.isoDate,
        dateLabel: sheet.dateLabel,
        outletName: sheet.outletName,
        status: 'draft',
      });
      batch.update(doc(db, 'dailySheets', sheetId), {
        dateLabel: meta.dateLabel,
        outletName: meta.outletName,
        updatedAt: serverTimestamp(),
      });
      opCount += 1;
    }

    for (const rowId of patch.deletedRowIds) {
      const safeRowId = toSafeDocId(rowId, 'row');
      if (!tracker.rowIds.has(safeRowId)) continue;
      batch.delete(doc(db, 'dailySheets', sheetId, 'rosterRows', safeRowId));
      tracker.rowIds.delete(safeRowId);
      opCount += 1;
    }

    sheet.rows.forEach((row, index) => {
      const safeRowId = toSafeDocId(row.id, `row_${index}`);
      if (!patch.dirtyRowIds.has(row.id) && !patch.dirtyRowIds.has(safeRowId)) {
        return;
      }
      const { id, data } = sanitizeRosterRowPayload(safeUid, row, index);
      const ref = doc(db, 'dailySheets', sheetId, 'rosterRows', id);
      if (tracker.rowIds.has(id)) {
        batch.update(ref, {
          sortOrder: data.sortOrder,
          type: data.type,
          position: data.position,
          staffName: data.staffName,
          shiftCode: data.shiftCode,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tracker.rowIds.add(id);
      }
      opCount += 1;
    });

    for (const itemKey of patch.dirtyCommodityKeys) {
      const entry = sheet.commodityValues?.[itemKey] ?? {
        qty: '',
        r: '',
        f: '',
        t: '',
      };
      const { id, data } = sanitizeCommodityEntryPayload(safeUid, itemKey, entry);
      const ref = doc(db, 'dailySheets', sheetId, 'commodityEntries', id);
      if (tracker.commodityIds.has(id)) {
        batch.update(ref, {
          qty: data.qty,
          r: data.r,
          f: data.f,
          t: data.t,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tracker.commodityIds.add(id);
      }
      opCount += 1;
    }

    for (const itemKey of patch.dirtyGuestSupplyKeys) {
      const entry = sheet.guestSupplyValues?.[itemKey] ?? {
        awal: '',
        add: '',
        sisa: '',
        out: '',
      };
      const { id, data } = sanitizeGuestSupplyEntryPayload(safeUid, itemKey, entry);
      const ref = doc(db, 'dailySheets', sheetId, 'guestSupplyEntries', id);
      if (tracker.guestSupplyIds.has(id)) {
        batch.update(ref, {
          awal: data.awal,
          add: data.add,
          sisa: data.sisa,
          out: data.out,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tracker.guestSupplyIds.add(id);
      }
      opCount += 1;
    }

    for (const cat of patch.dirtyMenuCategories) {
      const items = sheet.suggestHoldValues?.[cat] ?? [];
      const activeIdsForCat = new Set<string>();

      items.forEach((itemName, index) => {
        if (!itemName.trim()) return;
        const { id, data } = sanitizeMenuStatusEntryPayload(
          safeUid,
          cat,
          index,
          itemName
        );
        activeIdsForCat.add(id);
        const ref = doc(db, 'dailySheets', sheetId, 'menuStatusEntries', id);
        if (tracker.menuStatusIds.has(id)) {
          batch.update(ref, {
            category: data.category,
            sortOrder: data.sortOrder,
            itemName: data.itemName,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tracker.menuStatusIds.add(id);
        }
        opCount += 1;
      });

      for (const existingId of Array.from(tracker.menuStatusIds)) {
        if (existingId.startsWith(`${cat}_`) && !activeIdsForCat.has(existingId)) {
          batch.delete(
            doc(db, 'dailySheets', sheetId, 'menuStatusEntries', existingId)
          );
          tracker.menuStatusIds.delete(existingId);
          opCount += 1;
        }
      }
    }

    for (const grp of patch.dirtyBreakGroups) {
      const entries = sheet.breakValues?.[grp] ?? [];
      const activeIdsForGroup = new Set<string>();
      const prefix = getBreakGroupPrefix(grp);

      entries.forEach((entry, index) => {
        if (
          !entry.nama.trim() &&
          !entry.shift.trim() &&
          !entry.out.trim() &&
          !entry.in.trim()
        ) {
          return;
        }
        const { id, data } = sanitizeBreakEntryPayload(
          safeUid,
          grp,
          index,
          entry
        );
        activeIdsForGroup.add(id);
        const ref = doc(db, 'dailySheets', sheetId, 'breakEntries', id);
        if (tracker.breakIds.has(id)) {
          batch.update(ref, {
            breakGroup: data.breakGroup,
            sortOrder: data.sortOrder,
            staffName: data.staffName,
            shiftCode: data.shiftCode,
            timeOut: data.timeOut,
            timeIn: data.timeIn,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ...data,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          tracker.breakIds.add(id);
        }
        opCount += 1;
      });

      for (const existingId of Array.from(tracker.breakIds)) {
        if (
          existingId.startsWith(prefix) &&
          !activeIdsForGroup.has(existingId)
        ) {
          batch.delete(
            doc(db, 'dailySheets', sheetId, 'breakEntries', existingId)
          );
          tracker.breakIds.delete(existingId);
          opCount += 1;
        }
      }
    }

    for (const staffName of patch.dirtyBreakOverrideNames) {
      const cleanName = sanitizeBounded(
        staffName,
        BLUEPRINT_LIMITS.staffNameMax
      ).toUpperCase();
      if (!cleanName) continue;
      const ovrId = `OVR_${toSafeDocId(cleanName, 'staff')}`.slice(
        0,
        BLUEPRINT_LIMITS.idMax
      );
      const ovr = sheet.breakOverrides?.[cleanName];
      const ref = doc(db, 'dailySheets', sheetId, 'breakEntries', ovrId);

      if (!ovr) {
        if (tracker.breakOverrideIds.has(ovrId)) {
          batch.delete(ref);
          tracker.breakOverrideIds.delete(ovrId);
          opCount += 1;
        }
        continue;
      }

      if (tracker.breakOverrideIds.has(ovrId)) {
        batch.update(ref, {
          breakGroup: ovr.breakGroup,
          sortOrder: 0,
          staffName: cleanName,
          shiftCode: sanitizeBounded(
            ovr.shift ?? '',
            BLUEPRINT_LIMITS.shiftCodeMax
          ).toUpperCase(),
          timeOut: sanitizeBounded(ovr.out ?? '', BLUEPRINT_LIMITS.timeMax),
          timeIn: sanitizeBounded(ovr.in ?? '', BLUEPRINT_LIMITS.timeMax),
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(ref, {
          ownerId: safeUid,
          breakGroup: ovr.breakGroup,
          sortOrder: 0,
          staffName: cleanName,
          shiftCode: sanitizeBounded(
            ovr.shift ?? '',
            BLUEPRINT_LIMITS.shiftCodeMax
          ).toUpperCase(),
          timeOut: sanitizeBounded(ovr.out ?? '', BLUEPRINT_LIMITS.timeMax),
          timeIn: sanitizeBounded(ovr.in ?? '', BLUEPRINT_LIMITS.timeMax),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        tracker.breakOverrideIds.add(ovrId);
      }
      opCount += 1;
    }

    if (opCount > 0) {
      await batch.commit();
    }
    return tracker;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, sheetPath);
  }
}

export async function deleteSheetFromFirestore(
  uid: string,
  isoDate: string,
  tracker?: HydratedSheetTracker
) {
  const safeUid = toSafeDocId(uid, 'user');
  const sheetId = buildSheetId(safeUid, isoDate);
  const path = `dailySheets/${sheetId}`;

  try {
    if (tracker) {
      const batch = writeBatch(db);
      for (const rowId of tracker.rowIds) {
        batch.delete(doc(db, 'dailySheets', sheetId, 'rosterRows', rowId));
      }
      for (const comId of tracker.commodityIds) {
        batch.delete(doc(db, 'dailySheets', sheetId, 'commodityEntries', comId));
      }
      for (const gsId of tracker.guestSupplyIds) {
        batch.delete(doc(db, 'dailySheets', sheetId, 'guestSupplyEntries', gsId));
      }
      for (const msId of tracker.menuStatusIds) {
        batch.delete(doc(db, 'dailySheets', sheetId, 'menuStatusEntries', msId));
      }
      for (const brId of tracker.breakIds) {
        batch.delete(doc(db, 'dailySheets', sheetId, 'breakEntries', brId));
      }
      for (const ovrId of tracker.breakOverrideIds) {
        batch.delete(doc(db, 'dailySheets', sheetId, 'breakEntries', ovrId));
      }
      batch.delete(doc(db, 'dailySheets', sheetId));
      await batch.commit();
    } else {
      await deleteDoc(doc(db, 'dailySheets', sheetId));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
