'use strict';

const SELECT_PRODUCT = 'SELECT sku, name, reorder_level AS reorderLevel FROM products';

class CatalogueRepository {
  constructor(db) {
    this.db = db;
  }

  findProduct(sku) {
    return this.db.prepare(`${SELECT_PRODUCT} WHERE sku = ?`).get(sku);
  }

  insertProduct(product) {
    this.db.prepare('INSERT INTO products (sku, name, reorder_level) VALUES (@sku, @name, @reorderLevel)').run(product);
    return product;
  }

  findWarehouse(code) {
    return this.db.prepare('SELECT code, name FROM warehouses WHERE code = ?').get(code);
  }

  insertWarehouse(warehouse) {
    this.db.prepare('INSERT INTO warehouses (code, name) VALUES (@code, @name)').run(warehouse);
    return warehouse;
  }
}

module.exports = CatalogueRepository;
