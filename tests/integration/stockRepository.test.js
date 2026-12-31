'use strict';

const { setup } = require('../helpers');
const StockRepository = require('../../src/repositories/stockRepository');

describe('StockRepository', () => {
  test('a product that was never in a warehouse has zeros there', async () => {
    const stock = new StockRepository((await setup()).db, Date);
    expect(stock.level('NUT', 'SOUTH')).toEqual({ sku: 'NUT', warehouse: 'SOUTH', onHand: 0, reserved: 0, available: 0 });
  });

  test('available stock is what is on hand and not reserved', async () => {
    const stock = new StockRepository((await setup()).db, Date);
    stock.change('BOLT', 'NORTH', { reserved: 4 });
    expect(stock.level('BOLT', 'NORTH')).toMatchObject({ onHand: 10, reserved: 4, available: 6 });
  });
});
