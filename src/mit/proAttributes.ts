import { onMounted, onUpdated } from "vue";
import { warnProFeature } from "./proFeatureWarning";

const proNames = new Map([
  ["resources", "resources"],
  ["resourceAssignments", "resourceAssignments"],
  ["resource-assignments", "resourceAssignments"],
  ["baselines", "baselines"],
  ["markers", "markers"],
  ["resourceFilter", "resourceFilter"],
  ["resource-filter", "resourceFilter"],
  ["groupTasks", "groupTasks"],
  ["group-tasks", "groupTasks"]
]);

type Attributes = Record<string, unknown>;

function filterAttrs(attrs: Attributes) {
  return Object.fromEntries(Object.entries(attrs).filter(([name]) => !proNames.has(name)));
}

export function useProAttributes(attrs: Attributes) {
  const check = () => {
    for (const [name, feature] of proNames) {
      const value = attrs[name];
      if (value !== undefined && value !== null && value !== false) warnProFeature(feature);
    }
  };

  onMounted(check);
  onUpdated(check);
  return filterAttrs;
}
