import { createApp } from "vue";
import { createRouter, createWebHashHistory } from "vue-router";
import "ant-design-vue/dist/reset.css";
import App from "./App.vue";
import LocalTable from "./LocalTable.vue";

const mockManagement = import.meta.env.DEV && import.meta.env.VITE_MOCK_LIST_MANAGEMENT === "true";
const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: "/example", component: LocalTable },
    { path: "/", redirect: "/list" },
    { path: "/list", name: "list-management", component: () => import("./components/list/list.vue"), meta: { title: "列表管理" } },
    { path: "/form", name: "form-management", component: () => import("./components/form/list.vue"), meta: { title: "表单管理" } },
    { path: "/components", name: "component-demo", component: () => import("./component-demo.vue"), meta: { title: "组件演示" } },
    {
      path: "/list-info",
      name: "list-info",
      component: () => import("./components/list/info.vue"),
      props: mockManagement ? { initialConfigId: 1 } : false,
      meta: { title: "列表配置" },
    },
    {
      path: "/form-info",
      alias: "/form-inf",
      name: "form-info",
      component: () => import("./components/form/info/info.vue"),
      props: mockManagement ? { initialConfigId: 101 } : false,
      meta: { title: "表单配置" },
    },
  ],
});
createApp(App).use(router).mount("#app");
