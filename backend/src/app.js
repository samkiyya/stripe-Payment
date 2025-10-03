const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const config = require('./config/env');
const { assignRequestId } = require('./middleware/requestId');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const paymentRoutes = require('./routes/paymentRoutes');
const paymentWebhookRoutes = require('./routes/paymentWebhookRoutes');
const { morganStream } = require('./utils/logger');

const app = express();

app.set('trust proxy', 1);

app.use(assignRequestId);
app.use(helmet());
const allowedOrigins = new Set(config.clientOrigins);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }

      callback(new Error(`Origin ${origin} is not permitted by the configured CORS policy.`));
    },
    credentials: true,
  }),
);
app.use(morgan('combined', { stream: morganStream }));

// Stripe requires the raw body for webhook signature verification
app.use('/api/payments/webhook', paymentWebhookRoutes);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'payments-api',
    version: '1.0.0',
    environment: config.env,
  });
});

app.use('/api/payments', paymentRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
