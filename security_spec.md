# THUMBCRAFT Security Specification & Dirty Dozen Payloads

## 1. Data Invariants
1. **User Identity Integrity**: A `/users/{userId}` document can only be created or read by `request.auth.uid == userId` or a verified Admin. `uid` and `createdAt` are immutable.
2. **Notification Isolation**: `/users/{userId}/notifications/{notificationId}` requires parent `/users/{userId}` existence and strictly enforces `userId == request.auth.uid`.
3. **Order Ownership & State Machine**: An `/orders/{orderId}` document must always have `clientUid == request.auth.uid` on create, initial status `'Awaiting owner quote'`, `decision == 'Waiting'`, and `payment == 'Not due'`. Clients cannot modify `payment`, `ownerNote`, or arbitrary statuses; terminal states (`Completed`, `Cancelled by client`) lock client edits.
4. **Admin Isolation**: Portfolio management (`/portfolio/{sampleId}`), pricing defaults (`/studioConfig/public`), and contact settings (`/studioContacts/support`) writes are strictly limited to verified admins (`isAdmin()`).
5. **Temporal & Volumetric Bounds**: All string fields have explicit `.size()` limits, `createdAt`/`updatedAt` must equal `request.time`, and shadow/ghost fields are rejected via `keys().hasOnly(...)` and `affectedKeys().hasOnly(...)`.

## 2. The "Dirty Dozen" Payloads
1. **Unverified Email Create**: Attempt to create `/orders/TC1000001` with `email_verified: false`.
2. **Identity Spoofing on Order**: Create order with `clientUid: "victim_uid"` while signed in as `"attacker_uid"`.
3. **Shadow / Ghost Field Injection**: Create order with an extra `"isAdmin": true` or `"isPaid": true` field.
4. **State Shortcutting on Create**: Create order directly with `status: "Completed"` and `payment: "Successful"`.
5. **Unauthorized Price Tampering by Client**: Client attempts to update `payment: "Successful"` or `ownerNote` on their own order.
6. **Cross-User Order Read / List**: Non-admin user attempts `get` or `list` without `clientUid == request.auth.uid`.
7. **Terminal State Mutation**: Client attempts to change `decision` after order reaches `Completed`.
8. **Path Variable Poisoning**: Request `get` or `create` on `/orders/../../../etc/passwd` or a 1.5KB ID string.
9. **Client Timestamp Forgery**: Create `/orders/TC1000002` with `createdAt` set to a past client timestamp instead of `request.time`.
10. **Non-Admin Portfolio Write**: Non-admin authenticated user attempts to add or delete a `/portfolio` sample.
11. **Non-Admin Studio Pricing Tampering**: Client attempts to update `/studioConfig/public` `defaultPrice: 0`.
12. **PII Blanket Read on `/users`**: Authenticated non-admin user attempts to `get` another user's `/users/{otherUid}` document.
