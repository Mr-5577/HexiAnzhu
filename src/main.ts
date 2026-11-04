import { createApp } from "vue";
import ElementPlus from "element-plus";
import "element-plus/dist/index.css";
import "./assets/styles/variables.scss"; // CSS变量定义（必须最先导入）
import "./assets/styles/element-override.scss"; // Element Plus样式覆盖
import "./assets/styles/global.css";
import zhCn from "element-plus/es/locale/lang/zh-cn";

// ===== 引入 vxe-table 和 vxe-pc-ui =====
import VxeUIBase, { VxeUI } from "vxe-pc-ui";
import "vxe-pc-ui/lib/style.css";
import VxeUITable from "vxe-table";
import "vxe-table/lib/style.css";
import VxeUIPluginRenderElement from "@vxe-ui/plugin-render-element";
import "@vxe-ui/plugin-render-element/dist/style.css";
import {
  ElInput,
  ElInputNumber,
  ElSelect,
  ElCascader,
  ElDatePicker,
  ElTimeSelect,
} from "element-plus";
VxeUI.setConfig({
  zIndex: 3000, // 根据项目实际 z-index 情况调整，建议大于弹窗层级
});

import App from "./App.vue";
// 基础表格组件
import BaseTable from "@/components/base/base-table.vue";
import VxeEditableTable from "@/components/base/vxe-editable-table.vue";
// 项目树组件
import ProjectTreeSelector from "@/components/business/project-tree-selector.vue";
import SelectWithAll from "@/components/base/base-select-with-all.vue"; //下拉多选框
// 建设中占位组件
import BuildingPlaceholder from "@/components/business/building-placeholder.vue";
// 路由
import router from "./router";
// 引入状态管理
import pinia from "./stores";
// 引入ElementPlus图标
import * as ElementPlusIconsVue from "@element-plus/icons-vue";
// 权限指令
import { setupPermission } from "./directives/permission";

VxeUIPluginRenderElement.component(ElInput);
VxeUIPluginRenderElement.component(ElInputNumber);
VxeUIPluginRenderElement.component(ElSelect);
VxeUIPluginRenderElement.component(ElCascader);
VxeUIPluginRenderElement.component(ElDatePicker);
VxeUIPluginRenderElement.component(ElTimeSelect);
VxeUI.use(VxeUIPluginRenderElement); // 注册 VxeUIPluginRenderElement

const app = createApp(App);

// 全局注册所有图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component);
}

app.use(pinia);
app.use(router);
app.use(ElementPlus, {
  locale: zhCn,
});
app.use(VxeUIBase); // 注册 VxeUIBase
app.use(VxeUITable); // 注册 VxeUITable

setupPermission(app);
// 全局注册 BaseTable 组件
app.component("BaseTable", BaseTable);
app.component("VxeEditableTable", VxeEditableTable);
app.component("ProjectTreeSelector", ProjectTreeSelector);
app.component("SelectWithAll", SelectWithAll);
app.component("BuildingPlaceholder", BuildingPlaceholder);
app.mount("#app");
