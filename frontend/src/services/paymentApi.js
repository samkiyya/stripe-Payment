import axios from 'axios';
import { appConfig } from '../config/appConfig';

const client = axios.create({
  baseURL: appConfig.apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10_000,
});

/**
 * @param {{ items: { id: string; quantity: number }[]; customerEmail?: string; metadata?: Record<string, string | number> }} payload
 * @param {AbortSignal} [signal]
 */
export const createPaymentIntent = async (payload, signal) => {
  const { data } = await client.post('/api/payments/create-intent', payload, {
    signal,
  });

  return data?.data;
};

/**
 * @param {string} paymentIntentId
 * @param {AbortSignal} [signal]
 */
export const confirmPaymentIntent = async (paymentIntentId, signal) => {
  const { data } = await client.post(
    '/api/payments/confirm-intent',
    {
      paymentIntentId,
    },
    { signal },
  );

  return data?.data;
};
