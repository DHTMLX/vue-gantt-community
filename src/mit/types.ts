import type { GanttStatic } from "../GanttCore";
import type * as Shared from "../types/types";

export type BatchChanges = Pick<Shared.BatchChanges, "tasks" | "links">;
export type DataSet = Pick<Shared.DataSet, "tasks" | "links">;

export interface VueGanttDataConfig {
  load?: string | ((gantt: GanttStatic) => DataSet | Promise<DataSet>);
  save?: Shared.VueGanttDataConfig["save"];
  batchSave?: (changes: BatchChanges) => void;
}

export interface VueGanttProps extends Shared.VueGanttBaseProps {
  data?: VueGanttDataConfig | null;
}
