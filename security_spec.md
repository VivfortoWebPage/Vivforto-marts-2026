# Vivforto Courses & Registrations Security Specification

## 1. Data Invariants

1. **Single Verified Admin**: Only an authenticated user with `request.auth.token.email.lower() == 'kenneth@vivforto.dk'` AND `request.auth.token.email_verified == true` may manage courses or read/update/delete registrations.
2. **Courses Public Boundary**: Visitors may only read `/courses/{courseId}` where `isPublished == true`. Drafts are strictly restricted to Admin.
3. **Registrations Write-Only PII Isolation**: Visitors may ONLY `create` a registration in `/registrations/{registrationId}`. Reading (`get`, `list`), updating, and deleting registrations is unconditionally restricted to verified Admin (`kenneth@vivforto.dk`).
4. **Parent Course Consistency on Registration Create**: Every registration MUST reference an existing `/courses/{courseId}` where `isPublished == true`, and `courseTitle` / `courseDate` MUST match the course document's `title` and `dateTime`.
5. **Immutable Participant Data**: Once created, `courseId`, `courseTitle`, `courseDate`, `name`, `email`, `phone`, `note`, `consentAccepted`, and `createdAt` can NEVER be altered — Admin may only update `status` (`new` | `confirmed` | `cancelled`) and `updatedAt`.
6. **Zero Shadow Fields, Strict Bounds & Temporal Integrity**: Exact key allowlists (`hasAll` + `hasOnly`), string length bounds, regex format checks, `consentAccepted == true`, `status == 'new'` on create, and server-enforced `request.time` timestamps.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)

1. **PII Leak via Registration Get/List**: Unauthenticated visitor or non-admin authenticated user attempts `get` or `list` on `/registrations`.
2. **Non-Admin Course Mutation**: Authenticated user `attacker@example.com` attempts to create/update/delete `/courses/c1`.
3. **Unverified Admin Email Spoof**: User with `email: 'kenneth@vivforto.dk'` and `email_verified: false` attempts to read `/registrations` or edit `/courses`.
4. **Registration Against Non-Existent or Draft Course**: Visitor attempts to create a registration for `courseId: 'nonexistent'` or a course with `isPublished == false`.
5. **Spoofed Course Metadata**: Visitor submits valid `courseId` of a published course, but replaces `courseTitle` with malicious text.
6. **Self-Confirmed Registration**: Visitor attempts to create a registration with `status: 'confirmed'` instead of `'new'`.
7. **Missing Consent**: Visitor attempts to create a registration with `consentAccepted: false`.
8. **Shadow Field Injection**: Visitor or admin includes extra ghost key `{ "role": "admin" }` or `{ "isPaid": true }` in `/courses` or `/registrations`.
9. **Invalid Email / Phone / Oversized Note**: Visitor submits malformed email, non-phone characters in `phone`, or a 2000-char `note`.
10. **Forged Timestamps**: Visitor or admin submits a client-fabricated `createdAt` or `updatedAt` not equal to `request.time`.
11. **Participant Data Tampering on Update**: Admin attempts to modify `email`, `name`, or `createdAt` on an existing registration (only `status` and `updatedAt` are mutable).
12. **Out-of-Scope Collection Access**: Any user attempts read/write on `/secrets/doc1` or `/users/uid1`.
