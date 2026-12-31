'use strict';

const { AppError, conflict, notFound } = require('../utils/errors');
const { validateReservation } = require('../utils/validators');

class ReservationService {
  constructor({ db, catalogue, stock, reservations, orderClient }) {
    this.db = db;
    this.catalogue = catalogue;
    this.stock = stock;
    this.reservations = reservations;
    this.orderClient = orderClient;
  }

  async checkOrder(orderId) {
    let exists;
    try {
      exists = await this.orderClient.exists(orderId);
    } catch {
      throw new AppError(502, 'ORDER_SERVICE_UNAVAILABLE', 'The order could not be checked. Try again.');
    }
    if (!exists) throw new AppError(422, 'UNKNOWN_ORDER', `Order ${orderId} does not exist`);
  }

  requireAvailable({ sku, warehouse, quantity }) {
    if (!this.catalogue.findProduct(sku)) throw notFound(`Product ${sku} does not exist`);
    if (!this.catalogue.findWarehouse(warehouse)) throw notFound(`Warehouse ${warehouse} does not exist`);
    const { available } = this.stock.level(sku, warehouse);
    if (available < quantity) {
      throw conflict(`Only ${available} of ${sku} available in ${warehouse}`, 'INSUFFICIENT_STOCK');
    }
  }

  async create(input) {
    const { orderId, lines } = validateReservation(input);
    if (this.reservations.findActiveByOrder(orderId)) {
      throw conflict(`Order ${orderId} already has a reservation`, 'ALREADY_RESERVED');
    }
    for (const line of lines) {
      this.requireAvailable(line);
      await this.checkOrder(orderId);
      this.stock.change(line.sku, line.warehouse, { reserved: line.quantity });
    }
    return this.reservations.insert(orderId, lines);
  }

  get(id) {
    const reservation = this.reservations.findById(id);
    if (!reservation) throw notFound(`Reservation ${id} does not exist`);
    return reservation;
  }

  getActive(id) {
    const reservation = this.get(id);
    if (reservation.status === 'released') {
      throw conflict(`The reservation is already ${reservation.status}`, 'INVALID_STATE');
    }
    return reservation;
  }

  release(id) {
    return this.db.transaction(() => {
      const { lines } = this.getActive(id);
      lines.forEach(({ sku, warehouse, quantity }) => this.stock.change(sku, warehouse, { reserved: -quantity }));
      return this.reservations.setStatus(id, 'released');
    })();
  }

  /** The goods leave the warehouse: they are no longer reserved and no longer on hand. */
  fulfil(id) {
    return this.db.transaction(() => {
      const { orderId, lines } = this.getActive(id);
      lines.forEach(({ sku, warehouse, quantity }) => {
        this.stock.move(sku, warehouse, { type: 'fulfilment', quantity: -quantity, reference: orderId });
      });
      return this.reservations.setStatus(id, 'fulfilled');
    })();
  }
}

module.exports = ReservationService;
