# Security Specification - My Expense

## Data Invariants
1. **User Ownership**: Every document in the `/users/{userId}/**` hierarchy must be accessible only by the user with UID matching `{userId}`.
2. **Member Integrity**: Transactions and other entries referencing a `memberId` do so within the context of the user's defined members list (enforced at the UI level, rule level checks userId).
3. **Immutability**: Document IDs are set once.
4. **Data Isolation**: A user cannot read or write any other user's financial data.

## The Dirty Dozen Payloads

1. **Identity Spoofing**: Attempt to create a transaction in another user's collection.
   - Path: `/users/other_user_id/transactions/t1`
   - Outcome: PERMISSION_DENIED

2. **Cross-User Read**: Attempt to list transactions of another user.
   - Path: `/users/other_user_id/transactions`
   - Outcome: PERMISSION_DENIED

3. **Schema Poisoning**: Attempt to create a transaction with a 2MB note.
   - Path: `/users/my_user_id/transactions/t1`
   - Payload: `{ notes: "A".repeat(2 * 1024 * 1024), ... }`
   - Outcome: PERMISSION_DENIED

4. **Type Confusion**: Setting `amount` to a string.
   - Payload: `{ amount: "100.00", ... }`
   - Outcome: PERMISSION_DENIED

5. **Unauthorized Field Injection**: Adding an `isAdmin` field to a user profile.
   - Path: `/users/my_user_id`
   - Payload: `{ isAdmin: true, ... }`
   - Outcome: PERMISSION_DENIED (via strict hasAll/size checks or hasOnly)

6. **ID Injection Attack**: Using a path variable as an attack vector.
   - Path: `/users/my_user_id/transactions/../../../global_config/something`
   - Outcome: PERMISSION_DENIED

7. **Resource Exhaustion**: Creating 10,000 tags in a single profile.
   - Payload: `{ tags: ["a", "b", ... x 10000] }`
   - Outcome: PERMISSION_DENIED (size limit)

8. **State Shortcut**: Settling a loan without paying (if status was complex, but here it's simple).
   
9. **Orphaned Write**: Creating a loan repayment for a non-existent loan.
   - Path: `/users/my_user_id/loan_repayments/r1`
   - Payload: `{ loanId: "non_existent_loan", ... }`
   - Outcome: PERMISSION_DENIED (exists() check)

10. **Delete Theft**: Attempting to delete another user's goal.
    - Path: `/users/other_user_id/goals/g1`
    - Outcome: PERMISSION_DENIED

11. **Update Privilege Escalation**: Modifying someone else's category budget.
    - Outcome: PERMISSION_DENIED

12. **Null Auth Attack**: Attempting to read any user profile without being signed in.
    - Outcome: PERMISSION_DENIED
