
# API Routes Documentation

The Micro Cafe backend organizes its API endpoints into separate route modules.

## Route Organization

| Route Prefix | Route Module |
|---|---|
| /api/auth | authRoutes.js |
| /api | publicRoutes.js |
| /api | orderRoutes.js |
| /api | receiptRoutes.js |
| /api/admin | adminCatalogRoutes.js |
| /api/admin | adminBatchRoutes.js |

## Purpose

- Authentication routes handle admin authentication.
- Public routes provide application-related endpoints.
- Order routes manage order-related requests.
- Receipt routes handle receipt-related operations.
- Admin catalog routes manage catalog operations.
- Admin batch routes handle batch-related operations.

All route modules are registered through `server.js`.
