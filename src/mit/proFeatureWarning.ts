export const EDITIONS_COMPARISON_URL = "https://docs.dhtmlx.com/gantt/guides/editions-comparison";
const warned = new Set<string>();

export function warnProFeature(feature: string) {
  if (warned.has(feature)) return;
  warned.add(feature);
  console.warn(`[DHTMLX Gantt] "${feature}" is not available in the MIT edition. It needs DHTMLX Gantt PRO: ${EDITIONS_COMPARISON_URL}`);
}
