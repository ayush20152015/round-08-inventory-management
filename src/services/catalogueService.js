'use strict';

const { conflict } = require('../utils/errors');
const { validateProduct, validateWarehouse } = require('../utils/validators');

class CatalogueService {
  constructor(catalogueRepository) {
    this.catalogue = catalogueRepository;
  }

  createProduct(input) {
    const product = validateProduct(input);
    if (this.catalogue.findProduct(product.sku)) throw conflict(`Product ${product.sku} already exists`);
    return this.catalogue.insertProduct(product);
  }

  createWarehouse(input) {
    const warehouse = validateWarehouse(input);
    if (this.catalogue.findWarehouse(warehouse.code)) throw conflict(`Warehouse ${warehouse.code} already exists`);
    return this.catalogue.insertWarehouse(warehouse);
  }
}

module.exports = CatalogueService;
