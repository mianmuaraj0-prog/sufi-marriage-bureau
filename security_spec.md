# Firestore Security Specification — Sufi Marriage Bureau

## 1. Data Invariants
1. **PII & Photo Isolation**: Submitted `registrations/{registrationId}` documents contain private guardian phone numbers (`guardianPhone`), WhatsApp numbers (`whatsappNumber`), optional guardian emails (`guardianEmail`), and optional compressed photos (`photoDataUrl`). Only the verified bureau administrator (`mianmuaraj0@gmail.com` with `email_verified == true`, or an explicit entry in `/admins/{uid}`) may read, list, update, or delete `registrations`.
2. **Public Approval Separation**: Visitors browsing `publicProfiles/{profileId}` can only read sanitized, admin-published listings that contain zero phone/email/photo PII. Only the verified administrator may create, update, or delete `publicProfiles`.
3. **Initial State Enforcement**: Publicly submitted `registrations` must start with `status == 'new'`, strict enum validation (`maritalStatus` in `Single/Divorce/Widow/Widower`, `education` in the 8 bureau education tiers including `Islamic Education`, `district` in the 41 Punjab districts, `tehsil` strictly bounded), matching path ID (`incoming().id == registrationId`), and server timestamps (`createdAt == request.time`, `updatedAt == request.time`).
4. **Immutable Creation Metadata**: Once a registration is created, `id` and `createdAt` cannot be modified, and `admins/{adminUid}` cannot be self-written by any client.
5. **PII-Free Village Catalog**: Public `/villages/{villageId}` documents store only `{ id, name, district, tehsil, createdAt }` with strict validation for `district` and `tehsil`, deterministic safe IDs (`^[a-zA-Z0-9_-]+$`), server timestamps (`createdAt == request.time`), no updates (`allow update: if false`), and admin-only deletes.
6. **Atomic Daily Analytics Counters**: Public `/siteDailyStats/{dayKey}` documents restrict increments strictly to `+1` per operation on `visitors`, `whatsappClicks`, or `callClicks`, require valid `YYYY-MM-DD` keys and `updatedAt == request.time`, and block public reads so only the verified administrator can read or list traffic reports.
7. **Confidential Feedback Messages**: Public `/feedbackMessages/{messageId}` documents enforce `status == 'new'`, server timestamps, valid Punjab District/Tehsil, and bounded lengths on create; read, list, review-status updates, and deletion are strictly locked to the verified administrator (`mianmuaraj0@gmail.com`).

## 2. Adversarial Payloads ("Dirty Dozen" Rejected Cases)
1. **PII Scraping (Unauthenticated Read)**: Unauthenticated `get` or `list` on `/registrations` or `/feedbackMessages` -> `PERMISSION_DENIED`.
2. **PII Scraping (Non-Admin Signed-In User)**: Authenticated Google user with `other@example.com` attempting `list` on `/registrations` or `/feedbackMessages` -> `PERMISSION_DENIED`.
3. **Spoofed Unverified Admin Email**: Authenticated token with `email == 'mianmuaraj0@gmail.com'` and `email_verified == false` attempting `list` on `/registrations` -> `PERMISSION_DENIED`.
4. **Self-Approved Registration on Create**: Public submitter creating `/registrations/SMB-B901` with `status: "approved"` -> `PERMISSION_DENIED`.
5. **Ghost / Shadow Field Injection**: Public submitter adding `"isAdmin": true` or `"verified": true` to `/registrations/SMB-B902` or `/feedbackMessages/MSG-1` -> `PERMISSION_DENIED`.
6. **Client Timestamp Forgery**: Public submitter supplying a backdated `createdAt` instead of `request.time` -> `PERMISSION_DENIED`.
7. **ID Poisoning**: Creating `/registrations/bad$id..1234` with disallowed characters or >128 bytes -> `PERMISSION_DENIED`.
8. **Payload Bloat (Denial of Wallet)**: Submitting a 50KB `partnerPreference` string (>600 chars) -> `PERMISSION_DENIED`.
9. **Age Out-of-Range**: Submitting `age: 12` or `age: 99` outside `[18, 65]` -> `PERMISSION_DENIED`.
10. **Public Directory Hijack**: Non-admin user attempting to write directly to `/publicProfiles/SMB-B903` -> `PERMISSION_DENIED`.
11. **PII Leak into Public Directory**: Admin/client attempting to write `guardianPhone` into `/publicProfiles/SMB-B904` -> `PERMISSION_DENIED` (`hasOnly` blocks PII fields).
12. **Admin Privilege Escalation**: Signed-in non-admin user attempting to write `/admins/{theirUid}` -> `PERMISSION_DENIED`.
13. **Village Tampering / PII Injection**: Attempting to update an existing `/villages/{id}` document, inject extra fields, or use an invalid District/Tehsil -> `PERMISSION_DENIED`.
14. **Analytics Counter Inflation / Decrement**: Public client trying to increment `visitors` by +100, decrement `whatsappClicks`, or list `/siteDailyStats` -> `PERMISSION_DENIED`.
