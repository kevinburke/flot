# @kevinburke/flot

A JavaScript plotting library for engineering and scientific applications.

This maintained fork of [flot/flot](https://github.com/flot/flot) runs
without jQuery and includes an adapter for existing `$.plot()` applications.
See the [migration guide](docs/migration.md) for changes to events, plugins
and time axes.

## Differences from flot/flot

- **No jQuery required**: the core library works without jQuery. A jQuery
  adapter is included for backwards compatibility with existing `$.plot()`
  code.
- **ES module output**: `import { plot } from '@kevinburke/flot'` works with
  modern bundlers. Tree-shakeable.
- **No vendored dependencies**: `jquery.event.drag`, `jquery.mousewheel`, and
  `globalize` replaced with native Pointer Events, `wheel` event, and `Intl`.
- **Build**: Rollup produces ES module, IIFE, and minified outputs. Source
  files are ES modules.
- **Tests**: Vitest (unit) + Playwright (browser). All original assertions
  preserved.
- **CI**: GitHub Actions. Size budget enforced via size-limit (30 KB brotli).
- **IE dropped**: minimum target is ES2019 (Chrome 73+, Firefox 67+, Safari
  12.1+, Edge 79+).

## Installation

```bash
npm install @kevinburke/flot
```

The package supports both ES module imports and CommonJS `require()` with
matching TypeScript declarations. Both formats require a browser DOM to draw
plots. The files `dist/flot.js` and `dist/jquery.flot.js` (and their minified
variants) are standalone browser scripts for use with `<script>` tags.
Module entries in `dist/` also use files in `dist/shared/`; copy the entire
directory if serving those entries yourself.

## Usage without jQuery

As an ES module:

```js
import { plot } from "@kevinburke/flot";

plot(document.getElementById("placeholder"), data, options);
```

Or via `<script>` tag from a CDN:

```html
<script src="https://unpkg.com/@kevinburke/flot@5.2.0/dist/flot.min.js"></script>
<script>
  Flot.plot(document.getElementById('placeholder'), data, options);
</script>
```

## Usage with jQuery (backwards compatible)

```html
<script src="https://unpkg.com/jquery@3/dist/jquery.min.js"></script>
<script src="https://unpkg.com/@kevinburke/flot@5.2.0/dist/jquery.flot.min.js"></script>
<script>
  $.plot("#placeholder", data, options);
</script>
```

The jQuery adapter registers `$.plot()`, `$.color`, and `$.fn.plot()`.
Retrieve the current plot with `$("#placeholder").data("plot")`.

When using a bundler, import the adapter alongside jQuery:

```js
import $ from "jquery";
import "@kevinburke/flot/jquery";

$.plot("#placeholder", data, options);
```

CommonJS consumers can use `const $ = require('jquery')` followed by
`require('@kevinburke/flot/jquery')`.

## Basic example

Create a placeholder div with explicit dimensions:

```html
<div id="placeholder" style="width:600px;height:300px"></div>
```

Then call `plot`:

```js
import { plot } from "@kevinburke/flot";

plot(
	document.getElementById("placeholder"),
	[
		[
			[0, 0],
			[1, 1],
			[2, 4],
		],
		[
			[0, 3],
			[4, 8],
			[8, 5],
		],
	],
	{ yaxis: { max: 10 } },
);
```

The plot function draws the chart immediately and returns a plot object. See
the [API reference](docs/API.md) for the full option set.

## TypeScript

Both entry points include declarations. TypeScript can infer plugin hook
arguments and pie label formatter parameters. Set an absolute bar width with
a tuple, or use a number for a fraction of the point spacing.

```ts
import { plot, type PlotOptions } from "@kevinburke/flot";

const options: PlotOptions = {
	xaxis: { mode: "time", timeBase: "milliseconds" },
	series: { bars: { show: true, barWidth: [86400000, true] } },
};
plot(
	"#placeholder",
	[
		[
			[0, 2],
			[172800000, 3],
		],
	],
	options,
);
```

See [writing plugins](docs/PLUGINS.md) for typed hooks. Standalone plugins
such as pie still need to be loaded at runtime.

## Documentation

- [API reference](docs/API.md)
- [Plugins](docs/PLUGINS.md)
- [Interactions](docs/interactions.md)
- [Migrating from upstream Flot](docs/migration.md)

To try the [interactive sine wave](https://github.com/kevinburke/flot/blob/main/examples/without-jquery/index.html) without
jQuery, run `make build` in a checkout and open
`examples/without-jquery/index.html` in a browser. For the full gallery,
including examples that fetch JSON, run `node tests/browser/server.mjs` and
visit [the example index](http://localhost:4173/examples/index.html).

## Development

All commands go through Make:

```bash
make install     # install dependencies into node_modules
make build       # build dist/ (main bundle + standalone plugins)
make lint        # run Biome lint + format check
make format      # auto-format with Biome
make test        # run unit, browser, and packed-package tests
make test-package # test exports and declarations from the npm tarball
make types-source # check all JavaScript source and internal type tests
make size        # check bundle size budget (brotli)
make ci          # lint + build + test + size (what CI runs)
make help        # list all targets
```

The source stays in JavaScript. TypeScript checks JSDoc annotations with
`noImplicitAny`, `noImplicitThis` and `noImplicitReturns` on every file.
The source configuration leaves `strictNullChecks` off. Declaration and
packed consumer tests run with strict null checks enabled.

## Releasing

Follow [RELEASING.md](RELEASING.md) to prepare a release in a worktree,
validate it, and publish it to npm and GitHub.

## License

MIT. See [LICENSE.txt](LICENSE.txt).
