import { create } from 'axios';
import { env } from '@/config/env';
import { setupInterceptors } from './interceptors';

const api = create({
  baseURL: env.apiUrl,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    'X-Client-Type': 'mobile',
    // Evita a página de aviso do ngrok em desenvolvimento.
    'ngrok-skip-browser-warning': 'true',
  },
});

setupInterceptors(api);

export default api;
