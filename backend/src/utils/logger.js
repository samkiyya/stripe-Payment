const pino = require('pino');
const config = require('../config/env');

const logger = pino({
  level: config.logLevel,
  base: { env: config.env },
  transport:
    config.env === 'development'
      ? {
          target: 'pino-pretty',
          options: {
            colorize: true,
            translateTime: 'SYS:standard',
            singleLine: true,
          },
        }
      : undefined,
});

const morganStream = {
  /**
   * @param {string} message
   */
  write(message) {
    logger.info(message.trim());
  },
};

module.exports = { logger, morganStream };
