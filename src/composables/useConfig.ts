import { isEqual } from "lodash-es";
import { ref, watch, type Ref } from "vue";
import type { GanttConfigOptions, GanttStatic } from "../GanttCore";

export type GanttConfig = Partial<GanttConfigOptions>;

function buildLayoutDescriptor(layout: any | undefined): any {
  if (!layout) return null;
  if (layout.rows) {
    return {
      type: "rows",
      children: layout.rows.map(buildRowDescriptor),
    };
  } else if (layout.cols) {
    return {
      type: "cols",
      children: layout.cols.map(buildRowDescriptor),
    };
  }
  return null;
}

function buildRowDescriptor(row: any): any {
  if ("cols" in row) {
    return { type: "cols", children: row.cols.map(buildRowDescriptor) };
  } else if ("rows" in row) {
    return { type: "rows", children: row.rows.map(buildRowDescriptor) };
  } else if (row.view) {
    return {
      type: row.view,
      id: row.id ?? null,
    };
  } else if (row.resizer) {
    return { type: "resizer" };
  } else {
    return { type: "html" };
  }
}

function syncLayoutProps(storedLayout: any, newLayout: any, oldLayout: any): void {
  if (!storedLayout || !newLayout || !oldLayout) return;

  if (Array.isArray(storedLayout) && Array.isArray(newLayout) && Array.isArray(oldLayout)) {
    for (let i = 0; i < storedLayout.length; i++) {
      syncLayoutProps(storedLayout[i], newLayout[i], oldLayout[i]);
    }
    return;
  }

  if (storedLayout.rows && newLayout.rows && oldLayout.rows) {
    syncLayoutProps(storedLayout.rows, newLayout.rows, oldLayout.rows);
  } else if (storedLayout.cols && newLayout.cols && oldLayout.cols) {
    syncLayoutProps(storedLayout.cols, newLayout.cols, oldLayout.cols);
  }

  for (const prop in newLayout) {
    if (prop === "rows" || prop === "cols") continue;
    const newVal = newLayout[prop];
    const oldVal = oldLayout[prop];
    if (!isEqual(newVal, oldVal)) {
      storedLayout[prop] = newVal;
    }
  }
}

function updateLayoutCells(storedCell: any, newLayoutNode: any, oldLayoutNode: any): void {
  if (Array.isArray(storedCell) &&
    Array.isArray(newLayoutNode) &&
    Array.isArray(oldLayoutNode)
  ) {
    const length = Math.min(
      storedCell.length,
      newLayoutNode.length,
      oldLayoutNode.length
    );

    for (let i = 0; i < length; i++) {
      updateLayoutCells(storedCell[i], newLayoutNode[i], oldLayoutNode[i]);
    }
    return;
  }

  if (storedCell?.$cells && newLayoutNode?.rows && oldLayoutNode?.rows) {
    updateLayoutCells(storedCell.$cells, newLayoutNode.rows, oldLayoutNode.rows);
    return;
  }
  if (storedCell?.$cells && newLayoutNode?.cols && oldLayoutNode?.cols) {
    updateLayoutCells(storedCell.$cells, newLayoutNode.cols, oldLayoutNode.cols);
    return;
  }

  if (storedCell?.$config) {
    for (const prop in newLayoutNode) {
      if (prop === "rows" || prop === "cols") {
        continue;
      }

      const newVal = newLayoutNode[prop];
      const oldVal = oldLayoutNode[prop];

      if (!isEqual(newVal, oldVal)) {
        storedCell.$config[prop] = newVal;
      }
    }
  }
}

function handleZoomChange(gantt: GanttStatic, oldConfig: GanttConfig, newConfig: GanttConfig): boolean {
  const oldZoom = (oldConfig as any)?.zoom?.current;
  const newZoom = (newConfig as any)?.zoom?.current;
  const newLevels = (newConfig as any)?.zoom?.levels;
  const levelsChanged = !!newLevels && !isEqual((oldConfig as any)?.zoom?.levels, newLevels);

  const zoomExtension = (gantt as any).ext?.zoom;
  if (!zoomExtension) {
    return false;
  }

  // re-initializing the extension is the supported way of replacing its levels
  if ((gantt as any).config.zoom?.levels && (levelsChanged || !zoomExtension._initialized)) {
    zoomExtension.init((gantt as any).config.zoom);
  }

  // a re-init resets the active level, so `current` is re-applied together with new levels
  if (!newZoom || (newZoom === oldZoom && !levelsChanged)) {
    return levelsChanged;
  }

  zoomExtension.setLevel(newZoom);
  return true;
}

export function applyConfig(
  gantt: GanttStatic,
  newConfig: GanttConfig,
  oldConfig: GanttConfig,
  partial = true
): boolean {
  const nextConfig = newConfig || {};
  const prevConfig = oldConfig || {};

  let changed = false;

  for (const key in nextConfig) {
    if (partial && key === "layout") {
      continue;
    }

    const nextValue = (nextConfig as any)[key];
    const prevValue = (prevConfig as any)[key];
    if (partial && isEqual(nextValue, prevValue)) {
      continue;
    }

    (gantt.config as any)[key] = nextValue;
    changed = true;
  }

  if (handleZoomChange(gantt, prevConfig, nextConfig)) {
    changed = true;
  }

  return changed;
}

export function useConfig(
  instanceRef: Ref<GanttStatic | null>,
  configRef: Ref<GanttConfig>,
  previousConfigRef: Ref<GanttConfig>,
  render: () => void,
  reinit: () => void = () => { }
) {
  const previousLayoutRef = ref<any>((previousConfigRef.value as any)?.layout ?? null);

  watch(
    configRef,
    nextConfig => {
      const gantt = instanceRef.value as any;
      if (!gantt || gantt.$destroyed) {
        return;
      }

      const prevConfig = previousConfigRef.value || {};
      const resolvedNextConfig = nextConfig || {};

      const oldLayout = previousLayoutRef.value || (prevConfig as any).layout;
      const newLayout = (resolvedNextConfig as any).layout;
      const shapeOld = buildLayoutDescriptor(oldLayout);
      const shapeNew = buildLayoutDescriptor(newLayout);

      let layoutChanged = false;
      if (oldLayout || newLayout) {
        if (!isEqual(shapeOld, shapeNew)) {
          layoutChanged = true;
        }
      }

      if (layoutChanged) {
        applyConfig(gantt, resolvedNextConfig, prevConfig, false);
        previousConfigRef.value = resolvedNextConfig;
        previousLayoutRef.value = newLayout;
        reinit();
        return;
      }

      applyConfig(gantt, resolvedNextConfig, prevConfig, true);

      if (previousLayoutRef.value) {
        const storedLayout = gantt.config.layout;
        syncLayoutProps(storedLayout, newLayout, oldLayout);

        const storedRootCell = gantt.$layout;
        updateLayoutCells(storedRootCell, newLayout, oldLayout);
      }

      previousConfigRef.value = resolvedNextConfig;
      previousLayoutRef.value = newLayout;
      render();
    },
    { deep: true }
  );
}
