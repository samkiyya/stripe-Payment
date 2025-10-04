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
 * @param {{ signal?: AbortSignal }} [options]
 */
export const createPaymentIntent = async (payload, options = {}) => {
  const { data } = await client.post('/api/payments/create-intent', payload, {
    signal: options.signal,
  });

  return data?.data;
};

/**
 * @param {string} paymentIntentId
 * @param {{ signal?: AbortSignal }} [options]
 */
export const confirmPaymentIntent = async (paymentIntentId, options = {}) => {
  const { data } = await client.post(
    '/api/payments/confirm-intent',
    {
      paymentIntentId,
    },
    { signal: options.signal },
  );

  return data?.data;
};

/**
 * @param {{
 *  items: {
 *    id?: string;
 *    customAmount?: number;
 *    currency?: string;
 *    quantity: number;
 *    name?: string;
 *    description?: string;
 *    adjustableQuantity?: { enabled: boolean; minimum?: number; maximum?: number };
 *  }[];
 *  customerEmail?: string;
 *  metadata?: Record<string, string | number>;
 *  allowPromotionCodes?: boolean;
 *  automaticTax?: boolean;
 *  collectPhoneNumber?: boolean;
 *  shippingAddressCollection?: string[];
 *  billingAddressCollection?: 'auto' | 'required';
 *  afterCompletion?: { type: 'redirect'; redirectUrl: string } | { type: 'hosted_confirmation'; customMessage?: string };
 * }} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export const createPaymentLink = async (payload, options = {}) => {
  const { data } = await client.post('/api/payments/payment-link', payload, {
    signal: options.signal,
  });

  return data?.data;
};

/**
 * @param {{
 *  items: {
 *    id?: string;
 *    customAmount?: number;
 *    currency?: string;
 *    quantity: number;
 *    name?: string;
 *    description?: string;
 *    adjustableQuantity?: { enabled: boolean; minimum?: number; maximum?: number };
 *  }[];
 *  customerEmail?: string;
 *  metadata?: Record<string, string | number>;
 *  successUrl?: string;
 *  cancelUrl?: string;
 *  mode?: 'payment';
 *  allowPromotionCodes?: boolean;
 *  automaticTax?: boolean;
 *  collectPhoneNumber?: boolean;
 *  shippingAddressCollection?: string[];
 *  billingAddressCollection?: 'auto' | 'required';
 * }} payload
 * @param {{ signal?: AbortSignal }} [options]
 */
export const createCheckoutSession = async (payload, options = {}) => {
  const { data } = await client.post('/api/payments/checkout-session', payload, {
    signal: options.signal,
  });

  return data?.data;
};

/**
 * @param {string} sessionId
 * @param {{ signal?: AbortSignal }} [options]
 */
export const getCheckoutSession = async (sessionId, options = {}) => {
  const { data } = await client.get(`/api/payments/checkout-session/${sessionId}`, {
    signal: options.signal,
  });

  return data?.data;
};
