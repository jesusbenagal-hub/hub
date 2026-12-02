/**
 * The hub's Worker. Cloudflare only runs it for /api/* (run_worker_first in
 * wrangler.jsonc); any other path is a file of the hub or its index.html.
 */
export default {
  fetch(request) {
    const { pathname } = new URL(request.url);
    // TODO(phase-2): proxy /api/<app>/* to the app's API (step 9c).
    return Response.json({ message: `No API at ${pathname}` }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
