# Maltibazar Firestore Security Specification (Phase 0)

## 1. Data Invariants

1. **Identity Integrity**: Every user document (`/users/{userId}`), private contact doc (`/users/{userId}/private/contact`), saved address (`/users/{userId}/addresses/{addressId}`), order (`/orders/{orderId}`), order subcollection document, and notification (`/notifications/{notificationId}`) MUST match `request.auth.uid`.
2. **PII Isolation**: Customer `email` and `phone` are stored in `/users/{userId}/private/contact` (separate from `/users/{userId}` preferences) and readable exclusively by the owning `userId` or verified admin.
3. **Master Gate on Subcollections**: `/users/{userId}/addresses/{addressId}`, `/orders/{orderId}/items/{itemId}`, and `/orders/{orderId}/timeline/{eventId}` MUST verify parent ownership via `get()` or `exists()` against `/users/{userId}` or `/orders/{orderId}`.
4. **Terminal State Locking**: Once `/orders/{orderId}.currentStage == 'delivered'`, non-admin updates are strictly rejected.
5. **Temporal Integrity**: `createdAt` on creation and `updatedAt` on creation/update MUST equal `request.time`.
6. **Zero Ghost Fields**: All creates enforce exact `keys().hasAll(...)` + `keys().hasOnly(...)`; all updates enforce `affectedKeys().hasOnly(...)` combined with full `isValid[Entity](incoming())`.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Identity Spoofing on Order Create**: `{ userId: "victim-uid", ... }` by `attacker-uid` -> `PERMISSION_DENIED`.
2. **Ghost Field Injection ("Shadow Update")**: `{ ...validOrderUpdate, isVerifiedAdmin: true }` -> `PERMISSION_DENIED`.
3. **Privilege Escalation in User Profile**: `{ ...validUser, role: "admin" }` -> `PERMISSION_DENIED`.
4. **Orphaned Order Item Create**: Writing to `/orders/NONEXISTENT/items/item1` -> `PERMISSION_DENIED`.
5. **Orphaned Notification Create**: Writing notification with nonexistent `orderId` -> `PERMISSION_DENIED`.
6. **ID Poisoning (1.5KB Document ID)**: Creating `/orders/<1500-char-id>` -> `PERMISSION_DENIED`.
7. **Terminal State Bypass**: Updating `currentStage` on an already `delivered` order -> `PERMISSION_DENIED`.
8. **Immutable Field Mutation**: Updating `userId`, `orderId`, `totalBdt`, or `createdAt` on an existing order -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: Creating order with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Blanket List Scraping**: Listing `/orders` or `/notifications` without `where('userId', '==', auth.uid)` -> `PERMISSION_DENIED`.
11. **Cross-User PII Read**: Reading `/users/victim-uid/private/contact` as `attacker-uid` -> `PERMISSION_DENIED`.
12. **Unverified Email Spoofing**: Authenticated token with `email_verified: false` attempting write -> `PERMISSION_DENIED`.
