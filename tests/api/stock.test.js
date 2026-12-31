'use strict';

const { setup } = require('../helpers');

describe('receiving and issuing', () => {
  test('receiving adds stock', async () => {
    const { post } = await setup();
    const response = await post('/stock/receipts', { sku: 'BOLT', warehouse: 'NORTH', quantity: 5 });
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ sku: 'BOLT', warehouse: 'NORTH', onHand: 15, reserved: 0, available: 15 });
  });

  test('an unknown product answers 404', async () => {
    const { post } = await setup();
    expect((await post('/stock/receipts', { sku: 'GEAR', warehouse: 'NORTH', quantity: 5 })).status).toBe(404);
  });

  test('more than there is cannot be issued', async () => {
    const { post, stock } = await setup();
    const response = await post('/stock/issues', { sku: 'BOLT', warehouse: 'NORTH', quantity: 11 });
    expect(response.status).toBe(409);
    expect((await stock('BOLT')).onHand).toBe(10);
  });

  test('reserved goods cannot be issued', async () => {
    const { post, reserve } = await setup();
    await reserve('ORD-1', ['BOLT', 'NORTH', 8]);
    expect((await post('/stock/issues', { sku: 'BOLT', warehouse: 'NORTH', quantity: 3 })).status).toBe(409);
    expect((await post('/stock/issues', { sku: 'BOLT', warehouse: 'NORTH', quantity: 2 })).status).toBe(201);
  });
});

describe('transfers', () => {
  const transfer = { sku: 'BOLT', from: 'NORTH', to: 'SOUTH', quantity: 4, reference: 'TR-1' };

  test('move stock from one warehouse to the other', async () => {
    const { post, stock } = await setup();
    const response = await post('/stock/transfers', transfer);
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ from: { warehouse: 'NORTH', onHand: 6 }, to: { warehouse: 'SOUTH', onHand: 4 } });
    expect((await stock('BOLT')).onHand).toBe(10);
  });

  test('cannot move more than is available', async () => {
    const { post } = await setup();
    expect((await post('/stock/transfers', { ...transfer, quantity: 11 })).status).toBe(409);
  });

  test('to an unknown warehouse change nothing', async () => {
    const { post, stock } = await setup();
    expect((await post('/stock/transfers', { ...transfer, to: 'MOON' })).status).toBe(404);
    expect((await stock('BOLT')).onHand).toBe(10);
  });
});

describe('history and alerts', () => {
  test('movements show the balance after each change, newest first', async () => {
    const { post, movements } = await setup();
    await post('/stock/issues', { sku: 'BOLT', warehouse: 'NORTH', quantity: 3, reference: 'SCRAP' });
    expect((await movements('BOLT')).map(({ type, quantity, balance, reference }) => [type, quantity, balance, reference])).toEqual([
      ['issue', -3, 7, 'SCRAP'], ['receipt', 10, 10, 'PO-1'],
    ]);
  });

  test('the overview adds up all warehouses', async () => {
    const { post, reserve, stock } = await setup();
    await post('/stock/receipts', { sku: 'BOLT', warehouse: 'SOUTH', quantity: 5 });
    await reserve('ORD-1', ['BOLT', 'NORTH', 2]);
    expect(await stock('BOLT')).toMatchObject({ sku: 'BOLT', reorderLevel: 3, onHand: 15, reserved: 2, available: 13 });
  });

  test('a product at its reorder level is reported', async () => {
    const { api, post } = await setup();
    await post('/stock/issues', { sku: 'BOLT', warehouse: 'NORTH', quantity: 7 });
    const { body } = await api.get('/api/alerts/low-stock');
    expect(body.data).toContainEqual({ sku: 'BOLT', name: 'Bolt M8', reorderLevel: 3, available: 3 });
  });
});

describe('master data', () => {
  test('a product code can only be used once', async () => {
    const { post } = await setup();
    expect((await post('/products', { sku: 'BOLT', name: 'Another bolt' })).status).toBe(409);
  });

  test('a warehouse needs a name', async () => {
    const { post } = await setup();
    expect((await post('/warehouses', { code: 'EAST' })).status).toBe(400);
  });
});
