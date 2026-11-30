# Chutki Customer App ↔ Admin Control Coverage

This Admin build adds the missing customer-facing feature controls to **Customer App Customizer (CMS)**. The Customer App source was audited for all `settings.*` reads: 67 distinct setting keys were found, and all 67 now have an Admin-side management path (CMS or the existing Limits & Panel Controls panel).

## Existing Admin sections retained

- Dashboard / operational overview
- Product approvals and low-stock review
- Customer App Customizer (brand, theme, hero/banner, coupon, delivery fees, announcements, feature switches, categories)
- Limits & Panel Controls (customer wallet limits, rider/store payout limits, commission, support contacts, store/rider controls)
- Orders and dispatch
- UPI verification
- Customer wallet requests
- Rider payouts and COD settlements
- Store payouts
- Stores and catalog management
- Delivery fleet / rider management
- Customers / block controls
- Service areas and zone delivery policy
- Feedback / helpline
- Reports
- Security center

## Added controls in Customer App Customizer

### Payment and checkout
- Card payment, wallet payment, COD, UPI and coupon availability
- Maximum COD order value
- Minimum order value, delivery fee, free-delivery threshold and handling fee
- Scheduled delivery enablement and custom delivery slot labels
- Rider tip enablement and suggested tip amounts

### Customer features
- Cashback enablement and percentage
- Chutki Plus enablement, plan price and validity
- Delivery PIN / QR visibility
- Favourite stores
- Refund requests
- Store ratings
- Store quick-add
- Voice search
- Referral programme and referral bonuses

### Catalog and discovery
- Stock-limit enforcement
- Stock badges
- Nearby-store radius
- Prioritize nearby stores
- Editable customer categories and category keywords

### Risk and operations
- Strict anti-scam shield
- Block COD for flagged users
- Maximum active orders per customer
- Spam auto-block threshold
- Customer action cooldown
- Maintenance mode and customer-facing notice
- Emergency / weather announcement ticker

## Firebase path

All newly added settings are published using `update()` to the existing path:

`admin/settings`

The Customer App already reads these setting keys from Firebase. Existing keys are preserved because the Admin saves with a partial update rather than replacing the whole settings node.

## Important limits and production cautions

1. These are Admin UI controls for features already implemented in the supplied Customer App. They do not create new payment providers, delivery-slot capacity management, a subscription billing system, or backend fraud enforcement.
2. The customer app's anti-scam, COD, stock, cashback, and payment restrictions are client-side checks. A modified client can bypass client-side logic. Critical money, stock, order-state, OTP, and fraud decisions need trusted server-side enforcement or carefully validated database rules.
3. Keep the private `/admin` node Admin-only. The current rules use Admin UID authorization and publish only an explicit allowlist through `/publicSettings`; never replace this with public read access to the full `/admin` tree.
4. A full production build was not run in this environment because the ZIP does not include installed npm dependencies. TypeScript/TSX syntax transpilation passed for the modified source files; dependency-backed type checking and browser/device testing remain required.

## Files changed

- `src/types.ts`
- `src/components/CmsAndControlsPanels.tsx`


## Cross-panel integration and security patch (2026-11-20)

### Verified source projects
- Admin: React + TypeScript/Vite project (`Deliver-rider-main`).
- Customer: React + TypeScript/Vite project plus a separate native Kotlin Android app (`chutki-user-main`).
- Rider: native Kotlin Android app (`chutki-deliver-main`).
- Store/Restaurant: native Kotlin Android app (`Resturant-main`).

### Implemented in this patch
- Admin continues to read and write the private source of truth at `admin/settings`.
- Admin now projects an explicit allowlist of customer/store/rider runtime settings to `publicSettings` whenever `admin/settings` changes. This avoids publishing the whole private `admin` tree.
- Customer web app now listens to `publicSettings`.
- Rider Android and Store Android repositories now observe `publicSettings` for shared runtime settings.
- Added `publicSettings` rules: public read, Admin-only write.
- Changed `/admin` read/write to Admin-only.
- Tightened customer self-profile writes so a customer cannot change their own `isAdmin`, `blocked`, or `walletBalance` fields through the parent profile write rule.

### Deployment requirement
Deploy the included `database.rules.json` to the Firebase Realtime Database for project `test-2a0d0` before relying on the public settings projection. The Admin app must be signed in as a UID whose `/customers/{uid}/isAdmin` value is `true`. Existing data in `/admin/settings` remains the source of truth; do not manually copy private admin nodes to `/publicSettings`.

### Not claimed as complete
- This patch does not make client-side order/payment/stock/cash/refund calculations tamper-proof. Firebase rules and/or a trusted backend must enforce financial and order-state transitions.
- Store commission rules, rider agreement acceptance, payouts, COD settlement, and all workflow state transitions require separate path-by-path authorization and adversarial testing.
- The customer app has a separate native Kotlin package; its UI currently does not demonstrate that every web customer setting is wired to the native UI.
- The complete production Android and web builds/device tests have not yet been run.


### Additional rider controls added in this update
- Distance-based earning enablement and per-kilometre rate
- Distance base pay, included base distance, minimum trip earning, and road multiplier
- Daily trip target and target bonus
- Mandatory delivery proof photo
- Mandatory latest agreement acceptance
- Rider agreement version/title/body/link and privacy policy title/body/link

These fields are included in the Admin-to-`publicSettings` allowlist and are read by the supplied Rider Android repository.
