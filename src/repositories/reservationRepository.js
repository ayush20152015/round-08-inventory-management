'use strict';

class ReservationRepository {
  constructor(db, clock) {
    this.db = db;
    this.clock = clock;
  }

  insert(orderId, lines) {
    const { lastInsertRowid: id } = this.db
      .prepare("INSERT INTO reservations (order_id, status, created_at) VALUES (?, 'active', ?)")
      .run(orderId, new Date(this.clock.now()).toISOString());
    const line = this.db.prepare(
      'INSERT INTO reservation_lines (reservation_id, sku, warehouse, quantity) VALUES (@id, @sku, @warehouse, @quantity)',
    );
    lines.forEach((item) => line.run({ id, ...item }));
    return this.findById(id);
  }

  findById(id) {
    const reservation = this.db
      .prepare('SELECT id, order_id AS orderId, status, created_at AS createdAt FROM reservations WHERE id = ?')
      .get(id);
    if (!reservation) return null;
    const lines = this.db
      .prepare('SELECT sku, warehouse, quantity FROM reservation_lines WHERE reservation_id = ? ORDER BY rowid')
      .all(id);
    return { ...reservation, lines };
  }

  findActiveByOrder(orderId) {
    return this.db.prepare("SELECT id FROM reservations WHERE order_id = ? AND status = 'active'").get(orderId);
  }

  setStatus(id, status) {
    this.db.prepare('UPDATE reservations SET status = ? WHERE id = ?').run(status, id);
    return this.findById(id);
  }
}

module.exports = ReservationRepository;
