'use strict';

const { setup } = require('../helpers');

describe('reservations', () => {
  test('reserving keeps the goods in the warehouse but makes them unavailable', async () => {
    const { reserve, stock } = await setup();
    const response = await reserve('ORD-1', ['BOLT', 'NORTH', 4]);
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ orderId: 'ORD-1', status: 'active', lines: [{ sku: 'BOLT', warehouse: 'NORTH', quantity: 4 }] });
    expect((await stock('BOLT')).warehouses[0]).toMatchObject({ onHand: 10, reserved: 4, available: 6 });
  });

  test('more than the available stock cannot be reserved', async () => {
    const { reserve } = await setup();
    await reserve('ORD-1', ['BOLT', 'NORTH', 7]);
    const response = await reserve('ORD-2', ['BOLT', 'NORTH', 4]);
    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('INSUFFICIENT_STOCK');
  });

  test('simultaneous orders cannot reserve the same goods', async () => {
    const { reserve, stock } = await setup();
    const responses = await Promise.all([1, 2, 3, 4].map((n) => reserve(`ORD-${n}`, ['BOLT', 'NORTH', 6])));
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409, 409, 409]);
    expect((await stock('BOLT')).reserved).toBe(6);
  });

  test('an order is reserved completely or not at all', async () => {
    const { reserve, stock } = await setup();
    const response = await reserve('ORD-1', ['BOLT', 'NORTH', 5], ['NUT', 'NORTH', 1]);
    expect(response.status).toBe(409);
    expect((await stock('BOLT')).reserved).toBe(0);
  });

  test('releasing makes the goods available again', async () => {
    const { post, reserve, stock } = await setup();
    const { body } = await reserve('ORD-1', ['BOLT', 'NORTH', 4]);
    expect((await post(`/reservations/${body.id}/release`)).body.status).toBe('released');
    expect((await stock('BOLT')).warehouses[0]).toMatchObject({ onHand: 10, reserved: 0, available: 10 });
  });

  test('fulfilling takes the reserved goods out of the warehouse', async () => {
    const { post, reserve, stock } = await setup();
    const { body } = await reserve('ORD-1', ['BOLT', 'NORTH', 4]);
    expect((await post(`/reservations/${body.id}/fulfil`)).body.status).toBe('fulfilled');
    expect((await stock('BOLT')).warehouses[0]).toMatchObject({ onHand: 6, reserved: 0, available: 6 });
  });

  test('a reservation can only be fulfilled once', async () => {
    const { post, reserve } = await setup();
    const { body } = await reserve('ORD-1', ['BOLT', 'NORTH', 4]);
    await post(`/reservations/${body.id}/fulfil`);
    expect((await post(`/reservations/${body.id}/fulfil`)).status).toBe(409);
  });
});
