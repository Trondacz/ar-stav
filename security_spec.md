# AR-STAV Security Specification

## 1. Role Hierarchy & Data Invariants
- **Owner (`isOwner()`)**: Verified Google email matching `trondacz@gmail.com` or UID present in `/admins/{uid}`. Full control over all collections AND exclusive control over `/collaborators/{emailId}` (adding, editing, suspending, and deleting collaborators and their permissions).
- **Collaborator (`isActiveCollaborator()`)**: Verified Google user whose normalized email exists in `/collaborators/{emailId}` with `active == true`. Can `get` only their own collaborator document to determine UI capabilities, never `list`, `create`, `update`, or `delete` collaborator records.
- **Granular Permissions (`hasPerm(perm)`)**:
  - `readInquiries`: `get`/`list` `/inquiries` and `/inquiries/{id}/attachments`.
  - `manageInquiries`: `update` `status` and `adminNote` on `/inquiries` (requires `readInquiries`).
  - `deleteInquiries`: `delete` `/inquiries` and `/inquiries/{id}/attachments` (requires `readInquiries`).
  - `manageReviews`: `get`/`list` pending reviews, `create` pre-approved reviews, `update`, `delete` `/reviews`.
  - `manageProjects`: `create`, `update`, `delete` `/projects`.
- **Public Visitors**: Can `list`/`get` approved `/reviews` and `/projects`, submit validated `/reviews` with `approved == false`, and submit validated `/inquiries` + atomic `/attachments` with `status == 'nova'`.

## 2. Adversarial "Dirty Dozen" Payloads (All Rejected with PERMISSION_DENIED)
1. Collaborator attempting `update` on `/collaborators/{ownEmail}` to grant themselves extra permissions.
2. Collaborator attempting `list` on `/collaborators` to enumerate other team members.
3. Unverified Google account matching an active collaborator email attempting `list` on `/inquiries`.
4. Suspended collaborator (`active: false`) attempting `get` on `/inquiries/{id}` or `create` on `/projects`.
5. `Editor obsahu` (only `manageReviews` + `manageProjects`) attempting `list` on `/inquiries`.
6. Read-only inquiry collaborator (`readInquiries: true, manageInquiries: false`) attempting `update` on `/inquiries/{id}`.
7. `Obchodník` (`deleteInquiries: false`) attempting `delete` on `/inquiries/{id}`.
8. Owner creating a collaborator with `manageInquiries: true` and `readInquiries: false` (inconsistent state).
9. Owner creating a collaborator with shadow field `isOwner: true` inside `/collaborators/{emailId}`.
10. Anonymous `create` on `/reviews` with `approved: true`.
11. Anonymous `create` on `/inquiries/{id}/attachments/{attId}` without parent inquiry.
12. Any client attempting `write` on `/admins/{uid}`.

## 3. Verification Note
All checks enforce `request.auth.token.email_verified == true` for email-based identity lookups, strict `hasAll`/`hasOnly` blueprints on every document and nested `permissions` map, `isValidEmailDocId` / `isValidId` path guards, and server timestamps (`request.time`).
