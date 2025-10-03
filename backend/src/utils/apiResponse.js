const buildSuccessResponse = (message, data = {}) => ({
  success: true,
  message,
  data,
});

const buildErrorResponse = (message, code, details) => ({
  success: false,
  message,
  code,
  details,
});

module.exports = {
  buildSuccessResponse,
  buildErrorResponse,
};
