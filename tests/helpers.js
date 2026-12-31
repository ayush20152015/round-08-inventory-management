'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');
const { openDatabase } = require('../src/db/database');

/** Two warehouses (NORTH, SOUTH) and two products. NORTH starts with 10 bolts. */
async function setup() {
  const db = openDatabase(':memory:');
  const orderClient = { exists: jest.fn(async () => true) };
  const api = request(createApp({ db, orderClient }));
  const post = (path, body = {}) => api.post(`/api${path}`).send(body).then((response) => response);

  await post('/warehouses', { code: 'NORTH', name: 'North' });
  await post('/warehouses', { code: 'SOUTH', name: 'South' });
  await post('/products', { sku: 'BOLT', name: 'Bolt M8', reorderLevel: 3 });
  await post('/products', { sku: 'NUT', name: 'Nut M8' });
  await post('/stock/receipts', { sku: 'BOLT', warehouse: 'NORTH', quantity: 10, reference: 'PO-1' });

  const stock = async (sku) => (await api.get(`/api/stock/${sku}`)).body;
  const movements = async (sku) => (await api.get(`/api/stock/${sku}/movements`)).body.data;
  const reserve = (orderId, ...lines) =>
    post('/reservations', { orderId, lines: lines.map(([sku, warehouse, quantity]) => ({ sku, warehouse, quantity })) });
  return { db, api, post, stock, movements, reserve, orderClient };
}

module.exports = { setup };
