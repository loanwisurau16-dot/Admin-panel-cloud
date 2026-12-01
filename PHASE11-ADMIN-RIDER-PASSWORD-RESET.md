# Chutki Admin Panel – Phase 11

## Changes
- Added a Reset Rider Password section inside the existing Manage Rider modal.
- Requires two matching password entries, 12–128 characters.
- Calls the deployed Cloudflare Worker endpoint `POST /api/admin/riders/reset-password`.
- Sends the current Admin JWT from the existing session.
- Shows success/error toast messages and clears both password fields after success.
- Does not store the new password in Firebase, local storage, or application state beyond the active form.

## Deploy
1. Replace the contents of the Admin Panel GitHub repository with this ZIP's project files (preserve repository-specific secrets/workflow settings).
2. Let the existing GitHub Actions workflow build and deploy.
3. Open Riders, Ratings & GPS → Manage on a rider.
4. Scroll to Reset Rider Password, enter a unique password twice (12–128 characters), and tap Reset Rider Password.
5. Ask the rider to sign in using the new password.

## Requirements
- Cloudflare Worker Phase 10 must already be deployed.
- D1 `users.token_version` migration must have succeeded.
- Admin must be signed in using a Cloudflare Admin account.
- This source ZIP has not been built here: dependencies were not installed in this environment. Verify the GitHub Actions build before using it.
