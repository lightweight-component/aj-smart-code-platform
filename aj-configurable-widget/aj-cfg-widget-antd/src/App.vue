<script setup lang="ts">
import { ConfigProvider as AConfigProvider } from "ant-design-vue";
import zhCn from "ant-design-vue/es/locale/zh_CN";
const demo = import.meta.env.DEV && !import.meta.env.VITE_DEV_PROXY_TARGET && import.meta.env.VITE_MOCK_LIST_MANAGEMENT !== "false";
</script>

<template>
  <AConfigProvider :locale="zhCn" :auto-insert-space-in-button="false">
    <nav>
      <strong>AJ 可配置组件 · Ant Design Vue</strong>
      <RouterLink to="/example">表格示例</RouterLink>
      <RouterLink to="/list">列表管理</RouterLink>
      <RouterLink to="/form">表单管理</RouterLink>
      <small v-if="demo">本地演示 · 重启开发服务后重置</small>
      <RouterLink to="/components">组件演示</RouterLink>
    </nav>
    <section class="workspace"><RouterView /></section>
  </AConfigProvider>
</template>

<style>
body { margin: 0; background: #f5f7fa; color: #243447; font: 14px/1.6 system-ui, sans-serif; }
nav { background: white; display: flex; gap: 28px; padding: 16px 3%; align-items: center; flex-wrap: wrap; }
nav strong { font-size: 18px; }
nav small { margin-left: auto; color: #64748b; }
nav a { color: #41526b; text-decoration: none; }
nav .router-link-active, a:hover { color: #1262ca; }
a { cursor: pointer; }
.workspace { margin: 24px 2%; }
.workspace > .config-table { background: white; padding: 20px; box-sizing: border-box; }
</style>