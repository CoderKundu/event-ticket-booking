import cors, { type CorsOptions } from 'cors';

/**
 * CORS_ORIGIN is a comma-separated list of the frontend's addresses. In production
 * only those may call the API from a browser; when it is unset (local development)
 * any origin may. Read per request, so a changed setting applies without a rebuild.
 */
export const corsPolicy = cors((_req, callback) => {
  const allowed = (process.env.CORS_ORIGIN ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  const options: CorsOptions = { origin: allowed.length > 0 ? allowed : '*' };
  callback(null, options);
});
