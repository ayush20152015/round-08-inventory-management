'use strict';

const asyncHandler = require('../utils/asyncHandler');

module.exports = (reservationService) => ({
  create: asyncHandler(async (req, res) => {
    res.status(201).json(await reservationService.create(req.body));
  }),

  get(req, res) {
    res.json(reservationService.get(req.params.id));
  },

  release(req, res) {
    res.json(reservationService.release(req.params.id));
  },

  fulfil(req, res) {
    res.json(reservationService.fulfil(req.params.id));
  },
});
