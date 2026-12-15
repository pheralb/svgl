import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

// Plugins:
import tailwindcss from "@tailwindcss/vite";
import { sveltekit } from "@sveltejs/kit/vite";
import { vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import devtoolsJson from "vite-plugin-devtools-json";
import contentCollections from "@content-collections/vite";

// Adapter:
import adapter from "@sveltejs/adapter-node";

const isSvelteTooling = /svelte-(check|language-server)/.test(
  process.argv[1] ?? "",
);

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      "content-collections": fileURLToPath(
        new URL("./.content-collections/generated", import.meta.url),
      ),
    },
  },
  plugins: [
    devtoolsJson(),
    tailwindcss(),
    sveltekit({
      extensions: [".svelte", ".svx"],
      preprocess: [vitePreprocess()],
      adapter: adapter(),
    }),
    !isSvelteTooling && contentCollections(),
  ],
});
