import { cloudflare } from "@cloudflare/vite-plugin";

import { createHostConfig } from "@hub/config/vite";

export default createHostConfig({
  name: "orchestrator",
  port: 5173,
  // Runs the Worker (wrangler.jsonc) inside Vite's dev server, in workerd,
  // and builds it next to the hub's assets.
  plugins: [cloudflare()],
});
