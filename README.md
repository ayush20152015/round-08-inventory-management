# Inventory API

## Overview

A wholesaler tracks its stock in several warehouses with this service. Goods arrive, leave and move between warehouses.
When a customer orders, the goods are reserved until they are shipped. The yearly stocktake showed that the numbers in the
system don't match the shelves.

Data is stored in SQLite. `npm start` creates `inventory.db` in this folder; delete it to start again. Before stock is
reserved, the order is checked with the order service. That service is simulated here: it knows every order whose id starts
with `ORD-`.

## What already works

- Creating products and warehouses
- Receiving and issuing goods, and reading the stock of a product
- Reserving goods for one order at a time, and releasing them

## Required changes

1. **Transfers.** `POST /api/stock/transfers` is only a sketch. It must follow the rules below.
2. **Reservations.** They must be complete, and safe when many orders arrive together.
3. **Stock changes.** No request may make stock negative or take goods that are reserved.
4. **Alerts and history.** The low-stock list and the stock history must be right.

## Bug reports

**INV-801: Negative stock.** Some products have less than zero units in a warehouse.

**INV-803: Promised to two customers.** Two orders came in at almost the same time and both got the last units.

**INV-805: Reserved for nobody.** After an order was refused because one product was missing, its other products stayed
reserved.

**INV-806: Goods vanished during a transfer.** Somebody mistyped the destination. The request failed, but the goods are
gone from the source.

**INV-808: Shipped goods are still reserved.** After shipping, the available stock drops by twice the quantity. Some
orders were even shipped twice.

**INV-810: History is one step behind.** The balance next to a movement is the balance before it.

**INV-812: Useless alerts.** We get alerts for products that another warehouse has plenty of. Products that never arrived
are missing from the list, and so are products that are exactly at their reorder level.

**INV-814: Too little reserved.** An order listed the same product twice, with 4 and 2 units. Only 2 were reserved.

## API

Errors look like `{ "error": { "code": "INSUFFICIENT_STOCK", "message": "..." } }`. Invalid input answers `400`. An unknown
product, warehouse or reservation answers `404`, also when it is named in the body.

| Method and path | Body | Success | Other errors |
|---|---|---|---|
| `POST /api/products` | `{ "sku", "name", "reorderLevel" }` | `201` | `409` |
| `POST /api/warehouses` | `{ "code", "name" }` | `201` | `409` |
| `POST /api/stock/receipts` | `{ "sku", "warehouse", "quantity", "reference" }` | `201` and the stock level | |
| `POST /api/stock/issues` | the same | `201` and the stock level | `409` `INSUFFICIENT_STOCK` |
| `POST /api/stock/transfers` | `{ "sku", "from", "to", "quantity", "reference" }` | `201` and `{ "from": level, "to": level }` | `409` `INSUFFICIENT_STOCK` |
| `GET /api/stock/:sku` | none | `200`, the overview | |
| `GET /api/stock/:sku/movements` | none | `200` and `{ "data": [movement] }`, newest first | |
| `GET /api/alerts/low-stock` | none | `200` and `{ "data": [alert] }`, by `sku` | |
| `POST /api/reservations` | `{ "orderId", "lines": [{ "sku", "warehouse", "quantity" }] }` | `201` and the reservation | see below |
| `GET /api/reservations/:id` | none | `200` | |
| `POST /api/reservations/:id/release` | none | `200` and the reservation | `409` `INVALID_STATE` |
| `POST /api/reservations/:id/fulfil` | none | `200` and the reservation | `409` `INVALID_STATE` |

Reserving can also answer `409` (`INSUFFICIENT_STOCK` or `ALREADY_RESERVED`), `422` `UNKNOWN_ORDER` and `502`
`ORDER_SERVICE_UNAVAILABLE`.

Stock level, overview, movement, alert and reservation:

```json
{ "sku": "BOLT", "warehouse": "NORTH", "onHand": 10, "reserved": 4, "available": 6 }
```

```json
{
  "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3, "onHand": 15, "reserved": 4, "available": 11,
  "warehouses": [{ "warehouse": "NORTH", "onHand": 10, "reserved": 4, "available": 6 }]
}
```

```json
{
  "id": 7, "sku": "BOLT", "warehouse": "NORTH", "type": "issue", "quantity": -3, "balance": 7, "reference": "SCRAP",
  "createdAt": "2025-06-01T10:00:00.000Z"
}
```

```json
{ "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3, "available": 3 }
```

```json
{
  "id": 1, "orderId": "ORD-1", "status": "active", "createdAt": "2025-06-01T10:00:00.000Z",
  "lines": [{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 4 }]
}
```

## Business rules

- A quantity is a whole number from 1 to 1000000. `reference` is optional text. `reorderLevel` is a whole number from 0,
  with 0 as the default.
- `available` is `onHand` minus `reserved`. Issues, transfers and reservations can use only what is available in that
  warehouse.
- A refused request changes nothing at all.
- A transfer needs two different warehouses. The total stock on hand of the product stays the same.
- Every change of the stock on hand has a movement. Its `type` is `receipt`, `issue`, `transfer_out`, `transfer_in` or
  `fulfilment`. `quantity` is negative when goods leave, and `balance` is the stock on hand in that warehouse afterwards. A
  transfer writes two movements with the same reference, `transfer_out` first.
- Reserving and releasing don't move goods, so they write no movement.
- A reservation covers all of its lines or none. Lines with the same product and warehouse are added together, and appear
  as one line in the position of the first.
- An order has at most one active reservation.
- Reservation status: `active` → `released` or `fulfilled`. Both are final.
- Fulfilling means the goods are shipped: they are no longer on hand and no longer reserved. Its movements have the order id
  as reference.
- A product has low stock when what is available in **all** warehouses together is at or below its reorder level. Products
  that were never in stock count as 0.

`createApp` accepts a `db`, an `orderClient` and a `clock`. The tests use them, so keep them working.

## Sample cases

[SAMPLE_CASES.md](SAMPLE_CASES.md) shows requests with their expected output. `npm run samples` runs them and shows the difference
between the expected and the received output.

## Running the project

Requires Node.js 20 or newer. Run these from this folder.

```bash
npm install
cp .env.example .env     # optional: only needed to change the port
npm start                # http://localhost:3008
```

```bash
npm test                 # everything
npm run samples          # the sample cases
npm run test:unit
npm run test:integration
npm run test:api
npx jest -t "part of a test name"
npm run lint
```

## What to submit

Suggested time: **75–90 minutes**.

- Resolve every bug report and complete every item under "Required changes". Some of the provided
  tests and sample cases fail today; all of them should pass when you are done.
- The tests and sample cases are examples, not the full specification. This document is the specification,
  and your work is assessed against all of it.
- You don't have to write tests. Leave the provided tests and `samples/` as they are.
- Keep what already works working, and keep the documented endpoints, status codes and the exports
  that the existing tests use.
- Leave your finished work in this folder. No build step or packaging is needed.
