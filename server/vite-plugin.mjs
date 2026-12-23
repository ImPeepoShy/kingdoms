import { resolve } from 'node:path';
import { createApi } from './api.mjs';

/** Same account API in the dev server and local production preview. */
export function eldholmApiPlugin() {
  function install(server) {
    const api = createApi({ databasePath: resolve(server.config.root,'.data','eldholm.sqlite'), origin: process.env.ELDHOLM_ORIGIN });
    server.middlewares.use((req,res,next)=>{
      const url = req.url || '';
      if (url === '/api' || url.startsWith('/api/')) { void api.handle(req,res); }
      else next();
    });
    server.httpServer?.once('close',()=>api.close());
  }
  return { name:'eldholm-account-api', configureServer:install, configurePreviewServer:install };
}
