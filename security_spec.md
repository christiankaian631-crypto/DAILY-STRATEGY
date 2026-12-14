# Security Specification — JUSTUS CIBUBUR Operations Firestore

## 1. Data Invariants

1. **Identity & Verification Gate**: Every read/write requires an authenticated session (`request.auth != null`). Every write additionally requires `request.auth.token.email_verified == true`.
2. **PII Isolation**: User emails live exclusively in `/users/{userId}/private/info` and are readable/writable only by `userId` itself or a verified Admin. `/users/{userId}` holds non-PII display metadata (`uid`, `displayName`, `role`) and forbids self-escalation (`role` must be `'staff'` on self-create; `role` is immutable by non-admins).
3. **Admin Trust Chain**: Admin privileges derive strictly from `/admins/{uid}` existence or verified email matching `workingeveryday93@gmail.com` (`request.auth.token.email_verified == true`). Client custom claims are ignored.
4. **Master Gate Ownership**: A `rosterRow`, `commodityEntry`, or `guestSupplyEntry` cannot exist without a valid parent `/dailySheets/{sheetId}` document whose `ownerId` matches `request.auth.uid` (or caller is Admin), verified synchronously via `get()`.
5. **Immutable Anchors & Server Timestamps**: `ownerId`, `uid`, `isoDate`, and `createdAt` cannot be modified after creation. All `createdAt` (create) and `updatedAt` (create/update) fields must equal `request.time`.
6. **Terminal State Locking**: Once a `dailySheets/{sheetId}` transitions to `status == 'finalized'`, non-admin edits to the sheet or its subcollections are blocked. Only verified Admins can reopen/modify finalized sheets.
7. **Strict Keys & Volumetric Bounds**: All document IDs match `^[a-zA-Z0-9_\\-]+$` (`<= 128` chars). Every string field has strict `.size()` bounds synchronized with `firebase-blueprint.json`. Unknown/ghost fields are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.
8. **Zero Client Query Trust**: `allow list` on `/dailySheets` requires `isAdmin() || resource.data.ownerId == request.auth.uid` at the rule level.

## 2. The "Dirty Dozen" Malicious Payloads (All Must Yield PERMISSION_DENIED)

| # | Attack Category | Target Path | Malicious Payload / Context | Rule Defense |
|---|---|---|---|---|
| 1 | Unauthenticated Read/Write | `/dailySheets/u1_2026-12-14` | `auth = null`, read or write | Master Auth Gate (`isSignedIn()` / `isVerifiedUser()`) |
| 2 | Unverified Email Spoof | `/admins/attacker` | `auth = { uid: 'atk', token: { email: 'workingeveryday93@gmail.com', email_verified: false } }` | `isAdmin()` mandates `email_verified == true` |
| 3 | Self-Assigned Privilege Escalation | `/users/u1` (create) | `{ uid: 'u1', displayName: 'Staff', role: 'admin', createdAt: now, updatedAt: now }` | `users/{userId}` create mandates `role == 'staff'` unless `isAdmin()` |
| 4 | PII Cross-User Snooping | `/users/u2/private/info` (get) | `auth.uid = 'u1'` reading `u2`'s email doc | PII isolation restricts `get` to `isOwner(userId) || isAdmin()` |
| 5 | Shadow / Ghost Field Injection | `/dailySheets/u1_2026-12-14` (create) | Valid sheet fields + `{ isVerified: true }` | `keys().hasOnly([...])` rejects extra keys |
| 6 | Identity Spoofing (Owner Hijack) | `/dailySheets/u1_2026-12-14` (create) | `auth.uid = 'u1'`, `{ ownerId: 'u2', ... }` | `incoming().ownerId == request.auth.uid` |
| 7 | Path Variable Poisoning | `/dailySheets/bad$id/rosterRows/row1` | `sheetId` containing `$`, spaces, or 1KB junk | `isValidId(sheetId)` rejects non-`[a-zA-Z0-9_-]` or `> 128` chars |
| 8 | Orphaned Subcollection Write | `/dailySheets/nonexistent/rosterRows/r1` (create) | Parent `dailySheets/nonexistent` does not exist | Master Gate `get()` fails / rejects orphaned child write |
| 9 | Update-Gap Type Poisoning | `/dailySheets/u1_2026-12-14/guestSupplyEntries/BOX` (update) | Updating `sisa` with boolean `true` or 500-char string | `isValidGuestSupplyEntry(incoming())` wraps update and enforces string `size() <= 24` |
| 10 | Temporal Spoofing | `/dailySheets/u1_2026-12-14` (create) | `{ ..., createdAt: '1999-01-01T00:00:00Z' }` (non-server time) | `incoming().createdAt == request.time && incoming().updatedAt == request.time` |
| 11 | Terminal State Bypass | `/dailySheets/u1_2026-12-14/rosterRows/r1` (update) | Parent `dailySheets` has `status == 'finalized'`, non-admin edits `staffName` | `parentSheet.data.status != 'finalized' || isAdmin()` |
| 12 | Blanket Collection Scrape | `/dailySheets` (list) | `auth.uid = 'u1'` issues `collection('dailySheets')` query without `ownerId == 'u1'` | `allow list: if isSignedIn() && (isAdmin() || resource.data.ownerId == request.auth.uid)` |
