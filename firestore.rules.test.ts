/**
 * Firestore Security Rules Verification Matrix (Dirty Dozen Adversarial Suite)
 * Run against Firebase Emulator Suite when testing locally.
 */
export interface DirtyDozenCase {
  id: number;
  name: string;
  collection: string;
  expected: 'PERMISSION_DENIED';
  payload: Record<string, unknown>;
}

export const DIRTY_DOZEN_PAYLOADS: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unverified Email Create',
    collection: '/orders/TC1000001',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'u1', email_verified: false }, id: 'TC1000001', clientUid: 'u1' },
  },
  {
    id: 2,
    name: 'Identity Spoofing on Order',
    collection: '/orders/TC1000002',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'attacker', email_verified: true }, id: 'TC1000002', clientUid: 'victim' },
  },
  {
    id: 3,
    name: 'Shadow / Ghost Field Injection',
    collection: '/orders/TC1000003',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'TC1000003', clientUid: 'u1', isPaid: true, isAdmin: true },
  },
  {
    id: 4,
    name: 'State Shortcutting on Create',
    collection: '/orders/TC1000004',
    expected: 'PERMISSION_DENIED',
    payload: { id: 'TC1000004', clientUid: 'u1', status: 'Completed', payment: 'Successful' },
  },
  {
    id: 5,
    name: 'Unauthorized Payment Mutation by Client',
    collection: '/orders/TC1000005',
    expected: 'PERMISSION_DENIED',
    payload: { payment: 'Successful', ownerNote: 'Approved free' },
  },
  {
    id: 6,
    name: 'Cross-User Order Read / List',
    collection: '/orders',
    expected: 'PERMISSION_DENIED',
    payload: { query: 'unfiltered_list', auth: { uid: 'non_admin' } },
  },
  {
    id: 7,
    name: 'Terminal State Mutation',
    collection: '/orders/TC1000006',
    expected: 'PERMISSION_DENIED',
    payload: { existingStatus: 'Completed', decision: 'No' },
  },
  {
    id: 8,
    name: 'Path Variable Poisoning',
    collection: '/orders/' + 'x'.repeat(250),
    expected: 'PERMISSION_DENIED',
    payload: { id: 'x'.repeat(250) },
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    collection: '/orders/TC1000007',
    expected: 'PERMISSION_DENIED',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
  },
  {
    id: 10,
    name: 'Non-Admin Portfolio Write',
    collection: '/portfolio/sample_1',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'client_1' }, id: 'sample_1', title: 'Hacked' },
  },
  {
    id: 11,
    name: 'Non-Admin Studio Pricing Tampering',
    collection: '/studioConfig/public',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'client_1' }, defaultPrice: 0 },
  },
  {
    id: 12,
    name: 'PII Blanket Read on Users',
    collection: '/users/other_user_uid',
    expected: 'PERMISSION_DENIED',
    payload: { auth: { uid: 'client_1' }, target: 'other_user_uid' },
  },
];
