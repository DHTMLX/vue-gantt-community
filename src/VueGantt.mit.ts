import { defineComponent, ref, type PropType } from "vue";
import { useProAttributes } from "./mit/proAttributes";
import type { VueGanttProps } from "./mit/types";
import { emits, sharedProps } from "./props";
import { setupVueGantt } from "./setupVueGantt";

const VueGantt = defineComponent({
  name: "VueGantt",
  inheritAttrs: false,
  emits,
  props: {
    ...sharedProps,
    // A class with static plugin flags is a function at runtime.
    plugins: {
      ...sharedProps.plugins,
      type: [Object, Function] as PropType<VueGanttProps["plugins"]>
    },
    data: {
      type: Object as PropType<VueGanttProps["data"]>,
      default: null
    }
  },
  setup(props: VueGanttProps, context) {
    const filterAttrs = useProAttributes(context.attrs);
    return setupVueGantt(props, context, {
      resources: ref(null),
      resourceAssignments: ref(null),
      baselines: ref(null),
      markers: ref(null),
      resourceFilter: ref(null),
      groupTasks: ref(false)
    }, filterAttrs);
  }
});

export { VueGantt };
export default VueGantt;
