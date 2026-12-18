import dts from "rollup-plugin-dts";
export default { input: "dist/types/index.mit.d.ts", output: { file: "dist/dhtmlxgantt.vue.es.d.ts", format: "es" }, external: ["dhtmlx-gantt", "vue"], plugins: [dts({ respectExternal: true })] };
