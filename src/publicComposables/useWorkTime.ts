import { computed, type Ref } from "vue";
import type { Task } from "../GanttCore";
import type { VueGanttRef } from "../types/types";

export function useWorkTime(ganttRef: Ref<VueGanttRef | null>) {
  return computed(() => ({
    isWorkTime: ({ date, task, unit }: { date: Date; task?: Task | null; unit?: string }) => {
      const gantt = ganttRef.value?.instance;
      if (!gantt) {
        return false;
      }
      return gantt.isWorkTime({ date, task, unit } as any);
    },
    calculateEndDate: ({
      start,
      duration,
      unit,
      task
    }: {
      start: Date;
      duration: number;
      unit?: string;
      task?: Task;
    }) => {
      const gantt = ganttRef.value?.instance;
      if (!gantt) {
        return start;
      }
      return gantt.calculateEndDate({ start_date: start, unit, duration, task } as any);
    },
    calculateDuration: ({ start, end, task }: { start: Date; end: Date; task?: Task }) => {
      const gantt = ganttRef.value?.instance;
      if (!gantt) {
        return 0;
      }
      return gantt.calculateDuration({ start_date: start, end_date: end, task } as any);
    },
    getClosestWorkTime: ({
      date,
      task,
      unit,
      dir
    }: {
      date: Date;
      task?: Task | null;
      unit: string;
      dir?: string;
    }) => {
      const gantt = ganttRef.value?.instance;
      if (!gantt) {
        return date;
      }
      return gantt.getClosestWorkTime({ date, task, unit, dir } as any);
    }
  }));
}

