import { serve } from './serve.mjs';
const server = await serve(8806);
try {
  process.env.LOCAL = server.url;
  await import('./live.mjs');
} finally {
  server.stop();
}
