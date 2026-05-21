# Security Specification for SampahKu AI

## Data Invariants
1. A user can only modify their own profile data (XP, level, streak).
2. A user can only read their own notifications.
3. Friend requests can only be sent by the authenticated user and managed by the receiver.
4. Challenges can only be accepted/declined by the invitee.
5. Scans are private to the user who created them.
6. Activities are public but can only be created by the system/user who performed the action.
7. Users cannot modify their own 'email' or 'username' after creation (to maintain identity integrity).
8. Admin collections (if any) are strictly restricted.

## The Dirty Dozen Payloads
1. **Identity Spoofing**: Attempt to create a user profile with a UID different from the authenticated user.
2. **Privilege Escalation**: Attempt to update another user's XP or Level.
3. **Ghost Field Injection**: Adding `isAdmin: true` to a user profile update.
4. **State Skip**: Accepting a friend request without actually being the receiver.
5. **Orphaned Record**: Creating a scan with a non-existent userId.
6. **Value Poisoning**: Setting `streak` to -1 or a very large string.
7. **Cross-User Leak**: Reading another user's private notifications.
8. **Unauthorized Deletion**: Deleting an article or quiz (those should be read-only for users).
9. **Fake Activity**: Creating a `LEVELUP` activity for another user.
10. **Challenge Hijacking**: Updating a challenge's progress for the opponent.
11. **Email Spoofing**: Changing the email field in Firestore to impersonate an admin.
12. **Insecure List Query**: Attempting to list all `scans` in the database without a `userId` filter.

## Test Runner (Draft Logic)
The `firestore.rules.test.ts` will verify that:
- `setDoc(doc(db, 'users', 'other-uid'), ...)` fails.
- `updateDoc(doc(db, 'users', uid), { xp: 999999 })` is validated against reasonable bounds.
- `getDoc(doc(db, 'notifications', 'other-notif'))` fails.
- `getDocs(collection(db, 'scans'))` fails if no where clause is present in rules.
