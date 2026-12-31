'use strict';

module.exports = (stockService) => ({
  receive(req, res) {
    res.status(201).json(stockService.receive(req.body));
  },

  issue(req, res) {
    res.status(201).json(stockService.issue(req.body));
  },

  transfer(req, res) {
    res.status(201).json(stockService.transfer(req.body));
  },

  overview(req, res) {
    res.json(stockService.overview(req.params.sku));
  },

  movements(req, res) {
    res.json({ data: stockService.movements(req.params.sku) });
  },

  lowStock(req, res) {
    res.json({ data: stockService.lowStock() });
  },
});
