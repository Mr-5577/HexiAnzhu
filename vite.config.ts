import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import { resolve } from "path";
import Icons from "unplugin-icons/vite";
import IconsResolver from "unplugin-icons/resolver";
import Components from "unplugin-vue-components/vite";
import { ElementPlusResolver } from "unplugin-vue-components/resolvers";
import dayjs from "dayjs";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // 加载环境变量
  const env = loadEnv(mode, process.cwd(), "");
  const isDev = mode === "development";
  const isProd = mode === "production";
  const isStaging = mode === "staging";
  const timestamp = dayjs().format("YYYYMMDDHHmmss"); // 20251217142359（年月日时分秒）
  // console.log("mode:", mode);
  // console.log("env:", env);
  return {
    plugins: [
      vue(),
      Components({
        resolvers: [
          ElementPlusResolver(),
          IconsResolver({
            enabledCollections: ["ep"],
          }),
        ],
        dts: true,
      }),
      Icons({
        autoInstall: true,
        compiler: "vue3",
      }),
    ],
    resolve: {
      alias: {
        "@": resolve(__dirname, "src"),
        "@components": resolve(__dirname, "src/components"),
        "@views": resolve(__dirname, "src/views"),
        "@utils": resolve(__dirname, "src/utils"),
        "@stores": resolve(__dirname, "src/stores"),
        "@assets": resolve(__dirname, "src/assets"),
      },
    },
    base: "/",
    css: {
      preprocessorOptions: {
        scss: {
          // 让组件内的 `@use "mixins" as *;` 能解析到 src/styles/mixins.scss
          loadPaths: [resolve(__dirname, "src/styles")],
        },
      },
    },
    server: {
      host: true,
      port: 3000,
      open: true,
      hmr: true, // 热更新
      proxy: {
        "/api": {
          // target: env.VITE_API_BASE_URL_ACTUAL, // 开发环境
          // target: "http://sys.hexianzhu.com", // 正式环境
          target: "http://10.215.215.6:8090", // 测试环境
          // target: "http://192.168.20.200:8091",  // 本地调试环境
          changeOrigin: true, // 允许跨域
          ws: true,
          // rewrite: (path) => path,  // 保持路径不变
          rewrite: (path) => path.replace(/^\/api/, ""), // 去掉/api
        },
      },
    },
    build: {
      outDir: `dist-${mode}`, // 根据不同环境输出到不同目录
      sourcemap: isDev || isStaging, // 非生产环境生成sourcemap
      minify: isProd ? "esbuild" : false,
      // 生产环境文件名带时间戳
      ...(isProd && {
        rollupOptions: {
          output: {
            entryFileNames: `assets/[name].${timestamp}.[hash:8].js`,
            chunkFileNames: `assets/[name].${timestamp}.[hash:8].js`,
            assetFileNames: `assets/[name].${timestamp}.[hash:8].[ext]`,
          },
        },
      }),
    },
  };
});
