# SmartBazar

A single-store supermarket application for local evaluation. Customers plan groceries and reserve stock, pickers assemble orders, cashiers record checkout, and administrators manage catalog, stock, procurement and reporting.

[Desktop storefront](desktop.png) · [Mobile storefront](mobile.png) · [বাংলা বাজার](bn-shop.png) · [বাংলা মোবাইল](bn-phone.png) · [খাবার পরিকল্পনা](bn-meal.png) · [ক্যাশিয়ার](bn-money.png) · [প্রশাসক](bn-admin.png)

## Run locally

Use Node.js 24.16 or later in the 24.x series with npm. In Windows PowerShell use npm.cmd if script execution is restricted.

```sh
npm ci
npm run seed
npm start
```

Open http://127.0.0.1:3000. No build step or separate database service is needed. The seed command is optional. Startup applies pending migrations 001.sql through 003.sql in order using SQLite user_version and initializes a database with no users. Running it again preserves existing users, stock and orders. Set DB to a new filename for a fresh dataset. The default file is smartbazar.db. Keep an active SQLite database on local storage outside cloud sync folders for ongoing use.

### Development accounts

Choose Sign in, select a role and press Continue. The development password for each account is **Smart1234!**. These credentials are for local demo use only.

| Role | Email | First action |
|---|---|---|
| Customer | customer@demo.local | Add groceries or open Meal planner |
| Picker | picker@demo.local | Accept a confirmed order |
| Cashier | cashier@demo.local | Find a ready order |
| Administrator | admin@demo.local | Review Overview and Reports |

Use separate browser profiles for simultaneous roles. Signing out and switching roles works in one tab. Session cookies are shared between tabs within a profile. Register creates only customers. Administrators create and edit picker and cashier accounts under Team. Editing an employee ends their existing sessions. Leave the new password field empty to keep their password. Administrators can assign a confirmed order directly to an active picker under Orders. Suspension invalidates existing sessions. Release active assignments in Orders before suspending a picker. Resolve pending substitution decisions first.

## Try a full sale

1. Add one Vine Tomatoes pack to the cart. Confirm with Ask me first. Note the SB number and print the slip if desired. The seed has 25 historical sales and one open order. The first new order in a fresh demo is SB-27.
2. Sign in as picker. Accept that order, start picking and enter the displayed barcode 894100000000. Collect the item and mark it Ready for checkout. Scanners that type into a focused input work. On compatible devices a camera button appears using BarcodeDetector over HTTPS or localhost.
3. Sign in as cashier. Search by number, SB reference or scan the order QR. Enter 100 cash against the seeded price of 80. The change is 20. Use Transactions for receipt printing and itemized return requests. Select quantities and enter a reason. Campaign sales require a full return. Shift records counted cash against the expected amount since the last close.
4. In the admin account review Orders, Inventory and Reports. Receive returned goods from the order after a cashier request. Filter by Return requests and approve or decline each request. Approved returns restore the original batches when the sale has lot records. Older transactions fall back to a separate returned lot. Refunded quantities are deducted from the original sales period. The receipt stays unchanged and shows the return history. Mixed tenders refund the remaining cash component first. Cash refunds are attributed to the requesting cashier when approved.
5. Enter supplier prices in Quotes. Filter by product and sort by cost, then issue a purchase order. Purchases supports multiple receipts against one product per PO. Enter batch, expiry and invoice reference. Settle records payment of the entire delivered balance. PO printing includes the related goods received notes. Supplier email links open your mail client.

## Planning and catalog

