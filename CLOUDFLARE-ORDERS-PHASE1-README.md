# Chutki Admin - Orders Read-only Cloudflare Integration

This patch changes the Admin Panel's initial Orders read source to:
GET https://chutki-api.nurhussainpramanik15.workers.dev/api/admin/orders

It maps D1 snake_case/paise fields into the existing Admin Panel OrderRecord shape.
The Firebase order reference is still used by existing write actions (cancel, status, notes,
bill printing, etc.). Do not remove Firebase configuration or data yet.

Limitations:
- This is a one-time fetch when the authenticated Admin data effect starts; it is not realtime.
- Store/rider/customer profile lists and all other panels still use Firebase.
- Order write actions still write to Firebase, so the UI can become stale after a write until
  a later refresh/re-login. Do not use mutating order actions as a D1 migration test.
- Run `npm run lint` and `npm run build` in GitHub Actions before deploying.
