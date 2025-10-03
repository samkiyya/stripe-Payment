const { buildErrorResponse } = require('../utils/apiResponse');
const { HTTP_STATUS } = require('../constants/httpStatus');
const { logger } = require('../utils/logger');
const { AppError } = require('../utils/errors');
const { ERROR_CODES } = require('../constants/errorCodes');

const notFoundHandler = (req, res, next) => {
  const message = `Route not found: ${req.method} ${req.originalUrl}`;
  next(new AppError(message, HTTP_STATUS.NOT_FOUND));
};

const errorHandler = (err, req, res, _next) => {
  let statusCode = err.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let code = err.code;

  if (err.message && err.message.includes('not permitted by the configured CORS policy')) {
    statusCode = HTTP_STATUS.FORBIDDEN;
    code = ERROR_CODES.VALIDATION_ERROR;
  }

  logger.error(
    {
      err,
      requestId: req.id,
      path: req.originalUrl,
      method: req.method,
    },
    err.message,
  );

  res.status(statusCode).json(
    buildErrorResponse(
      statusCode === HTTP_STATUS.INTERNAL_SERVER_ERROR
        ? 'An unexpected error occurred.'
        : err.message,
      code,
      err.details,
    ),
  );
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
