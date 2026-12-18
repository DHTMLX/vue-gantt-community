import { defineConfig } from "vite";
import framework from "@vitejs/plugin-vue";
import dts from "vite-plugin-dts";
export default defineConfig({
  plugins: [framework(), dts({ outDir: "dist/types", tsconfigPath: "tsconfig.json" }), {
    name: "core-css", enforce: "pre", resolveId(id) { return id === "dhtmlx-gantt/codebase/dhtmlxgantt.css" ? "\0core-css" : null; },
    load(id) { return id === "\0core-css" ? "export {};" : null; },
    generateBundle() { this.emitFile({ type: "asset", fileName: "vue-gantt.css", source: '@import "dhtmlx-gantt/codebase/dhtmlxgantt.css";\n' }); }
  }],
  build: { sourcemap: true, minify: false, lib: { entry: "src/index.mit.ts", formats: ["es"], fileName: () => "dhtmlxgantt.vue.es.js" },
    rollupOptions: { external: id => {
      if (id === "dhtmlx-gantt/codebase/dhtmlxgantt.css") return false;
      if (id.startsWith("dhtmlx-gantt/")) throw new Error("Unsupported core subpath: " + id);
      return /^(?:dhtmlx-gantt|vue)(?:\/|$)/.test(id);
    }, output: {  } } }
});
