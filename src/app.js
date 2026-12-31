'use strict';

const express = require('express');
const CatalogueRepository = require('./repositories/catalogueRepository');
const StockRepository = require('./repositories/stockRepository');
const ReservationRepository = require('./repositories/reservationRepository');
const CatalogueService = require('./services/catalogueService');
const StockService = require('./services/stockService');
const ReservationService = require('./services/reservationService');
const createOrderClient = require('./services/orderClient');
const createRoutes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/**
 * orderClient: { exists(orderId) } resolves to a boolean, or rejects when the order service is unavailable.
 * clock: { now() } in milliseconds.
 */
function createApp({ db, orderClient = createOrderClient(), clock = Date }) {
  const catalogue = new CatalogueRepository(db);
  const stock = new StockRepository(db, clock);
  const reservations = new ReservationRepository(db, clock);
  const services = {
    catalogueService: new CatalogueService(catalogue),
    stockService: new StockService({ db, catalogue, stock }),
    reservationService: new ReservationService({ db, catalogue, stock, reservations, orderClient }),
  };

  const app = express();
  app.use(express.json());
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/api', createRoutes(services));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
