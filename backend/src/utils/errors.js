const { HTTP_STATUS } = require('../constants/httpStatus');
const { ERROR_CODES } = require('../constants/errorCodes');

class AppError extends Error {
  /**
   * @param {string} message
   * @param {number} statusCode
   * @param {unknown} [details]
   * @param {string} [code]
   */
  constructor(message, statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR, details, code = ERROR_CODES.INTERNAL_ERROR) {
    super(message);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.details = details;
    this.code = code;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

class ValidationError extends AppError {
  /**
   * @param {string} message
   * @param {unknown} [details]
   */
  constructor(message, details) {
    super(message, HTTP_STATUS.BAD_REQUEST, details, ERROR_CODES.VALIDATION_ERROR);
  }
}

class StripeWebhookError extends AppError {
  /**
   * @param {string} message
   */
  constructor(message) {
    super(message, HTTP_STATUS.BAD_REQUEST, undefined, ERROR_CODES.SIGNATURE_VERIFICATION_FAILED);
  }
}

module.exports = {
  AppError,
  ValidationError,
  StripeWebhookError,
};
