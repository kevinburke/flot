# Migrating from upstream Flot

Choose one entry point for your application. Give the placeholder a width
and height before plotting, then check the time and bar options below.

## Keep jQuery

Install `@kevinburke/flot` alongside jQuery. Replace imports of the upstream
bundle with the adapter.

```js
import $ from "jquery";
import "@kevinburke/flot/jquery";

const chart = $.plot("#placeholder", data, { grid: { hoverable: true } });
$("#placeholder").on("plothover", (event, position, item) => {
    console.log(position.x, position.y, item?.datapoint);
});
```

For script tags, load jQuery first and then `dist/jquery.flot.min.js`.
The adapter includes the core. Both `$.plot(...)` and `$(el).plot(...)` store
the current plot in `$(el).data("plot")` starting in 5.3.0. The plot is
available during the first draw and remains available after `chart.shutdown()`.
Replotting replaces the entry. Calling `chart.destroy()` clears it only if
the chart is still current.

## Remove jQuery

Import the core alone or load `dist/flot.min.js` and call `Flot.plot`.
Use a DOM element or CSS selector. Keep the returned plot for later updates.

```js
import { plot } from "@kevinburke/flot";

const element = document.getElementById("placeholder");
const chart = plot(element, data, { grid: { hoverable: true } });
element.addEventListener("plothover", (event) => {
    const [position, item] = event.detail;
    console.log(position.x, position.y, item?.datapoint);
});
```

The adapter switches event delivery to jQuery for the shared module
instance. Remove the adapter import when switching to native listeners.
In either mode, `chart.getPlaceholder()` and `chart.getEventHolder()`
return DOM elements. Wrap them in `$()` if you need jQuery methods.

## Check your options and scripts

- For time axes, the default unit is seconds. If your data uses JavaScript
  timestamps, set `xaxis: { mode: "time", timeBase: "milliseconds" }`.
- When upgrading from Flot 0.x or 1.x, change absolute bar widths from
  `barWidth: width` to `barWidth: [width, true]`. A plain number now
  multiplies the minimum point spacing. For a one-day bar on an axis with
  `timeBase: "milliseconds"`, use `barWidth: [86400000, true]`.
- Time axes, navigation, hover, selection and stacking are bundled. Remove
  separate copies of those plugins and the old drag, mousewheel and
  Globalize scripts.
- For standalone browser plugins such as pie, crosshair, image, resize and
  threshold, load the corresponding file from `dist/plugins/` after the
  jQuery adapter. The resize plugin uses `ResizeObserver`.
- Call `chart.destroy()` before removing a chart. To refresh it in place,
  call `chart.setData(data)`, `chart.setupGrid()` and `chart.draw()`.

See the [API reference](API.md) and [interaction guide](interactions.md).

## TypeScript in 5.2

When reading `bars.barWidth`, check `Array.isArray(width)` before using
the value in arithmetic. The tuple stores the width in its first element
and the absolute flag in its second. Annotate separately constructed
options with `PlotOptions` to preserve the tuple type.

The pie plugin accepts scalar values and coordinate pairs. Load the plugin
as described above. The `PieOptions` and `PieSlice` declarations describe
the configuration and the calculated slice passed to label formatters.

```ts
import type { PieOptions } from "@kevinburke/flot";

const pie: PieOptions = {
    show: true,
    label: {
        show: true,
        formatter: (_label, slice) => slice.percent.toFixed(1) + "%"
    }
};
```
