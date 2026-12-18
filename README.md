# DHTMLX Gantt for Vue (Community Edition)

[@dhtmlx/vue-gantt-community on npm](https://www.npmjs.com/package/@dhtmlx/vue-gantt-community) · [Source code](https://github.com/DHTMLX/vue-gantt-community) · [Vue guide](https://docs.dhtmlx.com/gantt/integrations/vue/) · [Community forum](https://forum.dhtmlx.com/c/gantt)

Use the Vue component to show a project schedule with a task grid and a timeline. Users can drag tasks, resize bars, edit progress and draw dependencies between tasks.

## Quick start

In a Vue 3 app with Vue 3.2.25 or later, install the wrapper.

```sh
npm install @dhtmlx/vue-gantt-community
```

In a Vite Vue project, replace `src/App.vue` with this single-file component.

```vue
<script setup>
import { VueGantt } from "@dhtmlx/vue-gantt-community";
import "@dhtmlx/vue-gantt-community/dist/vue-gantt.css";

const tasks = [
  { id: 1, text: "Draft", start_date: new Date(2026, 0, 5), duration: 3 },
  { id: 2, text: "Review", start_date: new Date(2026, 0, 8), duration: 2 }
];
const links = [{ id: 1, source: 1, target: 2, type: "0" }];
</script>

<template>
  <div style="height: 480px; width: 100%">
    <VueGantt :tasks="tasks" :links="links" />
  </div>
</template>
```

Remove the starter styles in `src/style.css` so the app fills the page. Run `npm run dev`. The colon in `:tasks` passes the array to the component.

The wrapper installs the matching version of the [DHTMLX Gantt core](https://github.com/DHTMLX/gantt) as a dependency. The wrapper stylesheet imports the core styles. Load it once. If the chart is blank, check that its container has a height.

You should see two tasks connected by a finish-to-start link in January 2026. Drag the first bar to change its start date. This example keeps edits in memory, so reloading the page restores the original dates.

## Community vs PRO

Community supports manual scheduling, including milestones, summary tasks and task links. A link shows a dependency. Moving the first task does not automatically reschedule its successor.

Automatic scheduling, critical path, resource management, baselines, timeline markers and undo/redo require PRO. The [Gantt API reference](https://docs.dhtmlx.com/gantt/api/api-overview/) covers both editions. Check the [edition comparison](https://docs.dhtmlx.com/gantt/guides/editions-comparison/) before using a feature from a sample.

## Build from source

Use Node.js 22.12 or later in the 22.x series and npm. Run these commands to build the wrapper and launch the demo.

```sh
git clone https://github.com/DHTMLX/vue-gantt-community.git
cd vue-gantt-community
npm install
npm run build
npm start
```

Open the local URL printed by Vite. To check the production demo build, run `npm run build:demo`. See [Contributing](https://github.com/DHTMLX/vue-gantt-community/blob/master/CONTRIBUTING.md) for the test commands and [open an issue](https://github.com/DHTMLX/vue-gantt-community/issues) to report a bug.

## License

The [MIT License](https://github.com/DHTMLX/vue-gantt-community/blob/master/LICENSE.md) permits commercial use and modification. Include the copyright and permission notices when distributing copies or substantial portions of the software.