- The demo includes 103 products, 12 categories, three suppliers and eight recipes. Images are generated illustrations. Brands and weights printed on sample packaging may differ from database fields. Upload store-owned PNG, WebP or JPEG files under 1 MB per product for actual use.
- Recipe fields use product ID and base quantity pairs, for example `3:600,4:1000` for 600 g rice and 1,000 g chicken. Use the unit on each product record. Grams and milliliters are displayed as kg and L for large packs. Quantities scale by servings and portion factor, then round up to purchasable packs. Unsupported dishes require manual entry. Seed quantities are editable estimates and have not been independently verified.
- Weekly and monthly defaults match the product names in public/planner.js. Update that list and units for your store. Each child counts as 0.6 adult in these estimates. Guest planning divides servings across the listed dishes and merges shared ingredients. Ramadan planning combines three daily dish choices and staples. A budget shows utilization and does not enforce a spending cap.
- Use Saved for favorites and named lists. Save a plan directly from a planner, add its products to the cart later or delete it. In My orders, Unread filters staff updates. Under a purchased product’s Options menu, select a rating. Only purchases with retained quantities count toward the public average. For you ranks purchases, favorites and discounts. The language control in every role persists English or Bangla in local storage. The Bangla catalog covers the UI, seeded products and recipes, validation messages, order slips and receipt layouts. Product and recipe searches understand either language. Bengali numerals work in quantity, payment, order search and barcode fields. The locally served Noto Sans Bengali font supports offline printing. New store-specific names, descriptions and customer input use the entered language. Add translations to public/bn.js as needed. IDs, coupon codes, passwords, embedded packaging text and browser-native date or print dialogs use their original formats.
- Automatic replacement requires the same product name, category, size and unit at no higher net price. Ask mode can propose another item in the same category and pack size. Customers decide in My orders. If every line is missing the order is cancelled.
- Set product active to Inactive to archive. Each pack has a separate SKU and barcode. Use Categories for top-level categories and subcategories, and Brands for brand names. Renames update current product references. In Products choose a top-level category and a matching subcategory. New brand and root category names can also be entered directly. Costs and prices are in major currency units. Tax is a percentage. Product discount is an amount per pack.
- BAZAR10 gives 10% off eligible full-price items on a basket of at least 500 in the demo. A campaign needs a unique code, inclusive dates, a positive use cap and value. Enter comma-separated product IDs or leave blank for all products. Category filters match exact names. Fixed subtracts a per-pack amount, BOGO discounts pairs, Bundle requires all listed IDs, Weekend applies on Friday and Saturday, and Ramadan uses the specified date window. Loyalty redeems the rounded-up percentage value in points. Customers earn one point per 100 of pretax revenue. One campaign per order is allowed. Campaign orders lock quantities and substitutions. A missing line removes the coupon and returns redeemed points.
- Printable documents use the browser print dialog. Choose Save as PDF or select the thermal printer with an 80 mm roll, minimal margins and browser headers disabled. Hardware integration needs verification on the target device.

## Architecture and data

- server.ts provides the Node HTTP server, allowlisted static files, login throttling, hashed opaque session identifiers, 12-hour HttpOnly cookies and role-filtered snapshots. Requests use JSON POST /api/{action} and X-Smart: 1. Browser origins must match. The interface refreshes signed-in data every ten seconds.
- domain.ts validates permissions, order transitions, stock and pricing. Writes run under SQLite BEGIN IMMEDIATE. Confirmation request keys prevent duplicate client submissions. A unique payment per order and status validation prevent repeat settlement. Passwords use salted scrypt. Mutating operations are logged in audit.
- 001.sql defines the initial SQLite schema. 002.sql adds batch provenance, return requests and notification reads. 003.sql links categories and brands to the catalog and stores ratings. seed.ts creates the demo through the same business actions. Orders, lines, history, payments and pack snapshots preserve sale details. Reservations are tracked as product totals with order lines and ledger movements. Batch quantities are consumed by earliest expiry first. Expired lots are excluded from sellable stock. Physical write-offs use Inventory. Transfers are logged as separate inbound and outbound movements.
- public/app.js, planner.js, ops.js and admin.js use Preact via HTM standalone browser modules. public/math.js is shared between browser and server. Lucide icons, Plus Jakarta Sans and QR generation are served locally.
- Revenue excludes tax and discounts. Gross profit subtracts the stored line costs. Gross margin divides gross profit by revenue, with a zero fallback. Reports exclude refunded orders from their original sales periods. Cost uses the configured product cost at reservation. Receiving a new supplier price does not automatically change it. Date filters use Dhaka days. Inventory and balances are current snapshots. Select a report to filter, sort, page and export CSV or print all matching rows.

## Tests

```sh
npm test
npm run browser
npm run bangla
npm run verify
```

All tests use isolated in-memory databases. The verify command runs all three suites. The Bangla suite checks rendered text and viewport width, covers all roles, submits Bengali numerals and processes a return. The browser test expects Google Chrome installed on the machine and uses Playwright Core. It checks desktop and mobile viewport width, all planner modes, role switching, reservation, picking, QR token lookup, payment, PDF rendering, dashboard access, supplier quotes and receiving. API tests cover permissions, stock contention, product changes, pricing, substitutions, cancellation, retry handling, payment, returns, staff suspension and lot reconciliation.

