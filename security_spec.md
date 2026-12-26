# Vivforto Courses Security Specification

## 1. Data Invariants

1. **Single Verified Admin**: Only an authenticated user with `request.auth.token.email == 'kenneth@vivforto.dk'` AND `request.auth.token.email_verified == true` may create, update, delete, or read unpublished draft courses.
2. **Public Visibility Boundary**: Unauthenticated visitors and non-admin authenticated users may ONLY read (`get` / `list`) documents in `/courses/{courseId}` where `resource.data.isPublished == true`. Drafts (`isPublished == false`) are strictly inaccessible to non-admins.
3. **Strict Schema & Zero Shadow Fields**: Every course document must contain only the exact 14 allowed keys (`level`, `title`, `dateTime`, `price`, `location`, `address`, `description`, `highlights`, `imageUrl`, `isPublished`, `sortOrder`, `createdBy`, `createdAt`, `updatedAt`).
4. **Immutable Ownership & Temporal Integrity**: `createdBy` must equal `request.auth.uid` on create and remain unchanged on update. `createdAt` must equal `request.time` on create and remain unchanged on update. `updatedAt` must equal `request.time` on both create and update.
5. **Bounded Strings, HTTPS Images & Bounded Arrays**: Every string field has strict min/max length bounds; `imageUrl` must match `^https://.*`; `highlights` is bounded to `<= 10` items with strict structure validation; `sortOrder` is bounded to `0..10000`; `courseId` matches `^[a-zA-Z0-9_\-]+$` with max length 128.
6. **Global Default Deny**: Any collection or path outside `/courses/{courseId}` is unconditionally denied for both read and write.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)

1. **Unauthenticated Create**: Anonymous visitor attempts to create a course in `/courses/hack1`.
2. **Non-Admin Authenticated Create**: Authenticated user `attacker@example.com` (verified) attempts to create a course.
3. **Unverified Admin Email Spoof**: User with `email: 'kenneth@vivforto.dk'` and `email_verified: false` attempts to create, update, or read a draft course.
4. **Draft Leak via Get**: Unauthenticated visitor attempts `get` on `/courses/draft-1` where `isPublished == false`.
5. **Unscoped List Query**: Unauthenticated visitor runs `list` on `/courses` without `where('isPublished', '==', true)`.
6. **Shadow Field Injection**: Verified admin attempts to create or update a course with an extra ghost field `{ "isSuperAdmin": true }`.
7. **Invalid Image Protocol (XSS)**: Verified admin attempts to set `imageUrl: "javascript:alert(1)"`.
8. **Resource Exhaustion / Oversized String**: Verified admin attempts to write a 5000-char `title` or 200-char invalid `courseId` containing spaces/slashes.
9. **Unbounded Highlights Array**: Verified admin attempts to submit 11 highlight items in `highlights`, or a highlight item with missing `title` or wrong type.
10. **Forged Timestamps**: Verified admin submits a client-fabricated `createdAt` or `updatedAt` not equal to `request.time`.
11. **Immutable Field Tampering**: Verified admin attempts to modify `createdBy` or `createdAt` during an `update`.
12. **Out-of-Scope Collection Access**: Any user (even verified admin) attempts to read/write `/secrets/doc1` or `/users/uid1`.
