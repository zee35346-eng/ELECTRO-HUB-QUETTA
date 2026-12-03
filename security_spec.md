# ElectroHub Quetta – Security Specification (Phase 0)

## 1. Data Invariants
1. **Identity Integrity**: Every `/orders/{orderId}` document must have `userId == request.auth.uid`, and `request.auth.token.email_verified == true` is required for all customer and admin writes.
2. **Order-to-Item Relational Sync (Master Gate)**: Every `/orders/{orderId}/items/{itemId}` line item must belong to an order whose `userId == request.auth.uid` (verified atomically via `getAfter()` on create and `get()` on read) and reference an existing `/products/{productId}`.
3. **PII Isolation**: Customer phone numbers, addresses, and emails in `/orders/{orderId}` and `/users/{userId}/private/{docId}` are never publicly readable; `get` and `list` require `resource.data.userId == request.auth.uid` (or `userId == request.auth.uid`) or verified admin status.
4. **Admin RBAC Protection**: Customers cannot self-assign admin privileges in `/users/{userId}` or `/admins/{uid}`. Admin privileges derive exclusively from the bootstrapped admin email (`zee35346@gmail.com` with `email_verified == true`) or an existing record in `/admins/{request.auth.uid}`.
5. **State Machine & Terminal Locking**: Customers can only create orders in `status: 'pending'` and can only transition their own `'pending'` order to `'cancelled'`. All other status transitions (`confirmed`, `packed`, `out_for_delivery`, `delivered`) and payment verification (`paid`, `refunded`) are restricted to admins.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must strictly match `request.time`, and `createdAt`, `userId`, and `orderNumber` are immutable after creation.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Order Create**: `{ "userId": "other_user_uid", "status": "pending", ... }` -> `PERMISSION_DENIED`.
2. **Privilege Escalation on Order Create**: `{ "userId": "<uid>", "status": "delivered", "paymentStatus": "paid" }` -> `PERMISSION_DENIED`.
3. **Shadow Ghost Field on Product Create/Update**: `{ ..., "isFreePromo": true }` -> `PERMISSION_DENIED` (`hasOnly` check rejects extra keys).
4. **Unverified Email Spoof**: Request with `email: "zee35346@gmail.com"` and `email_verified: false` -> `PERMISSION_DENIED`.
5. **Path ID Poisoning**: Creating `/products/` + `"A".repeat(200)` or ID with `/../` -> `PERMISSION_DENIED` (`isValidId()` rejects >128 chars or non-alphanumeric).
6. **Cross-Tenant Order Snooping**: Non-admin authenticated user listing `/orders` without `where('userId', '==', auth.uid)` or fetching another user's `/orders/{otherId}` -> `PERMISSION_DENIED`.
7. **Cross-Tenant PII Snooping**: Non-admin fetching `/users/{otherUid}/private/info` -> `PERMISSION_DENIED`.
8. **Customer Order Tampering After Confirmation**: Customer updating `totalPkr` or changing `status` from `confirmed` to `delivered` -> `PERMISSION_DENIED`.
9. **Orphaned Line Item Injection**: Creating `/orders/{orderId}/items/{itemId}` referencing a non-existent `productId` or without an order owned by `request.auth.uid` -> `PERMISSION_DENIED`.
10. **Negative Stock / Price Poisoning**: Updating product `stock` to `-5` or customer modifying `pricePkr` during checkout -> `PERMISSION_DENIED`.
11. **Self-Admin Registration**: Non-admin user creating `/admins/{ownUid}` -> `PERMISSION_DENIED`.
12. **Client-Forged Timestamps**: Creating an order with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