## Deployment configuration

1. Provision a single Node 24 host with a private writable persistent volume and HTTPS reverse proxy. Install with npm ci --omit=dev. Run as a dedicated unprivileged service account from the repository directory.
2. Use .env.example as a reference. Set NODE_ENV=production, DEMO=false, DB to a new absolute local file path, ORIGIN to the exact HTTPS site origin without trailing slash, HOST=127.0.0.1, PORT and CURRENCY. Supply ADMIN_EMAIL and a strong random ADMIN_PASSWORD from a secret manager for initial bootstrap. Remove the bootstrap password after successful initialization. Never deploy a seeded demo file.
3. Run npm run seed once, then npm start under a service manager. Keep TLS termination, request limits and rate limiting at the proxy. Preserve the original host. Production cookies require HTTPS. A fresh production database has one administrator. Create suppliers before products, then recipes and staff.
4. Back up with SQLite online backup or stop the service before taking a consistent database copy including WAL files. Test restoration and upgrades on a separate copy. Back up before applying future schema changes.
5. Verify logins and device behavior with a staging database. This implementation is intended for evaluation. Review local tax, accounting, privacy, backup and operational requirements before live retail use.

## Integration boundaries

Payments, refunds and supplier settlements are **recorded simulations**. No card data is accepted, no funds move and no supplier messages are sent. A live gateway requires a provider-specific server adapter, environment-managed credentials, verified callbacks, reconciliation and separate failure and retry states. No gateway keys enable charging in this version.

The database is SQLite only. A PostgreSQL port, branch isolation, fully normalized shopping-list storage, finer financial permissions, server-side paging, independent security review and load testing remain outstanding. The current API uses role-filtered snapshots and synchronous SQLite, suitable for small local datasets. The embedded imagery and starter quantities are demo content.

## Adding Bangladeshi recipes

Run `npm run recipes` to add the bundled library to the selected DB. It preserves existing recipes and skips any recipe with an unmapped ingredient or mismatched unit. On the demo catalog it adds 42 recipes, taking the total to 50. The sample catalog now includes 400 g bread and correctly labels mustard oil and soy sauce in ml. The estimates are editable shopping quantities for four servings, not independently verified culinary formulas. Review before operational use. Repeating the command does not overwrite administrator changes.

Meal planner has a searchable recipe browser supporting English, Bangla and Romanized search terms. Click a matching recipe, enter servings, then generate the list. The catalog is in recipe-library.mjs.

Online recipes use TheMealDB. Set MEALDB_API_KEY in .env and restart. Test key 1 is for development; review provider terms for public deployment. Meal planner uses one search field for local recipes and online results (signed-in users, after an 800 ms typing pause). Selecting an online result opens its ingredients inside the app. Request admin review, then open Admin → Recipes: map every original ingredient to an active store product, enter the total amount in that product's displayed unit, and specify verified servings. Cup/spoon amounts are not guessed. Approve and save makes the recipe available in the normal planner with serving scaling, pack rounding and Add all to cart. Duplicate ingredient mappings to one product are summed. Missing mappings, stale units, duplicate approval and non-admin approval are rejected. Recipe source, original measurements, mappings and reviewer are stored in SQLite migration 004 and survive restart. Existing recipe names are not overwritten. Admins can also search and request recipes from their Recipes page. New recipe names and provider ingredient text retain their supplied language.

Online queries go to TheMealDB; Bangladesh coverage is not guaranteed. Search has an eight-second timeout, a bounded ten-minute cache and per-account rate limiting. Local recipes remain usable without the provider. Run `npm run recipe-review` for the mocked-provider browser flow covering review, cart, mobile layout and persistence; `npm test` includes mapping validation tests.

Run `node --test recipes.test.mjs` for importer and provider adapter checks.

The local .env persists MEALDB_API_KEY=1 and PORT=3100 for npm start. This is the public development key. To repair an older demo catalog, run node --env-file-if-exists=.env repair-recipe-catalog.mjs, then npm run recipes. The repair is idempotent, logs changes, preserves pack counts and historical snapshots, and refuses to change reserved or unexpected packs. Demo bread is stocked at 100 packs at an illustrative BDT 70 per pack.
