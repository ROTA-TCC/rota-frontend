export const env = {
  apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000',
  // Backend FastAPI "Rotas IA" (POIs + rotas SP, /api/v1). Separado do backend NestJS (apiUrl).
  rotaIaUrl: process.env.EXPO_PUBLIC_ROTA_IA_URL || 'http://localhost:8000',
};

