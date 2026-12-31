# Sample cases

Each case starts with a freshly started service. Run them all, or one by its number:

```bash
npm run samples
npm run samples -- 3
```

A response can contain more fields than shown here. Names in angle brackets are values from an earlier response.

## 1. Receive and issue goods

10 bolts arrive and 3 leave.

**Step 1. Input**

```http
POST /api/warehouses

{ "code": "NORTH", "name": "North" }
```

**Expected output**

```http
201
```

**Step 2. Input**

```http
POST /api/warehouses

{ "code": "SOUTH", "name": "South" }
```

**Expected output**

```http
201
```

**Step 3. Input**

```http
POST /api/products

{ "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3 }
```

**Expected output**

```http
201
```

**Step 4. Input**

```http
POST /api/stock/receipts

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 10, "reference": "PO-1" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/stock/issues

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 3 }
```

**Expected output**

```http
201
```

**Step 6. Input**

```http
GET /api/stock/BOLT
```

**Expected output**

```http
200

{
  "sku": "BOLT",
  "onHand": 7,
  "warehouses": [
    {
      "warehouse": "NORTH",
      "onHand": 7,
      "reserved": 0,
      "available": 7
    }
  ]
}
```

## 2. Transfer between warehouses

The total of 10 stays the same, and both sides appear in the history.

**Step 1. Input**

```http
POST /api/warehouses

{ "code": "NORTH", "name": "North" }
```

**Expected output**

```http
201
```

**Step 2. Input**

```http
POST /api/warehouses

{ "code": "SOUTH", "name": "South" }
```

**Expected output**

```http
201
```

**Step 3. Input**

```http
POST /api/products

{ "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3 }
```

**Expected output**

```http
201
```

**Step 4. Input**

```http
POST /api/stock/receipts

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 10, "reference": "PO-1" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/stock/transfers

{ "sku": "BOLT", "from": "NORTH", "to": "SOUTH", "quantity": 4, "reference": "TR-1" }
```

**Expected output**

```http
201

{ "from": { "warehouse": "NORTH", "onHand": 6 }, "to": { "warehouse": "SOUTH", "onHand": 4 } }
```

**Step 6. Input**

```http
GET /api/stock/BOLT/movements
```

**Expected output**

```http
200

{
  "data": [
    {
      "type": "transfer_in",
      "quantity": 4,
      "balance": 4
    },
    {
      "type": "transfer_out",
      "quantity": -4,
      "balance": 6
    },
    {
      "type": "receipt",
      "quantity": 10,
      "balance": 10
    }
  ]
}
```

## 3. Reserved goods cannot leave

8 of 10 are reserved, so only 2 are available.

**Step 1. Input**

```http
POST /api/warehouses

{ "code": "NORTH", "name": "North" }
```

**Expected output**

```http
201
```

**Step 2. Input**

```http
POST /api/warehouses

{ "code": "SOUTH", "name": "South" }
```

**Expected output**

```http
201
```

**Step 3. Input**

```http
POST /api/products

{ "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3 }
```

**Expected output**

```http
201
```

**Step 4. Input**

```http
POST /api/stock/receipts

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 10, "reference": "PO-1" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/reservations

{ "orderId": "ORD-1", "lines": [{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 8 }] }
```

**Expected output**

```http
201
```

**Step 6. Input**

```http
POST /api/stock/issues

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 3 }
```

**Expected output**

```http
409

{ "error": { "code": "INSUFFICIENT_STOCK" } }
```

**Step 7. Input**

```http
POST /api/stock/issues

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 2 }
```

**Expected output**

```http
201

{ "onHand": 8, "reserved": 8, "available": 0 }
```

## 4. A refused reservation reserves nothing

There are no bolts in SOUTH, so the first line must not stay reserved.

**Step 1. Input**

```http
POST /api/warehouses

{ "code": "NORTH", "name": "North" }
```

**Expected output**

```http
201
```

**Step 2. Input**

```http
POST /api/warehouses

{ "code": "SOUTH", "name": "South" }
```

**Expected output**

```http
201
```

**Step 3. Input**

```http
POST /api/products

{ "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3 }
```

**Expected output**

```http
201
```

**Step 4. Input**

```http
POST /api/stock/receipts

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 10, "reference": "PO-1" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/reservations

{
  "orderId": "ORD-1",
  "lines": [
    {
      "sku": "BOLT",
      "warehouse": "NORTH",
      "quantity": 5
    },
    {
      "sku": "BOLT",
      "warehouse": "SOUTH",
      "quantity": 1
    }
  ]
}
```

**Expected output**

```http
409

{ "error": { "code": "INSUFFICIENT_STOCK" } }
```

**Step 6. Input**

```http
GET /api/stock/BOLT
```

**Expected output**

```http
200

{ "onHand": 10, "reserved": 0, "available": 10 }
```

## 5. Shipping a reservation

The goods are no longer on hand and no longer reserved.

**Step 1. Input**

```http
POST /api/warehouses

{ "code": "NORTH", "name": "North" }
```

**Expected output**

```http
201
```

**Step 2. Input**

```http
POST /api/warehouses

{ "code": "SOUTH", "name": "South" }
```

**Expected output**

```http
201
```

**Step 3. Input**

```http
POST /api/products

{ "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3 }
```

**Expected output**

```http
201
```

**Step 4. Input**

```http
POST /api/stock/receipts

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 10, "reference": "PO-1" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/reservations

{ "orderId": "ORD-1", "lines": [{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 4 }] }
```

**Expected output**

```http
201

{ "status": "active" }
```

`<id>` is the `id` of this response.

**Step 6. Input**

```http
POST /api/reservations/<id>/fulfil
```

**Expected output**

```http
200

{ "status": "fulfilled" }
```

**Step 7. Input**

```http
GET /api/stock/BOLT
```

**Expected output**

```http
200

{ "onHand": 6, "reserved": 0, "available": 6 }
```

## 6. Low stock at exactly the reorder level

3 are left and the reorder level is 3.

**Step 1. Input**

```http
POST /api/warehouses

{ "code": "NORTH", "name": "North" }
```

**Expected output**

```http
201
```

**Step 2. Input**

```http
POST /api/warehouses

{ "code": "SOUTH", "name": "South" }
```

**Expected output**

```http
201
```

**Step 3. Input**

```http
POST /api/products

{ "sku": "BOLT", "name": "Bolt M8", "reorderLevel": 3 }
```

**Expected output**

```http
201
```

**Step 4. Input**

```http
POST /api/stock/receipts

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 10, "reference": "PO-1" }
```

**Expected output**

```http
201
```

**Step 5. Input**

```http
POST /api/stock/issues

{ "sku": "BOLT", "warehouse": "NORTH", "quantity": 7 }
```

**Expected output**

```http
201
```

**Step 6. Input**

```http
GET /api/alerts/low-stock
```

**Expected output**

```http
200

{ "data": [{ "sku": "BOLT", "reorderLevel": 3, "available": 3 }] }
```
