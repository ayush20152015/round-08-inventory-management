'use strict';

const { Router } = require('express');
const createReservationController = require('../controllers/reservationController');
const createStockController = require('../controllers/stockController');

function createRoutes({ catalogueService, stockService, reservationService }) {
  const router = Router();
  const stock = createStockController(stockService);
  const reservations = createReservationController(reservationService);

  router.post('/products', (req, res) => {
    res.status(201).json(catalogueService.createProduct(req.body));
  });
  router.post('/warehouses', (req, res) => {
    res.status(201).json(catalogueService.createWarehouse(req.body));
  });

  router.post('/stock/receipts', stock.receive);
  router.post('/stock/issues', stock.issue);
  router.post('/stock/transfers', stock.transfer);
  router.get('/stock/:sku', stock.overview);
  router.get('/stock/:sku/movements', stock.movements);
  router.get('/alerts/low-stock', stock.lowStock);

  router.post('/reservations', reservations.create);
  router.get('/reservations/:id', reservations.get);
  router.post('/reservations/:id/release', reservations.release);
  router.post('/reservations/:id/fulfil', reservations.fulfil);
  return router;
}

module.exports = createRoutes;
