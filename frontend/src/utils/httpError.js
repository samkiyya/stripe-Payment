import axios from 'axios';
import { appConfig } from '../config/appConfig';

/**
 * Provides a human-friendly description for errors thrown by HTTP requests.
 * @param {unknown} error - Error thrown by Axios or the runtime.
 * @param {string} [fallbackMessage] - Message to fall back to when the error has no details.
 */
export const describeApiError = (error, fallbackMessage = 'Unable to complete request.') => {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ERR_NETWORK') {
      let configuredPort = 'the configured backend port';
      try {
        const { port } = new URL(appConfig.apiBaseUrl);
        configuredPort = port || '443';
      } catch {
        // Ignore URL parsing issues.
      }

      return `Network error: unable to reach the payments API at ${appConfig.apiBaseUrl}. Confirm the backend is running on port ${configuredPort}, that HTTPS is used where required, and that CORS allows ${window.location.origin}.`;
    }

    if (error.response) {
      const responseMessage = error.response.data?.message ?? error.message;
      const details = Array.isArray(error.response.data?.details)
        ? error.response.data.details.join(' ')
        : undefined;

      return [responseMessage, details].filter(Boolean).join(' ');
    }
  }

  if (error instanceof Error) {
    return error.message || fallbackMessage;
  }

  return fallbackMessage;
};
