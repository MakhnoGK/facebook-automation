import axios from 'axios';

const apiBaseUrl = String(import.meta.env.VITE_API_URL ?? '');
const apiKey = String(import.meta.env.VITE_API_KEY ?? '');

export const api = axios.create({
  baseURL: apiBaseUrl,
  headers: {
    'Content-Type': 'application/json',
    'X-API-Key': apiKey,
  },
});

export function getInternalApiHeaders(): Record<string, string> {
  return apiKey ? { 'x-internal-key': apiKey } : {};
}

interface ApiErrorPayload {
  message?: string | string[];
}

export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const message = error.response?.data?.message;

    if (Array.isArray(message)) {
      return message.join(', ');
    }

    if (typeof message === 'string' && message.trim() !== '') {
      return message;
    }

    if (typeof error.message === 'string' && error.message.trim() !== '') {
      return error.message;
    }
  }

  if (error instanceof Error && error.message.trim() !== '') {
    return error.message;
  }

  return 'Something went wrong while talking to the API.';
}
