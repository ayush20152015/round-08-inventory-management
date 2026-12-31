'use strict';

const { validateMovement, validateReservation, validateTransfer } = require('../../src/utils/validators');

describe('validateMovement', () => {
  const movement = { sku: 'BOLT', warehouse: 'NORTH', quantity: 5 };

  test('a reference is optional', () => {
    expect(validateMovement(movement)).toEqual({ ...movement, reference: null });
  });

  test.each([0, -5, 1.5])('a quantity of %p is rejected', (quantity) => {
    expect(() => validateMovement({ ...movement, quantity })).toThrow(/quantity/);
  });
});

describe('validateTransfer', () => {
  test('the warehouses must differ', () => {
    expect(() => validateTransfer({ sku: 'BOLT', from: 'NORTH', to: 'NORTH', quantity: 1 })).toThrow(/different/);
  });
});

describe('validateReservation', () => {
  test('at least one line is needed', () => {
    expect(() => validateReservation({ orderId: 'ORD-1', lines: [] })).toThrow(/lines/);
  });
});
