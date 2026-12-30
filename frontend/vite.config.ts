import { defineConfig } from "vite";
export default defineConfig({
  server: {
    host: "127.0.0.1",
    proxy: { "/api/v1/targets/": "http://127.0.0.1:8788" },
  },
  build: { modulePreload: false },
});
