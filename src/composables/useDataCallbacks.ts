import { watch, type Ref } from "vue";
import type { GanttStatic, RouterFunction } from "../GanttCore";
import type { BatchChanges, DataCallbackChange, DataSet, VueGanttDataConfig } from "../types/types";

const ENTITY_BUCKETS: Record<string, keyof BatchChanges | null> = {
  task: "tasks",
  tasks: "tasks",
  link: "links",
  links: "links",
  resource: "resources",
  resources: "resources",
  assignment: "resourceAssignments",
  assignments: "resourceAssignments",
  resourceAssignment: "resourceAssignments",
  resourceAssignments: "resourceAssignments"
};

export function getEntityBucket(entity: string): keyof BatchChanges | null {
  return ENTITY_BUCKETS[entity] ?? null;
}

export function createBatchQueueFlusher(callback: (changes: BatchChanges) => void) {
  let queue: Record<string, Record<string | number, DataCallbackChange>> = {};
  let timeoutId: ReturnType<typeof setTimeout> | null = null;

  const flush = () => {
    const finalChanges: BatchChanges = {};
    Object.keys(queue).forEach(bucket => {
      (finalChanges as any)[bucket] = Object.values(queue[bucket]);
    });

    queue = {};
    timeoutId = null;
    callback(finalChanges);
  };

  const enqueue = (entity: string, action: string, data: any, id: string | number) => {
    const bucket = getEntityBucket(entity);
    if (!bucket) {
      return;
    }

    if (!queue[bucket]) {
      queue[bucket] = {};
    }

    const normalizedData = { ...data };
    if (normalizedData["!nativeeditor_status"]) {
      delete normalizedData["!nativeeditor_status"];
    }

    const current = queue[bucket][id];
    if (current) {
      if (current.action === "create") {
        if (action === "update") {
          current.data = normalizedData;
        } else if (action === "delete") {
          delete queue[bucket][id];
        }
      } else if (current.action === "update") {
        current.data = normalizedData;
      } else {
        queue[bucket][id] = { entity, action, data: normalizedData, id };
      }
    } else {
      queue[bucket][id] = { entity, action, data: normalizedData, id };
    }

    if (timeoutId) {
      clearTimeout(timeoutId);
    }
    timeoutId = setTimeout(flush, 20);
  };

  const cancel = () => {
    if (timeoutId) {
      clearTimeout(timeoutId);
      timeoutId = null;
    }
    queue = {};
  };

  return { enqueue, cancel };
}

function isPromiseLike<T>(value: T | Promise<T>): value is Promise<T> {
  return !!value && typeof (value as Promise<T>).then === "function";
}

export function useDataCallbacks(instanceRef: Ref<GanttStatic | null>, dataRef: Ref<VueGanttDataConfig | null | undefined>) {
  let dataProcessor: any = null;
  let batchQueueCancel: (() => void) | null = null;
  let loadedRef = false;

  const destroyDataProcessor = () => {
    if (batchQueueCancel) {
      batchQueueCancel();
      batchQueueCancel = null;
    }
    if (dataProcessor && typeof dataProcessor.destructor === "function") {
      dataProcessor.destructor();
    }
    dataProcessor = null;
  };

  const parseLoadedData = (dataset: DataSet | null | undefined) => {
    const gantt = instanceRef.value as any;
    if (!gantt || !dataset) {
      return;
    }
    gantt.parse(dataset);
  };

  const applyLoad = async (config: VueGanttDataConfig | null | undefined) => {
    const gantt = instanceRef.value as any;
    if (!gantt || !config?.load || loadedRef) {
      return;
    }

    loadedRef = true;
    if (typeof config.load === "function") {
      const result = config.load(gantt);
      if (isPromiseLike(result)) {
        parseLoadedData(await result);
      } else {
        parseLoadedData(result);
      }
      return;
    }

    gantt.load(config.load);
  };

  const bindDataProcessor = (config: VueGanttDataConfig | null | undefined) => {
    const gantt = instanceRef.value as any;
    if (!gantt) {
      return;
    }

    destroyDataProcessor();
    if (!config) {
      return;
    }

    if (typeof config.batchSave === "function") {
      const queue = createBatchQueueFlusher(changes => config.batchSave?.(changes));
      batchQueueCancel = queue.cancel;
      dataProcessor = gantt.createDataProcessor(((entity: string, action: string, data: any, id: string | number) => {
        queue.enqueue(entity, action, data, id);
      }) as RouterFunction);
      return;
    }

    if (config.save) {
      dataProcessor = gantt.createDataProcessor(config.save);
    }
  };

  const initDataCallbacks = async () => {
    await applyLoad(dataRef.value);
    bindDataProcessor(dataRef.value);
  };

  watch(
    dataRef,
    nextData => {
      if (!instanceRef.value) {
        return;
      }
      bindDataProcessor(nextData);
    },
    { deep: true }
  );

  return {
    initDataCallbacks,
    destroyDataProcessor
  };
}

