## Super Admin Console

Date: 2025-11-14

### Overview
- `/super-admin` is now the entry point for account lifecycle management (create/delete, assign roles).
- The console is guarded by Better Auth; only `superadmin` role hits the page.
- First user bootstrap rule: after resetting the auth tables, the very first successful login will automatically promote that user to super admin (via `/api/auth/bootstrap`).

### API Endpoints
- `GET /api/super-admin/users` – list all users with roles.
- `POST /api/super-admin/users` – create account (uses Better Auth signup for hashing) and enforce role assignment.
- `PATCH /api/super-admin/users/:id` – update role.
- `DELETE /api/super-admin/users/:id` – delete account (blocked for current super admin session).

### Reset/Bootstrap Flow
1. Run `npx tsx scripts/reset-auth.ts` to wipe `user/account/session/verification`.
2. Sign up via `/signup` with the account you want as the initial owner.
3. Log in once; the client calls `/api/auth/bootstrap`, which promotes that single user to `superadmin`.
4. Navigate to `/super-admin` to create additional accounts and assign their roles.

### UI Notes
- The dashboard now surfaces a “Console Super Admin” shortcut plus a debug switcher (non-production only).
- Account creation form requires name, email, password, role. Success reloads the table and clears the form.
- Table lists every user with an inline role selector and delete action.

