import { proxyRequest } from "./services/proxy-request";

/**
 * The hub's Worker. Cloudflare only runs it for /api/* (run_worker_first in
 * wrangler.jsonc); any other path is a file of the hub or its index.html.
 */
export default {
  fetch(request, env) {
    return proxyRequest(request, env.API_ROUTES);
  },
} satisfies ExportedHandler<Env>;
