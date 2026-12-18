import { createApp, h, onUnmounted, ref } from "vue";
import { VueGantt } from "../src/index.mit";
import "dhtmlx-gantt/codebase/dhtmlxgantt.css";
import { chartConfig, tasks, links, templates } from "./schedule";

createApp({
  setup() {
    const phone = window.matchMedia("(max-width: 640px)");
    const compact = ref(phone.matches);
    const resize = () => { compact.value = phone.matches; };
    phone.addEventListener("change", resize);
    onUnmounted(() => phone.removeEventListener("change", resize));
    return () => h(VueGantt, { tasks, links, templates, config: chartConfig(compact.value) });
  }
}).mount("#root");
