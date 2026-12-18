import type { GanttStatic } from "../GanttCore";
import type { Ref } from "vue";
import type { VueGanttRef } from "../types/types";

export interface ExportToExcelConfig {
  [key: string]: any;
}

type GanttWithActions = GanttStatic & {
  exportToPDF?: () => void;
  exportToPNG?: () => void;
  exportToExcel?: (config?: ExportToExcelConfig) => void;
  exportToMSProject?: () => void;
};

export function sharedGanttActions(ganttRef: Ref<VueGanttRef | null | undefined>) {
  const getGantt = (): GanttWithActions | null => {
    return (ganttRef.value?.instance as GanttWithActions | null) || null;
  };

  return {
    render() {
      getGantt()?.render?.();
    },
    exportToPDF() {
      getGantt()?.exportToPDF?.();
    },
    exportToPNG() {
      getGantt()?.exportToPNG?.();
    },
    exportToExcel(config?: ExportToExcelConfig) {
      getGantt()?.exportToExcel?.(config);
    },
    exportToMSProject() {
      getGantt()?.exportToMSProject?.();
    }
  };
}
