const config = require('../config/env');
const { AppError } = require('../utils/errors');
const { HTTP_STATUS } = require('../constants/httpStatus');

const headerName = 'x-admin-secret';

const ensureAdminKeyConfigured = () => {
  if (!config.admin?.apiKey) {
    throw new Error(
      'PAYMENTS_ADMIN_API_KEY is not configured but admin authentication middleware was invoked. Set the environment variable or remove the middleware.',
    );
  }
};

const adminAuth = (req, _res, next) => {
  try {
    ensureAdminKeyConfigured();
    const providedKey = req.headers[headerName];

    if (!providedKey || providedKey !== config.admin.apiKey) {
      throw new AppError(
        'Admin authorisation failed.',
        HTTP_STATUS.UNAUTHORIZED,
        { hint: `Provide the correct secret via the ${headerName} header.` },
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = {
  adminAuth,
  adminSecretHeader: headerName,
};
