import vue from "@vitejs/plugin-vue";
import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import { demoApi } from "./demo-api.ts";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const target = env.VITE_DEV_PROXY_TARGET;
  return {
    plugins: [vue(), !target && env.VITE_MOCK_LIST_MANAGEMENT !== "false" && demoApi()],
    server: target ? { proxy: { "/api": { target, changeOrigin: true, rewrite: path => path.replace(/^\/api/, "") } } } : undefined,
    build: {
      rolldownOptions: { output: { codeSplitting: { includeDependenciesRecursively: false, groups: [
        { name: "editor", test: /codemirror|@lezer/ },
        { name: "common-icons", test: /@ant-design[\\/]icons/, minShareCount: 2, priority: 10 },
        { name: "icons", test: /@ant-design[\\/]icons/, maxSize: 350000 },
        { name: "antd", test: /ant-design-vue/, maxSize: 450000 },
      ] } } },
    },
    test: {
      environment: "jsdom",
      setupFiles: ["./tests/setup.ts"],
    },
  };
});
