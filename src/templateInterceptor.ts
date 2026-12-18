import { isVNode, type VNode } from "vue";
import { applyTemplatePolicy, type HtmlTemplatePolicy } from "dhtmlx-gantt";
import { PortalRegistry } from "./PortalRegistry";
import type { TemplateWrapper } from "./types/types";

function throttle(fn: () => void, delay: number) {
  let lastCall = 0;
  return () => {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      fn();
    }
  };
}

export default function createTemplateInterceptor(portalRegistry: PortalRegistry) {
  let vueComponentId = 0;
  const componentIdSeed = Math.random();

  return function templateInterceptor(
    ganttInstance: any,
    templateWrapper: TemplateWrapper | null | undefined,
    imperativeRef: any,
    policyRef?: { value: HtmlTemplatePolicy }
  ) {
    const pendingRegistrations: { id: string; node: VNode }[] = [];
    let rafScheduled = false;

    const cleanupPortals = throttle(() => {
      portalRegistry.getAllPortals().forEach(([id]) => {
        const container = typeof document !== "undefined" ? document.getElementById(id) : null;
        if (!container || !container.isConnected) {
          portalRegistry.unregisterPortal(id);
        }
      });
    }, 100);

    const schedulePortalRegistration = () => {
      if (rafScheduled) {
        return;
      }

      rafScheduled = true;
      requestAnimationFrame(() => {
        pendingRegistrations.forEach(({ id, node }) => {
          portalRegistry.registerPortal(id, node);
        });
        pendingRegistrations.length = 0;
        rafScheduled = false;
        cleanupPortals();
      });
    };

    const createId = () => `${componentIdSeed}-${vueComponentId++}`;

    const interceptTemplate = (originalTemplateFunction: (...args: any[]) => any) => {
      if ((originalTemplateFunction as any).__isIntercepted) {
        return originalTemplateFunction;
      }

      const intercepted = function interceptedTemplate(...args: any[]) {
        if (imperativeRef && !imperativeRef.value) {
          return "";
        }

        let result = originalTemplateFunction.apply(this, args);
        if (!isVNode(result)) {
          // String results are subject to the HTML template policy (sanitize by
          // default); other non-VNode values pass through unchanged.
          if (typeof result === "string") {
            return applyTemplatePolicy(result, policyRef ? policyRef.value : undefined, originalTemplateFunction);
          }
          return result;
        }

        const id = `vue-component-${createId()}`;
        const wrapped = templateWrapper ? templateWrapper(result) : result;
        pendingRegistrations.push({ id, node: wrapped });
        schedulePortalRegistration();

        return `<div id="${id}" data-is-static="true"></div>`;
      };

      (intercepted as any).__isIntercepted = true;
      Object.keys(originalTemplateFunction).forEach((key) => {
        (intercepted)[key] = (originalTemplateFunction)[key];
      });
      
      return intercepted;
    };

    const beforeRenderHandler = ganttInstance.attachEvent("onBeforeGanttRender", () => {
      const originalTemplates = { ...ganttInstance.templates };
      Object.keys(originalTemplates).forEach(templateName => {
        const templateFn = originalTemplates[templateName];
        if (typeof templateFn === "function") {
          ganttInstance.templates[templateName] = interceptTemplate(templateFn);
        }
      });

      if (Array.isArray(ganttInstance.config?.scales)) {
        ganttInstance.config.scales.forEach((scale: any) => {
          if (typeof scale.format === "function") {
            scale.format = interceptTemplate(scale.format);
          }
        });
      }

      if (Array.isArray(ganttInstance.config?.columns)) {
        ganttInstance.config.columns.forEach((column: any) => {
          if (typeof column.template === "function") {
            column.template = interceptTemplate(column.template);
          }
        });
      }

      if (ganttInstance.$layout) {
        ganttInstance.$layout._eachChild((cell: any) => {
          if (cell.$config?.templates) {
            Object.keys(cell.$config.templates).forEach(templateName => {
              const templateFn = cell.$config.templates[templateName];
              if (typeof templateFn === "function") {
                cell.$config.templates[templateName] = interceptTemplate(templateFn);
              }
            });
          }

          if (cell.$config?.config?.scales) {
            cell.$config.config.scales.forEach((scale: any) => {
              if (typeof scale.format === "function") {
                scale.format = interceptTemplate(scale.format);
              }
            });
          }

          if (cell.$config?.config?.columns) {
            cell.$config.config.columns.forEach((column: any) => {
              if (typeof column.template === "function") {
                column.template = interceptTemplate(column.template);
              }
            });
          }
        });
      }
    });

    ganttInstance.config.external_render = {
      isElement: (element: unknown) => isVNode(element),
      renderElement: (element: VNode, container: HTMLElement) => {
        container.dataset.isStatic = "true";
        if (!container.id) {
          container.id = createId();
        }
        const wrapped = templateWrapper ? templateWrapper(element) : element;
        portalRegistry.registerPortal(container.id, wrapped);
      }
    };

    const destroyHandler = ganttInstance.attachEvent("onDestroy", () => {
      ganttInstance.detachEvent(beforeRenderHandler);
      ganttInstance.detachEvent(destroyHandler);
    });

    return {
      unmountVueComponents() {
        portalRegistry.getAllPortals().forEach(([id]) => {
          portalRegistry.unregisterPortal(id);
        });
      }
    };
  };
}

