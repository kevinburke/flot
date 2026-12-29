// jQuery adapter types. Importing this module augments the jQuery
// static namespace with `$.plot()` and related properties.

import type { Plot, PlotData, PlotOptions, Plugin } from "./index.js";

declare global {
	interface JQueryStatic {
		plot: {
			(placeholder: string | HTMLElement | JQuery, data: PlotData, options?: PlotOptions): Plot;
			version: string;
			plugins: Plugin[];
			saturated: unknown;
			browser: unknown;
			uiConstants: unknown;
			drawSeries: unknown;
			linearTickGenerator: unknown;
			defaultTickFormatter: unknown;
			expRepTickFormatter: unknown;
			logTicksGenerator: unknown;
			logTickFormatter: unknown;
			formatDate: unknown;
			makeUtcWrapper: unknown;
			dateGenerator: unknown;
			dateTickGenerator: unknown;
			composeImages: unknown;
			image?: unknown;
		};
		color: {
			make(r: number, g: number, b: number, a?: number): unknown;
			parse(str: string): unknown;
			extract(elem: HTMLElement | JQuery, cssProp: string): unknown;
		};
	}

	interface JQuery {
		plot(data: PlotData, options?: PlotOptions): JQuery;
	}
}
