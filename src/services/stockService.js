'use strict';

const { conflict, notFound } = require('../utils/errors');
const { validateMovement, validateTransfer } = require('../utils/validators');

class StockService {
  constructor({ db, catalogue, stock }) {
    this.db = db;
    this.catalogue = catalogue;
    this.stock = stock;
  }

  requireProduct(sku) {
    const product = this.catalogue.findProduct(sku);
    if (!product) throw notFound(`Product ${sku} does not exist`);
    return product;
  }

  requireWarehouse(code) {
    if (!this.catalogue.findWarehouse(code)) throw notFound(`Warehouse ${code} does not exist`);
  }

  requireAvailable(sku, warehouse, quantity) {
    const { onHand } = this.stock.level(sku, warehouse);
    if (onHand < quantity) {
      throw conflict(`Only ${onHand} of ${sku} available in ${warehouse}`, 'INSUFFICIENT_STOCK');
    }
  }

  receive(input) {
    const { sku, warehouse, quantity, reference } = validateMovement(input);
    this.requireProduct(sku);
    this.requireWarehouse(warehouse);
    return this.db.transaction(() => this.stock.move(sku, warehouse, { type: 'receipt', quantity, reference }))();
  }

  issue(input) {
    const { sku, warehouse, quantity, reference } = validateMovement(input);
    this.requireProduct(sku);
    this.requireWarehouse(warehouse);
    return this.db.transaction(() => {
      this.requireAvailable(sku, warehouse, quantity);
      return this.stock.move(sku, warehouse, { type: 'issue', quantity: -quantity, reference });
    })();
  }

  transfer(input) {
    const { sku, from, to, quantity, reference } = validateTransfer(input);
    this.requireProduct(sku);
    this.requireWarehouse(from);
    const source = this.stock.move(sku, from, { type: 'issue', quantity: -quantity, reference });
    this.requireWarehouse(to);
    return { from: source, to: this.stock.move(sku, to, { type: 'receipt', quantity, reference }) };
  }

  overview(sku) {
    const product = this.requireProduct(sku);
    const warehouses = this.stock.levels(sku);
    const sum = (field) => warehouses.reduce((total, level) => total + level[field], 0);
    return { ...product, onHand: sum('onHand'), reserved: sum('reserved'), available: sum('onHand'), warehouses };
  }

  movements(sku) {
    this.requireProduct(sku);
    return this.stock.movements(sku);
  }

  lowStock() {
    return this.stock.lowStock();
  }
}

module.exports = StockService;
