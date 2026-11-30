# Chutki Admin Panel – Bug Fix Audit (2026-11-20)

## Fixed in this source update

1. **Admin login role-check contradiction**
   - The previous guard rejected every account that had a `customers/{uid}` profile.
   - The Firebase authorization model identifies Admins using `customers/{uid}/isAdmin === true`.
   - The guard now permits that exact Admin profile and continues to reject customer, store, rider, and non-admin accounts.
   - Role verification now fails closed if Firebase cannot verify the profile; a database read error is no longer treated as permission to enter.

2. **Admin collection listeners denied by Realtime Database rules**
   - The Admin UI subscribes to whole collections such as `/customers`, `/orders`, `/walletRequests`, and `/feedbacks`.
   - The supplied rules only had child-level reads for several collections. Child rules do not grant permission to read the parent collection.
   - Admin-only parent reads have been added for those collections.

3. **Missing payout and settlement rules**
   - The supplied rules had no nodes for `/settlements`, `/riderPayouts`, or `/storePayouts`, so the root deny rule blocked these features.
   - Admin collection reads and Admin record updates are now allowed.
   - Rider/store users may create their own pending request records and read their own individual records. They cannot update existing payout/settlement records through these rules.

4. **Silent CMS/control save failures**
   - Customer CMS, panel controls, and category save/delete/reset operations now show an error toast and log the Firebase error when a write fails, instead of silently doing nothing.

5. **Restricted Accounts Manager**
   - Existing restrict/restore flow is retained. The Admin role and collection-read fixes above remove two blockers that could prevent the feature from loading or saving.

## Required Firebase setup

Deploy `database.rules.json` to the Realtime Database for the Firebase project configured in `src/firebase.ts` (`test-2a0d0`). Do not assume the rules file inside this ZIP is already live in Firebase.

The Admin account must have:

`customers/{ADMIN_UID}/isAdmin = true`

The Admin UID must not also have a store profile at `restaurants/{ADMIN_UID}` or rider profile at `deliveryPartners/{ADMIN_UID}`. Do not make a normal customer account Admin just to bypass the guard; use a dedicated Admin account.

## Verification performed

- Parsed `database.rules.json` successfully.
- Checked that the Admin parent-read rules exist for the collections used by the Admin listeners.
- TypeScript transpilation/syntax check passed for all 32 `.ts`/`.tsx` source files.

## Not verified / remaining limitations

- A dependency-backed TypeScript typecheck and production Vite build were not completed. `npm install` timed out in this environment and the ZIP does not include `node_modules`.
- Firebase Emulator tests and live Firebase permission tests were not run.
- Browser and Android device tests were not run.
- Existing Rider and Store clients read some payout/settlement collections at the root and filter records locally. These new rules intentionally do not expose all riders' or stores' payout records to other users. Those clients should be updated to query by their own UID before relying on their payout-history screens under these rules.
- Client-side financial controls are not a substitute for trusted server-side validation. Do not treat the client app as a trusted authority for money, stock, payout, or order-state decisions.
