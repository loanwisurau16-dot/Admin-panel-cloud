CHUTKI PICKUP CODE PHASE 6
- Worker Admin READY_FOR_PICKUP override generates a random 6-digit pickup code only if no hash exists.
- Stores SHA-256 hash only; returns plaintext code once in response.
- Admin Panel displays newly generated code in an alert.
- Back up both deployed Worker and Admin Panel before replacing.
- Deploy Worker first, then Admin Panel.
- Test on a test order. If an existing pickup_code_hash exists, code is not regenerated or returned.
- Do not manually change order to picked_up or bypass pickup verification.
