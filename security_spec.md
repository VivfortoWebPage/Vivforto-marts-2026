# Vivforto Courses, Videos & Registrations Security Specification

## 1. Data Invariants

1. **Single Verified Admin**: Only an authenticated user with `request.auth.token.email.lower() == 'kenneth@vivforto.dk'` AND `request.auth.token.email_verified == true` may manage courses/videos or read/update/delete registrations.
2. **Courses & Videos Public Boundary**: Visitors may only read `/courses/{courseId}` and `/videos/{videoId}` where `isPublished == true`. Drafts are strictly restricted to Admin.
3. **Strict YouTube-Only Videos**: Every document in `/videos/{videoId}` MUST have a `youtubeId` strictly matching `^[a-zA-Z0-9_\-]{11}$` (exact length 11), making non-YouTube iframe injection impossible.
4. **Registrations Write-Only PII Isolation**: Visitors may ONLY `create` a registration in `/registrations/{registrationId}` referencing an existing published course with matching `courseTitle` and `courseDate`. Reading, updating, and deleting registrations is restricted strictly to verified Admin.
5. **Immutable Ownership & Timestamps**: `createdBy` and `createdAt` remain immutable after creation; timestamps are strictly verified against `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)

1. **Non-Admin Video Create/Update/Delete**: Unauthenticated visitor or non-admin user attempts to write to `/videos/v1`.
2. **Draft Video Leak**: Visitor attempts `get` or unscoped `list` on `/videos` to read unpublished videos (`isPublished == false`).
3. **Invalid YouTube ID / Iframe Injection**: Verified admin attempts to set `youtubeId` to `"https://evil.com/x"` or `"javascript:"` or a non-11-char string.
4. **Video Shadow Field Injection**: Verified admin adds ghost field `{ "embedUrl": "https://evil.com" }` to `/videos/v1`.
5. **PII Leak via Registration Get/List**: Unauthenticated visitor or non-admin attempts `get` or `list` on `/registrations`.
6. **Unverified Admin Email Spoof**: User with `email: 'kenneth@vivforto.dk'` and `email_verified: false` attempts any admin read/write.
7. **Registration Against Non-Existent or Draft Course**: Visitor registers against a fake or unpublished `courseId`.
8. **Spoofed Course Metadata in Registration**: Visitor submits mismatched `courseTitle` or `courseDate`.
9. **Self-Confirmed Registration / Missing Consent**: Visitor submits `status: 'confirmed'` or `consentAccepted: false`.
10. **Forged Timestamps**: Client submits fabricated `createdAt` or `updatedAt` not equal to `request.time`.
11. **Immutable Field Tampering**: Admin attempts to modify `createdBy` or `createdAt` on `/courses` or `/videos`, or participant details on `/registrations`.
12. **Out-of-Scope Collection Access**: Any user attempts read/write on `/secrets/doc1` or `/users/uid1`.
