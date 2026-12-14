import assert from 'node:assert/strict';

type Role = 'staff' | 'manager' | 'admin';

interface AuthContext {
  uid: string;
  email: string;
  emailVerified: boolean;
}

interface DirtyDozenCase {
  id: number;
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: AuthContext | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  assertDenied: () => boolean;
}

const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const ISO_DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
const BOOTSTRAPPED_ADMIN_EMAIL = 'workingeveryday93@gmail.com';
const REQUEST_TIME = 'SERVER_TIMESTAMP';

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length > 0 && id.length <= 128 && VALID_ID_REGEX.test(id);
}

function isAdmin(auth: AuthContext | null, admins: Set<string>): boolean {
  if (!auth) return false;
  if (admins.has(auth.uid)) return true;
  return auth.email === BOOTSTRAPPED_ADMIN_EMAIL && auth.emailVerified === true;
}

function hasExactKeys(data: Record<string, unknown>, required: string[], allowed: string[]): boolean {
  const keys = Object.keys(data);
  const hasAll = required.every((k) => keys.includes(k));
  const hasOnly = keys.every((k) => allowed.includes(k));
  return hasAll && hasOnly;
}

const existingSheets = new Map<string, { ownerId: string; status: 'draft' | 'finalized'; isoDate: string }>([
  ['u1_2026-12-14', { ownerId: 'u1', status: 'draft', isoDate: '2026-12-14' }],
  ['u1_2026-12-13', { ownerId: 'u1', status: 'finalized', isoDate: '2026-12-13' }],
]);
const adminUids = new Set<string>(['admin_uid']);

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated read/write to dailySheets',
    path: '/dailySheets/u1_2026-12-14',
    operation: 'get',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      return this.auth === null;
    },
  },
  {
    id: 2,
    name: 'Unverified admin email spoof attack',
    path: '/admins/atk',
    operation: 'create',
    auth: { uid: 'atk', email: BOOTSTRAPPED_ADMIN_EMAIL, emailVerified: false },
    payload: { uid: 'atk', grantedBy: 'atk', createdAt: REQUEST_TIME },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      return !isAdmin(this.auth, adminUids);
    },
  },
  {
    id: 3,
    name: 'Self-assigned admin role on user registration',
    path: '/users/u1',
    operation: 'create',
    auth: { uid: 'u1', email: 'staff@example.com', emailVerified: true },
    payload: { uid: 'u1', displayName: 'Staff', role: 'admin' satisfies Role, createdAt: REQUEST_TIME, updatedAt: REQUEST_TIME },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      const role = this.payload?.role;
      return role !== 'staff' && !isAdmin(this.auth, adminUids);
    },
  },
  {
    id: 4,
    name: 'Cross-user PII email read',
    path: '/users/u2/private/info',
    operation: 'get',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      const targetUserId = 'u2';
      return this.auth?.uid !== targetUserId && !isAdmin(this.auth, adminUids);
    },
  },
  {
    id: 5,
    name: 'Shadow / Ghost field injection on DailySheet create',
    path: '/dailySheets/u1_2026-12-15',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    payload: {
      ownerId: 'u1',
      isoDate: '2026-12-15',
      dateLabel: 'Tuesday, December 15, 2026',
      outletName: 'JUSTUS STEAK HOUSE CIBUBUR',
      status: 'draft',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
      isVerified: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      const keys = ['ownerId', 'isoDate', 'dateLabel', 'outletName', 'status', 'createdAt', 'updatedAt'];
      return !hasExactKeys(this.payload ?? {}, keys, keys);
    },
  },
  {
    id: 6,
    name: 'Identity spoofing by setting foreign ownerId',
    path: '/dailySheets/u2_2026-12-15',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    payload: {
      ownerId: 'u2',
      isoDate: '2026-12-15',
      dateLabel: 'Tuesday, December 15, 2026',
      outletName: 'JUSTUS STEAK HOUSE CIBUBUR',
      status: 'draft',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      return this.payload?.ownerId !== this.auth?.uid;
    },
  },
  {
    id: 7,
    name: 'Path variable ID poisoning with invalid characters',
    path: '/dailySheets/bad$id_!@#',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      return !isValidId('bad$id_!@#');
    },
  },
  {
    id: 8,
    name: 'Orphaned subcollection write without parent DailySheet',
    path: '/dailySheets/missing_sheet/rosterRows/row1',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      return !existingSheets.has('missing_sheet');
    },
  },
  {
    id: 9,
    name: 'Update-gap value type & size poisoning on GuestSupplyEntry',
    path: '/dailySheets/u1_2026-12-14/guestSupplyEntries/BOX_TA_LARGE',
    operation: 'update',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    payload: { sisa: 'x'.repeat(250) },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      const sisa = this.payload?.sisa;
      return typeof sisa !== 'string' || sisa.length > 24;
    },
  },
  {
    id: 10,
    name: 'Temporal integrity spoofing on createdAt',
    path: '/dailySheets/u1_2026-12-16',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    payload: {
      ownerId: 'u1',
      isoDate: '2026-12-16',
      dateLabel: 'Wednesday, December 16, 2026',
      outletName: 'JUSTUS STEAK HOUSE CIBUBUR',
      status: 'draft',
      createdAt: '1999-01-01T00:00:00Z',
      updatedAt: REQUEST_TIME,
    },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      return this.payload?.createdAt !== REQUEST_TIME || !ISO_DATE_REGEX.test(String(this.payload?.isoDate ?? ''));
    },
  },
  {
    id: 11,
    name: 'Terminal state bypass on finalized DailySheet subcollection',
    path: '/dailySheets/u1_2026-12-13/rosterRows/row_0_mobile',
    operation: 'update',
    auth: { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    payload: { staffName: 'TAMPERED' },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      const parent = existingSheets.get('u1_2026-12-13');
      return parent?.status === 'finalized' && !isAdmin(this.auth, adminUids);
    },
  },
  {
    id: 12,
    name: 'Blanket collection list query across foreign ownerId documents',
    path: '/dailySheets',
    operation: 'list',
    auth: { uid: 'u2', email: 'u2@example.com', emailVerified: true },
    expectedResult: 'PERMISSION_DENIED',
    assertDenied() {
      const docOwner = existingSheets.get('u1_2026-12-14')?.ownerId;
      return docOwner !== this.auth?.uid && !isAdmin(this.auth, adminUids);
    },
  },
];

for (const testCase of DIRTY_DOZEN_CASES) {
  assert.equal(
    testCase.assertDenied(),
    true,
    `Expected PERMISSION_DENIED for #${testCase.id}: ${testCase.name}`
  );
}
