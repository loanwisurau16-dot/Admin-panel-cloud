# Chutki Admin - Phase 3 Quick Order Status Update

This phase adds an admin-only Cloudflare Worker endpoint:
POST /api/admin/orders/status
JSON body: { "orderId": "...", "status": "PREPARING|READY_FOR_PICKUP|OUT_FOR_DELIVERY" }

The Worker validates the JWT, checks the admin role, validates the requested status, confirms the order exists, blocks changes for delivered/cancelled/picked_up orders, then updates only orders.status and orders.updated_at in D1.

The Admin Panel quick status action now calls this endpoint and updates local UI state after success. Other order actions (notes, cancel, bulk cancel, rider assignment, refunds) remain on Firebase and are NOT migrated in this phase.

Deploy Worker first, then run GitHub Actions build/deploy for the Admin Panel. Verify with a non-critical test order before using on live orders.
