import { createApp, h, nextTick, shallowRef } from "vue";
import * as core from "dhtmlx-gantt";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";

const names = ["resources", "resourceAssignments", "baselines", "markers", "resourceFilter", "groupTasks"];
const kebab = (name: string) => name.replace(/[A-Z]/g, letter => "-" + letter.toLowerCase());
const message = (name: string) =>
  `[DHTMLX Gantt] "${name}" is not available in the MIT edition. It needs DHTMLX Gantt PRO: https://docs.dhtmlx.com/gantt/guides/editions-comparison`;

beforeAll(() => {
  expect(core.Gantt).toBeDefined();
  expect(core).not.toHaveProperty("getDefaultTaskFormSections");
});

beforeEach(async () => {
  await import("../../index.mit");
  // jsdom has no layout. A zero-height container triggers the core's sizing warning.
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(400);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

async function mount(initial: Record<string, unknown>) {
  const { VueGantt } = await import("../../index.mit");
  const attrs = shallowRef(initial);
  const tasks = [1, 2].map(id => ({ id, text: "Task " + id, start_date: new Date(2026, 0, id), duration: 1 }));
  const onReady = vi.fn();
  const host = document.body.appendChild(document.createElement("div"));
  const app = createApp({ render: () => h(VueGantt, { tasks, onReady, ...attrs.value }) });
  app.mount(host);
  await nextTick();
  await nextTick();
  expect(onReady).toHaveBeenCalledOnce();
  const gantt = onReady.mock.calls[0][0];
  expect(gantt.getTaskCount()).toBe(2);
  const div = host.querySelector<HTMLDivElement>(".dhx-vue-gantt")!;

  function check() {
    for (const name of names) {
      expect(div.hasAttribute(name)).toBe(false);
      expect(div.hasAttribute(kebab(name))).toBe(false);
    }
    expect(gantt.getTaskCount()).toBe(2);
    expect(gantt.plugins().marker).toBeFalsy();
    expect(gantt.plugins().grouping).toBeFalsy();
  }

  check();
  return {
    div,
    async update(value: Record<string, unknown>) {
      attrs.value = value;
      await nextTick();
      check();
    },
    close() {
      app.unmount();
      host.remove();
    }
  };
}

function ordinary(id: string) {
  return { id, class: id, style: { color: id }, "data-test": id, "aria-label": id };
}

function checkOrdinary(div: HTMLDivElement, id: string) {
  expect(div.id).toBe(id);
  expect(div.classList.contains(id)).toBe(true);
  expect(div.style.color).toBe(id);
  expect(div.dataset.test).toBe(id);
  expect(div.getAttribute("aria-label")).toBe(id);
}

function attributes(spelling: string, value: unknown) {
  return Object.fromEntries(names.map(name => [spelling === "camel" ? name : kebab(name), value]));
}

it.each(["camel", "kebab"])("filters %s attributes across updates and mounts", async spelling => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const props = (value: unknown) => attributes(spelling, value);
  const chart = await mount({ ...ordinary("red"), ...props([]) });
  expect(warn.mock.calls.flat().sort()).toEqual(names.map(message).sort());
  checkOrdinary(chart.div, "red");
  await chart.update({ ...ordinary("blue"), ...props([{ id: 1 }]) });
  checkOrdinary(chart.div, "blue");
  await chart.update({});
  chart.close();

  const second = await mount({ ...props([]), resourceAssignments: [], "resource-assignments": [] });
  second.close();
  expect(warn).toHaveBeenCalledTimes(names.length);
});

it.each(["camel", "kebab"])("warns when only %s attributes change after mount", async spelling => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const chart = await mount({});
  const props = (value: unknown) => attributes(spelling, value);
  for (const value of [false, null, undefined]) await chart.update(props(value));
  expect(warn).not.toHaveBeenCalled();
  await chart.update(props(""));
  expect(warn.mock.calls.flat().sort()).toEqual(names.map(message).sort());
  await chart.update({ ...props(true), resourceAssignments: [], "resource-assignments": [] });
  await chart.update({});
  chart.close();
  expect(warn).toHaveBeenCalledTimes(names.length);
});

it.each(["inherited", "static"])("warns for %s plugin settings through the component", async kind => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  class Settings {
    static undo = true;
  }
  const plugins = kind === "static" ? Settings : Object.create({ undo: true });
  const chart = await mount({ plugins, calendars: [{ id: "work" }] });
  expect(warn.mock.calls.flat().sort()).toEqual([message("calendars"), message("undo")]);
  await chart.update({ plugins: { undo: true }, calendars: [] });
  chart.close();
  expect(warn).toHaveBeenCalledTimes(2);
});
