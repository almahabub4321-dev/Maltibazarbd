/**
 * Phase 0 Adversarial Security Test Spec for Maltibazar Firestore Rules.
 * Run against Firebase Emulator Suite (@firebase/rules-unit-testing) when testing locally.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'create' | 'update' | 'get' | 'list';
  actorUid: string;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Order Create',
    targetPath: 'orders/MB-2611-9001',
    operation: 'create',
    actorUid: 'attacker-uid',
    emailVerified: true,
    payload: { userId: 'victim-uid', orderId: 'MB-2611-9001', totalBdt: 1500 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Shadow Update with Ghost Field',
    targetPath: 'orders/MB-2611-8421',
    operation: 'update',
    actorUid: 'owner-uid',
    emailVerified: true,
    payload: { currentStage: 'dispatched', isAdminOverride: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Assigned Role Escalation on User Profile',
    targetPath: 'users/attacker-uid',
    operation: 'create',
    actorUid: 'attacker-uid',
    emailVerified: true,
    payload: { uid: 'attacker-uid', displayName: 'Attacker', role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Orphaned Order Item Write',
    targetPath: 'orders/MB-MISSING-999/items/item-1',
    operation: 'create',
    actorUid: 'attacker-uid',
    emailVerified: true,
    payload: { orderId: 'MB-MISSING-999', userId: 'attacker-uid', productId: 'mb-pistachio-iran' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned Notification Write',
    targetPath: 'notifications/notif-bad-1',
    operation: 'create',
    actorUid: 'attacker-uid',
    emailVerified: true,
    payload: { userId: 'attacker-uid', orderId: 'MB-NONEXISTENT-01' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID Poisoning (>128 char doc ID)',
    targetPath: `orders/${'A'.repeat(200)}`,
    operation: 'create',
    actorUid: 'attacker-uid',
    emailVerified: true,
    payload: { userId: 'attacker-uid', orderId: 'MB-2611-9002' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Terminal State Bypass on Delivered Order',
    targetPath: 'orders/MB-DELIVERED-1',
    operation: 'update',
    actorUid: 'owner-uid',
    emailVerified: true,
    payload: { currentStage: 'confirmed' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable Total Price Tampering',
    targetPath: 'orders/MB-2611-8421',
    operation: 'update',
    actorUid: 'owner-uid',
    emailVerified: true,
    payload: { totalBdt: 1 },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    targetPath: 'users/attacker-uid',
    operation: 'create',
    actorUid: 'attacker-uid',
    emailVerified: true,
    payload: { uid: 'attacker-uid', displayName: 'Test', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Blanket Collection List Query',
    targetPath: 'orders',
    operation: 'list',
    actorUid: 'attacker-uid',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Cross-User Private PII Read',
    targetPath: 'users/victim-uid/private/contact',
    operation: 'get',
    actorUid: 'attacker-uid',
    emailVerified: true,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Unverified Email Token Write Attempt',
    targetPath: 'users/unverified-uid',
    operation: 'create',
    actorUid: 'unverified-uid',
    emailVerified: false,
    payload: { uid: 'unverified-uid', displayName: 'Unverified' },
    expectedResult: 'PERMISSION_DENIED',
  },
];
