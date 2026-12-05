# Security Specification — Arithma Firestore Rules

## 1. Data Invariants
1. **Owner-Only Cloud Saves (`/users/{userId}`)**: Only the verified Firebase user whose `request.auth.uid == userId` may read, create, or update their cloud save document. No user can list or read another user's cloud save.
2. **Public Leaderboards Without PII (`/leaderboard/{userId}`)**: Leaderboard documents contain zero PII (no email, phone, or address) and enforce `isPublic == true`. Only the owner (`request.auth.uid == userId`) can write their own leaderboard entry with bounded numeric ranges and string lengths.
3. **Immutable Daily Challenge Records (`/dailyCompletions/{completionId}`)**: Document IDs must strictly match `${dateKey}_${uid}`. A player can create their own daily record once per day and cannot overwrite or delete existing daily completions.
4. **Temporal & Schema Integrity**: `createdAt` is immutable and equals `request.time` on creation; `updatedAt` equals `request.time` on creation and update. All string fields enforce `size()` bounds and ID fields enforce `^[a-zA-Z0-9_\\-]+$`.

## 2. The Dirty Dozen Adversarial Payloads
1. **Shadow Field Injection on User Save**: `{ uid: "u1", ..., isAdmin: true }` -> `PERMISSION_DENIED` (`hasOnly` rejects unknown keys).
2. **Cross-User Cloud Save Read**: User B reads `/users/userA` -> `PERMISSION_DENIED` (`uid != userId`).
3. **Cross-User Leaderboard Spoof**: User B writes `/leaderboard/userA` -> `PERMISSION_DENIED` (`uid != userId`).
4. **Unverified Email Write**: User with `email_verified: false` attempts write -> `PERMISSION_DENIED`.
5. **Unbounded String Poisoning**: `displayName` of 5,000 characters -> `PERMISSION_DENIED` (`size() <= 40`).
6. **ID Poisoning**: Document ID `/users/bad$id!!` -> `PERMISSION_DENIED` (`isValidId` regex fails).
7. **Timestamp Forgery**: `createdAt` set to past date instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immortal `createdAt` Mutation**: Updating `createdAt` on `/users/{userId}` -> `PERMISSION_DENIED`.
9. **Score Overflow Spoofing**: `totalScore: 999999999999` or negative `coins: -50` -> `PERMISSION_DENIED` (bounded integer checks).
10. **Daily Challenge Overwrite**: Updating `/dailyCompletions/2026-12-04_u1` after submission -> `PERMISSION_DENIED` (`allow update: if false`).
11. **Daily ID Mismatch**: Creating `/dailyCompletions/fake_id` with `uid: "u1", dateKey: "2026-12-04"` -> `PERMISSION_DENIED`.
12. **Unbounded Array Bomb**: `unlockedCosmetics` with 200 elements -> `PERMISSION_DENIED` (`size() <= 24`).
