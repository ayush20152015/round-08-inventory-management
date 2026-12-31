'use strict';

require('dotenv').config({ quiet: true });

module.exports = {
  port: Number(process.env.PORT) || 3008,
  databaseFile: process.env.DATABASE_FILE || 'inventory.db',
};
