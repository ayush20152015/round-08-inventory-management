'use strict';

/** Stands in for the order service, which knows every order whose id starts with "ORD-". */
module.exports = function createOrderClient({ delay = 20 } = {}) {
  return {
    async exists(orderId) {
      await new Promise((resolve) => { setTimeout(resolve, delay); });
      return orderId.startsWith('ORD-');
    },
  };
};
