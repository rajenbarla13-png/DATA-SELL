# Security Specification — DATA SELL PRO

## 1. Data Invariants
1. User accounts (`/users/{userId}`) must initialize with `walletBalance: 0`, `rewardBalance: 0`, `totalEarnings: 0`, `membershipTier: 'free'`, `role: 'user'`, `isSuspended: false`.
2. Users can never self-escalate `role`, `isSuspended`, `totalEarnings`, or arbitrarily inflate `walletBalance` or `rewardBalance` beyond bounded daily check-in/spin claims (`<= 100`).
3. Dataset submissions (`/datasetSubmissions/{submissionId}`) cannot exist without an existing `/datasetListings/{listingId}` and an atomic `/consents/{consentId}` (`existsAfter`) where `accepted == true`.
4. Consents (`/consents/{consentId}`) and Transactions (`/transactions/{txId}`) cannot be deleted by regular users.
5. PII (`email`, balances) is strictly isolated inside `/users/{userId}`, readable only by owner or verified Admin. Public leaderboard queries use `/publicProfiles/{userId}` with `isPublic == true`.
6. Admin privilege requires `request.auth.token.email_verified == true` and either the bootstrapped admin email (`rajenbarla13@gmail.com`) or an existing `/admins/{uid}` record.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Self-Admin Escalation**: Creating `/users/u1` with `{ role: 'admin', walletBalance: 0 }`.
2. **Initial Balance Injection**: Creating `/users/u1` with `{ walletBalance: 5000 }`.
3. **Owner Balance Inflation**: Updating `/users/u1` to `{ walletBalance: 10000 }`.
4. **Shadow Ghost Field**: Updating `/users/u1` with `{ displayName: 'Alice', isAdminBypass: true }`.
5. **Unverified Admin Email Spoof**: Request with `email: 'rajenbarla13@gmail.com', email_verified: false` reading `/users/u2`.
6. **PII Blanket Read**: User `u1` calling `get('/users/u2')` or `list('/users')`.
7. **Consent-less Dataset Submission**: Creating `/datasetSubmissions/sub1` without an atomic `/consents/{consentId}` write.
8. **Orphaned Dataset Submission**: Creating `/datasetSubmissions/sub1` referencing nonexistent `listingId`.
9. **Reward Claim Overflow**: Updating `/users/u1` `rewardBalance` by `+5000` in a daily check-in branch.
10. **ID Poisoning**: Creating `/datasetSubmissions/${'a'.repeat(300)}` exceeding 128 chars or containing `$`.
11. **Ledger Tampering**: Regular user deleting `/transactions/tx1` or creating a `dataset_payout` credit transaction.
12. **Terminal State Reopen**: Updating a `/datasetSubmissions/sub1` whose `status` is already `'paid'`.
