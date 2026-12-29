// Type test. Verifies the .d.ts files compile and the public API has
// sensible types. Run `make types` to check.

import {
	color,
	type DataSeries,
	type Plot,
	type PlotOptions,
	type PointsOptions,
	plot,
	saturated,
	version,
} from "./index.js";

// Basic plot call
const el = document.getElementById("placeholder") as HTMLElement;
const data: DataSeries[] = [
	[
		[0, 0],
		[1, 1],
		[2, 4],
	],
	{
		data: [
			[0, 3],
			[4, 8],
		],
		label: "series 2",
		color: "#ff0000",
	},
];
const options: PlotOptions = {
	xaxis: { mode: "time", min: 0 },
	yaxis: { max: 10 },
	series: {
		lines: { show: true, fill: 0.5 },
		points: { show: true, radius: 3 },
	},
	grid: { hoverable: true, clickable: true },
	legend: { position: "ne", noColumns: 2, labelFormatter: () => null },
};

const p: Plot = plot(el, data, options);

// Plot methods
p.getData();
p.setData(data);
const _offset = p.getPlotOffset();
const _width: number = p.width();
const _height: number = p.height();
const _axes = p.getAxes();
const _xAxes = p.getXAxes();

// Optional arguments use undefined when later positions are needed.
const surface = p.getSurface();
surface.getTextInfo("ticks", "1");
surface.getTextInfo("ticks", "1", "tickLabel");
surface.addText("ticks", 0, 0, "1", {}, undefined, undefined, "center");
// @ts-expect-error omit width or use undefined
surface.getTextInfo("ticks", "1", {}, undefined, null);
// @ts-expect-error omit angle or use undefined
surface.addText("ticks", 0, 0, "1", {}, null);

// Plugin methods (optional)
p.highlight?.(0, 0);
p.pan?.({ left: 10, top: 0 });
p.smartPan?.({ x: 2, y: 0 }, p.navigationState?.(), undefined, false);
// @ts-expect-error omit axes or use undefined
p.smartPan?.({ x: 2, y: 0 }, p.navigationState?.(), null);
p.setSelection?.({ xaxis: { from: 0, to: 5 } });

// Color helpers
const c = color.make(255, 0, 0);
c.scale("rgb", 0.5).toString();
const parsed = color.parse("#ff0000");
parsed.r; // number

// Math helpers
saturated.floorInBase(17, 5);
saturated.multiplyAdd(1e300, 10, 5);

// Version string
const _v: string = version;

// String placeholder also works
plot("#placeholder", data);

// Error-bar options work both globally and on individual series. Custom caps
// infer the canvas context and numeric coordinates without annotations.
const errorPoints: PointsOptions = {
	errorbars: "xy",
	shadowSize: 0,
	xerr: {
		show: true,
		asymmetric: true,
		upperCap: "-",
		lowerCap(ctx, x, y, radius) {
			ctx.moveTo(x - radius, y);
			ctx.lineTo(x + radius, y);
			ctx.stroke();
			// @ts-expect-error cap coordinates are numbers
			x.toUpperCase();
		},
	},
	yerr: {
		show: true,
		color: "red",
		radius: 5,
		lineWidth: 2,
		upperCap(ctx, x, y, radius) {
			ctx.arc(x, y, radius, 0, Math.PI);
			// @ts-expect-error caps receive a 2D canvas context
			ctx.getContext("2d");
		},
		lowerCap: null,
	},
};
plot(el, [{ data: [[1, 2, 0.1, 0.2, 0.3]], points: errorPoints }], {
	series: { points: errorPoints },
});

// Nullable defaults and partial overrides remain accepted.
plot(el, data, {
	series: {
		points: {
			errorbars: null,
			xerr: {
				show: null,
				asymmetric: null,
				upperCap: null,
				lowerCap: null,
				color: null,
				radius: null,
			},
			yerr: { show: false },
		},
	},
});

// Known error-bar options must not fall through PointsOptions' permissive
// extension keys. Each directive fails if an invalid value becomes accepted.
errorPoints.errorbars = "x";
errorPoints.errorbars = "y";
// @ts-expect-error only x, y, and xy select error-bar directions
errorPoints.errorbars = "yx";
// @ts-expect-error caps accept '-' or a drawing callback, not symbol names
errorPoints.xerr = { upperCap: "circle" };
// @ts-expect-error both upper and lower cap options have the same contract
errorPoints.yerr = { lowerCap: 5 };
// @ts-expect-error a drawing callback receives numeric coordinates
errorPoints.yerr = { upperCap: (_ctx: CanvasRenderingContext2D, _x: string) => {} };
// @ts-expect-error error-bar radii are numeric
errorPoints.xerr = { radius: "5" };
// @ts-expect-error showing error bars requires a boolean
errorPoints.yerr = { show: "true" };

// The standalone pie plugin accepts both scalars and [x, value] pairs.
plot(
	el,
	[
		{ data: 2, label: "A" },
		{ data: [[1, 3]], label: "B" },
	],
	{
		series: {
			pie: {
				show: true,
				radius: "auto",
				label: { formatter: (label, slice) => label + slice.percent.toFixed(1) },
			},
		},
		hooks: { draw: [(chart, ctx) => ctx.clearRect(0, 0, chart.width(), 1)] },
	},
);
plot(el, data, { series: { bars: { barWidth: [86400000, true] } } });
// @ts-expect-error absolute width requires a boolean flag
plot(el, data, { series: { bars: { barWidth: [1, "true"] } } });
// @ts-expect-error pie radii are numeric or auto
plot(el, data, { series: { pie: { radius: "large" } } });
// @ts-expect-error the event holder is a DOM element
p.hooks.bindEvents.push((_plot, holder) => holder.data("plot"));

p.hooks.processRawData.push((_plot, series, _raw, points) => {
	series.xaxis.p2c(0);
	const _stride: number | undefined = points.pointsize;
	// @ts-expect-error the point format can be absent before processing
	points.format.push({ x: true });
});
p.hooks.processDatapoints.push((_plot, series, points) => {
	const _stride: number = points.pointsize;
	series.datapoints.format.push({ x: true, computeRange: true });
});
p.hooks.drawSeries.push((_plot, ctx, series, index, resolve) => {
	ctx.fillStyle = resolve(series.color, 0, index, "#000");
});
