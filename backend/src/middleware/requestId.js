const { randomUUID } = require('node:crypto');

const REQUEST_ID_HEADER = 'x-request-id';

const assignRequestId = (req, res, next) => {
  const existingId = req.headers[REQUEST_ID_HEADER];
  const requestId = typeof existingId === 'string' ? existingId : randomUUID();
  req.id = requestId;
  res.setHeader(REQUEST_ID_HEADER, requestId);
  next();
};

module.exports = { assignRequestId, REQUEST_ID_HEADER };
