import { computed, type Ref } from "vue";
import type { VueGanttRef } from "../types/types";

export function useGanttDatastore<T>(ganttRef: Ref<VueGanttRef | null>, storeName: string) {
  return computed(() => ({
    getItem(id: string | number): T | null {
      const gantt = ganttRef.value?.instance as any;
      const store = gantt ? gantt.getDatastore(storeName) : null;
      return (store?.getItem(id) || null) as T | null;
    },
    getItems(): T[] {
      const gantt = ganttRef.value?.instance as any;
      const store = gantt ? gantt.getDatastore(storeName) : null;
      return (store?.getItems() || []) as T[];
    },
    hasChild(id: string | number): boolean {
      const gantt = ganttRef.value?.instance as any;
      const store = gantt ? gantt.getDatastore(storeName) : null;
      return !!store?.hasChild(id);
    },
    getChildren(id: string | number): (string | number)[] {
      const gantt = ganttRef.value?.instance as any;
      const store = gantt ? gantt.getDatastore(storeName) : null;
      return (store?.getChildren(id) || []) as (string | number)[];
    }
  }));
}

