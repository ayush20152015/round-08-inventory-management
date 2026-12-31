'use strict';

const withAvailable = (level) => ({ ...level, available: level.onHand - level.reserved });

class StockRepository {
  constructor(db, clock) {
    this.db = db;
    this.clock = clock;
  }

  /** Stock of a product in one warehouse. A product that was never there has zeros. */
  level(sku, warehouse) {
    const row = this.db
      .prepare('SELECT on_hand AS onHand, reserved FROM stock WHERE sku = ? AND warehouse = ?')
      .get(sku, warehouse);
    return withAvailable({ sku, warehouse, onHand: 0, reserved: 0, ...row });
  }

  levels(sku) {
    return this.db
      .prepare('SELECT warehouse, on_hand AS onHand, reserved FROM stock WHERE sku = ? ORDER BY warehouse')
      .all(sku)
      .map(withAvailable);
  }

  /** Adds the given amounts, which can be negative. */
  change(sku, warehouse, { onHand = 0, reserved = 0 }) {
    this.db
      .prepare(`INSERT INTO stock (sku, warehouse, on_hand, reserved) VALUES (@sku, @warehouse, @onHand, @reserved)
                ON CONFLICT (sku, warehouse) DO UPDATE
                SET on_hand = on_hand + excluded.on_hand, reserved = reserved + excluded.reserved`)
      .run({ sku, warehouse, onHand, reserved });
  }

  /** Changes the stock on hand and writes the movement that explains it. */
  move(sku, warehouse, { type, quantity, reference = null, reserved = 0 }) {
    const level = this.level(sku, warehouse);
    this.change(sku, warehouse, { onHand: quantity, reserved });
    this.db
      .prepare(`INSERT INTO movements (sku, warehouse, type, quantity, balance, reference, created_at)
                VALUES (?, ?, ?, ?, ?, ?, ?)`)
      .run(sku, warehouse, type, quantity, level.onHand, reference, new Date(this.clock.now()).toISOString());
    return level;
  }

  /** Newest first. */
  movements(sku) {
    return this.db
      .prepare(`SELECT id, sku, warehouse, type, quantity, balance, reference, created_at AS createdAt
                FROM movements WHERE sku = ? ORDER BY id DESC`)
      .all(sku);
  }

  /** Products whose available stock in all warehouses together is at or below their reorder level. */
  lowStock() {
    return this.db
      .prepare(`SELECT p.sku, p.name, p.reorder_level AS reorderLevel,
                       s.on_hand AS available
                FROM products p
                JOIN stock s ON s.sku = p.sku
                WHERE s.on_hand < p.reorder_level
                ORDER BY p.sku`)
      .all();
  }
}

module.exports = StockRepository;
