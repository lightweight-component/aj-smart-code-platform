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
      rolldownOptions: { output: { codeSplitting: { groups: [
        { name: "editor", test: /codemirror|@lezer/ },
        { name: "icons", test: /@element-plus/ },
        { name: "tables", test: /components[\\/]table[\\/]/, priority: 10 },
        { name: "dates", test: /components[\\/](date-picker|time-picker)[\\/]/, priority: 10 },
        { name: "element", test: /node_modules[\\/]element-plus[\\/]es/ },
      ] } } },
    },
    test: {
      environment: "jsdom",
      // 与浏览器保持相同的 ESM 入口，确保表单校验加载正确的构造函数。
      server: { deps: { inline: ["element-plus", "async-validator"] } },
    },
  };
});
