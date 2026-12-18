import { Teleport, defineComponent, h, onBeforeUnmount, onMounted, ref, type PropType, type VNode } from "vue";
import { PortalRegistry } from "./PortalRegistry";

export const TemplatePortalManager = defineComponent({
  name: "TemplatePortalManager",
  props: {
    registry: {
      type: Object as PropType<PortalRegistry>,
      required: true
    }
  },
  setup(props) {
    const portals = ref<[string, VNode][]>([]);
    const listener = (entries: [string, VNode][]) => {
      portals.value = entries;
    };

    onMounted(() => {
      props.registry.addListener(listener);
    });

    onBeforeUnmount(() => {
      props.registry.removeListener(listener);
    });

    return () =>
      h(
        "div",
        { style: "display:none" },
        portals.value.map(([id, node]) => {
          const container = typeof document !== "undefined" ? document.getElementById(id) : null;
          if (!container) {
            return null;
          }
          if (container.dataset.isStatic === "true") {
            container.innerHTML = "";
            delete container.dataset.isStatic;
          }
          return h(Teleport, { key: id, to: container }, node);
        })
      );
  }
});

