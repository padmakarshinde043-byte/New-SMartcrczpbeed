# Phase 0 Security Specification — SmartCRC

## 1. Roles & Trust Boundaries
- **Authenticated User (`isOwner(userId)`)**: An officer authenticated via Google Sign-In (`request.auth != null && request.auth.uid == userId`).
- **Super Admin (`isSuperAdmin()`)**: Verified project owner email (`request.auth.token.email == 'padmakarshinde043@gmail.com' && request.auth.token.email_verified == true`), granted read-only directory visibility (`allow get, list`) to view registered officers' name, mobile, designation, and email.
- **Role Isolation**: `role` field in `/users/{userId}` is strictly fixed to `'user'` on creation and immutable on update.
- **Bulk Data Isolation (Quota & Privacy Protection)**: All school directories (`Master_Schools`), teacher directories (`Master_Teachers`), and saved form drafts (`Saved_Drafts`) reside strictly in the user's own Google Drive (`SmartCRC_Master_Database`), NEVER in Firestore.

## 2. Collection Access Matrix
| Collection Path | Read (Get) | List | Create | Update | Delete |
|---|---|---|---|---|---|
| `/users/{userId}` | Owner OR verified Super Admin | Verified Super Admin only (`isSuperAdmin()`) | Owner only + schema & type validation + `role == 'user'` + `createdAt == request.time` | Owner only + immutable `uid`, `role`, `createdAt` + `updatedAt == request.time` | Owner only (`uid == userId`) |
| `/{document=**}` (all other paths) | Denied (`false`) | Denied (`false`) | Denied (`false`) | Denied (`false`) | Denied (`false`) |
