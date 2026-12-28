import $ from "jquery";
import { type PieOptions, type PlotOptions, type Plugin, plot, version } from "@kevinburke/flot";
import "@kevinburke/flot/jquery";

const options: PlotOptions = { series: { points: { errorbars: "xy" } } };
const corePlot = plot(document.createElement("div"), [[[1, 2]]], options);
const jqueryPlot = $.plot(document.createElement("div"), [[[1, 2]]], options);
const release: string = version;
corePlot.setData([]);
jqueryPlot.setData([]);
release.toUpperCase();
// @ts-expect-error version must not resolve to any
const invalid: number = version;

const pie: PieOptions = {
	show: true,
	label: { formatter: (label, slice) => label + slice.percent.toFixed(1) },
};
$.plot("#chart", [{ label: "One", data: 1 }], { series: { pie } });
const plugin: Plugin = {
	init(chart) {
		chart.hooks.draw.push((instance, ctx) => ctx.fillRect(0, 0, instance.width(), 2));
	},
	options: { series: { bars: { barWidth: [10, true] } } },
};
$.plot.plugins.push(plugin);
// @ts-expect-error pie thresholds are numeric
pie.combine = { threshold: "low" };
