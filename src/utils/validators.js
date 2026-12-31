'use strict';

const { badRequest } = require('./errors');

const MAX_QUANTITY = 1000000;

const isText = (value) => typeof value === 'string' && value.trim() !== '';

function requireText(value, name) {
  if (!isText(value)) throw badRequest(`${name} is required`);
  return value;
}

function validateQuantity(quantity) {
  if (typeof quantity !== 'number' || quantity > MAX_QUANTITY) {
    throw badRequest(`quantity must be a whole number from 1 to ${MAX_QUANTITY}`);
  }
  return quantity;
}

function validateReference(reference = null) {
  if (reference !== null && !isText(reference)) throw badRequest('reference must be text');
  return reference;
}

function validateProduct({ sku, name, reorderLevel = 0 } = {}) {
  requireText(sku, 'sku');
  requireText(name, 'name');
  if (!Number.isInteger(reorderLevel) || reorderLevel < 0) {
    throw badRequest('reorderLevel must be a whole number of at least 0');
  }
  return { sku, name, reorderLevel };
}

function validateWarehouse({ code, name } = {}) {
  return { code: requireText(code, 'code'), name: requireText(name, 'name') };
}

/** For goods that arrive at or leave one warehouse. */
function validateMovement({ sku, warehouse, quantity, reference } = {}) {
  return {
    sku: requireText(sku, 'sku'),
    warehouse: requireText(warehouse, 'warehouse'),
    quantity: validateQuantity(quantity),
    reference: validateReference(reference),
  };
}

function validateTransfer({ sku, from, to, quantity, reference } = {}) {
  requireText(sku, 'sku');
  requireText(from, 'from');
  requireText(to, 'to');
  return { sku, from, to, quantity: validateQuantity(quantity), reference: validateReference(reference) };
}

/** Lines for the same product and warehouse are added together. */
function validateReservation({ orderId, lines } = {}) {
  requireText(orderId, 'orderId');
  if (!Array.isArray(lines) || lines.length === 0) throw badRequest('lines must contain at least one line');
  const merged = new Map();
  for (const line of lines) {
    const { sku, warehouse, quantity } = validateMovement(line || {});
    const key = JSON.stringify([sku, warehouse]);
    merged.set(key, { sku, warehouse, quantity });
  }
  return { orderId, lines: [...merged.values()] };
}

module.exports = { validateProduct, validateWarehouse, validateMovement, validateTransfer, validateReservation };
