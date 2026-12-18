import { createApp, nextTick, reactive } from "vue";
import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.restoreAllMocks();
  vi.resetModules();
});

it("warns once for enabled Pro plugins and non-empty calendars", async () => {
  const { proPlugins, useEditionNotices } = await import("../editionNotices");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const props = reactive({
    plugins: {
      click_drag: true, drag_timeline: true, fullscreen: true, keyboard_navigation: true,
      quick_info: true, tooltip: true, export_api: true, toolbar: true, context_menu: true,
      undo: false
    },
    calendars: []
  });
  const app = createApp({
    setup() {
      useEditionNotices(props);
      return () => null;
    }
  });
  try {
    app.mount(document.createElement("div"));
    expect(warn).not.toHaveBeenCalled();
    for (const key of proPlugins) props.plugins[key] = true;
    props.calendars.push({ id: "work" });
    await nextTick();
    props.plugins.undo = false;
    await nextTick();
    props.plugins.undo = true;
    props.calendars.push({ id: "new" });
    await nextTick();
    expect(warn.mock.calls.flat().sort()).toEqual([...proPlugins, "calendars"].map(name =>
      `[DHTMLX Gantt] "${name}" is not available in the MIT edition. It needs DHTMLX Gantt PRO: https://docs.dhtmlx.com/gantt/guides/editions-comparison`
    ).sort());
  } finally {
    app.unmount();
  }
});

it("checks initial values on mount", async () => {
  const { useEditionNotices } = await import("../editionNotices");
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const app = createApp({
    setup() {
      useEditionNotices({ plugins: { undo: true }, calendars: [{ id: "work" }] });
      expect(warn).not.toHaveBeenCalled();
      return () => null;
    }
  });
  app.mount(document.createElement("div"));
  app.unmount();
  expect(warn).toHaveBeenCalledTimes(2);
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('"undo"'));
  expect(warn).toHaveBeenCalledWith(expect.stringContaining('"calendars"'));
});
