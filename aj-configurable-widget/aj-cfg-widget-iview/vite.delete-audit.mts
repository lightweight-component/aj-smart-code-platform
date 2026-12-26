import vue from "@vitejs/plugin-vue";
import {demoApi} from "../aj-cfg-widget-element/demo-api.ts";
export default {plugins:[vue(),demoApi()],server:{fs:{allow:[process.cwd(),process.cwd()+"/../node_modules"]}}}
