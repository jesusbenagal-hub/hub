import { federation } from "@module-federation/vite";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import {
  defineConfig,
  type Plugin,
  type PluginOption,
  type UserConfig,
} from "vite";

/** Dependencies the host and the remotes share as a single instance. */
const sharedDependencies = {
  react: { singleton: true },
  "react-dom": { singleton: true },
  "react-router": { singleton: true },
  "@hub/ui": { singleton: true },
};
interface AppConfigOptions {
  /** Name in the Module Federation runtime (the `mfName` of a remote). */
  name: string;
  /** Fixed local port, with `strictPort`. */
  port: number;
  /**
   * Extra Vite plugins. In a remote they run before React's (e.g. MDX); in
   * the host, after Module Federation's (e.g. Cloudflare's, for the Worker).
   */
  plugins?: PluginOption[];
}

function serverOptions(port: number) {
  return {
    server: { port, strictPort: true },
    preview: { port, strictPort: true },
  };
}

/** @module-federation/vite types its plugins as `any`: this checks each one. */
function isPlugin(value: unknown): value is Plugin {
  return typeof value === "object" && value !== null && "name" in value;
}

/**
 * Limits plugins to the browser build (Vite's "client" environment). With
 * Cloudflare's plugin, Vite also builds the Worker, which runs on Cloudflare,
 * not in the browser: Module Federation has nothing to do there.
 */
function onlyInBrowser(plugins: Plugin[]): Plugin[] {
  return plugins.map((plugin) => {
    const appliesTo = plugin.applyToEnvironment;
    return {
      ...plugin,
      applyToEnvironment: (environment) =>
        environment.name === "client" &&
        (appliesTo === undefined || appliesTo(environment)),
    };
  });
}

/**
 * Vite config for the orchestrator, the Module Federation host. It also
 * compiles Tailwind CSS: the host is the one that loads the base styles.
 */
export function createHostConfig({
  name,
  port,
  plugins = [],
}: AppConfigOptions): UserConfig {
  return defineConfig({
    plugins: [
      react(),
      tailwindcss(),
      ...onlyInBrowser(
        federation({
          name,
          shared: sharedDependencies,
          dts: false,
        }).filter(isPlugin),
      ),
      ...plugins,
    ],
    ...serverOptions(port),
  });
}
/** Vite config for a remote: exposes `./App` and publishes its manifest. */
export function createRemoteConfig({
  name,
  port,
  plugins = [],
}: AppConfigOptions): UserConfig {
  const { server, preview } = serverOptions(port);
  return defineConfig({
    plugins: [
      ...plugins,
      react(),
      tailwindcss(),
      federation({
        name,
        filename: "remoteEntry.js",
        manifest: true,
        exposes: {
          "./App": "./src/app.tsx",
        },
        shared: sharedDependencies,
        dts: false,
      }),
    ],
    server: { ...server, origin: `http://localhost:${port}` },
    preview,
  });
}
