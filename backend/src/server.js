const http = require('node:http');
const app = require('./app');
const config = require('./config/env');
const { logger } = require('./utils/logger');

const server = http.createServer(app);

const gracefulShutdown = (signal) => {
  logger.info({ signal }, 'Received shutdown signal, closing server.');
  server.close(() => {
    logger.info('HTTP server closed.');
    process.exit(0);
  });
};

server.listen(config.port, () => {
  logger.info(`Payments API listening on port ${config.port}`);
});

['SIGTERM', 'SIGINT'].forEach((signal) => {
  process.on(signal, () => gracefulShutdown(signal));
});

process.on('unhandledRejection', (reason) => {
  logger.error({ reason }, 'Unhandled promise rejection detected.');
});

process.on('uncaughtException', (error) => {
  logger.error({ err: error }, 'Uncaught exception detected.');
  process.exit(1);
});

module.exports = server;
