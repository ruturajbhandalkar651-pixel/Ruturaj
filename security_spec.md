# Security Specification for AttendPro

## Data Invariants
1. A user can only access their own profile data.
2. Teachers can view and mark attendance for all students.
3. Students can only view their own attendance records.
4. Attendance records must not be modifiable after creation, except by teachers fixing mistakes.
5. All writes must include a valid timestamp and user ID.

## The Dirty Dozen Payloads (Target: Deny)

1. **Identity Spoofing**: Student trying to create a record as a different student.
2. **Role Escalation**: Student trying to set their own role to 'teacher'.
3. **Ghost Record**: Creating an attendance record for a non-existent student ID.
4. **Future Attendance**: Creating a record with a timestamp in the future.
5. **Admin Lockdown Bypass**: Student trying to delete their own attendance records.
6. **Shadow Field Injection**: Adding an `isVerified: true` field to a user profile that isn't in the schema.
7. **Cross-User Leak**: Student attempting to list all attendance records (without filtering by their own ID).
8. **ID Poisoning**: Injecting a 1MB string as a document ID.
9. **Terminal State Shortcut**: Attempting to change an immutable 'createdAt' field.
10. **Unauthenticated Write**: Attempting to write any data without being signed in.
11. **Malicious Update**: User trying to update someone else's name in `users`.
12. **Bulk Scrape**: Attempting to 'list' the `users` collection as a student.
