// jQuery adapter for @kevinburke/flot.
//
// Loads the core (jQuery-free) and wires everything onto the jQuery
// namespace so existing $.plot() code works unchanged.
//
// Usage:
//   <script src="jquery.js"></script>
//   <script src="dist/jquery.flot.js"></script>
//   <script>$.plot("#placeholder", data, options);</script>
//
// Or as ESM:
//   import '@kevinburke/flot/jquery';
//   $.plot("#placeholder", data, options);

import $ from 'jquery';

import {
    Canvas,
    color,
    saturated,
    browser,
    uiConstants,
    drawSeries,
    plot,
    plugins,
    version,
    linearTickGenerator,
    defaultTickFormatter,
    expRepTickFormatter,
    logTicksGenerator,
    logTickFormatter,
    formatDate,
    makeUtcWrapper,
    dateGenerator,
    dateTickGenerator,
    composeImages,
} from './index.js';
import * as helpers from './helpers.js';
var setTrigger = helpers.setTrigger;

// Route flot's internal trigger() through jQuery so plugin handlers bound
// via $(el).on(type, fn) see the same data shape as upstream flot/flot.
// Two conventions coexist in the plugins, matching upstream:
//   - trigger(el, type, [arg0, arg1, ...])  →  $(el).trigger(type, [args])
//     jQuery spreads the array into handler positional params, so
//     function(event, pos, item, items) works (plothover, plotzoom, ...).
//   - trigger(el, type, <non-array>)        →  $.Event(type, { detail: x })
//     Handlers read event.detail, matching upstream's re-center contract
//     where a plain object (or Event) is attached to event.detail.
setTrigger(function(el, type, args) {
    if (args === undefined || Array.isArray(args)) {
        $(el).trigger(type, args || []);
        return;
    }
    var event = $.Event(type, { detail: args });
    $(el).trigger(event);
});

helpers.setDataMirror(function(el, key, value) {
    if (value === undefined) {
        $(el).removeData(key);
    } else {
        $(el).data(key, value);
    }
});

/** @param {any} placeholder @param {any} data @param {any} options */
function jqueryPlot(placeholder, data, options) {
    var el = typeof placeholder === 'string'
        ? document.querySelector(placeholder)
		: (placeholder instanceof $ ? /** @type {any} */ (placeholder)[0] : placeholder);
    return plot(el, data, options);
}

// Register $.plot and $.color on the jQuery object.
$.plot = /** @type {typeof $.plot} */ (/** @type {unknown} */ (jqueryPlot));

// Built-in plugin initializers use narrower internal plot extensions.
$.plot.plugins = /** @type {typeof $.plot.plugins} */ (plugins);
$.plot.version = version;
$.plot.saturated = saturated;
$.plot.browser = browser;
$.plot.uiConstants = uiConstants;
$.plot.drawSeries = drawSeries;
$.plot.linearTickGenerator = linearTickGenerator;
$.plot.defaultTickFormatter = defaultTickFormatter;
$.plot.expRepTickFormatter = expRepTickFormatter;
$.plot.logTicksGenerator = logTicksGenerator;
$.plot.logTickFormatter = logTickFormatter;
$.plot.formatDate = formatDate;
$.plot.makeUtcWrapper = makeUtcWrapper;
$.plot.dateGenerator = dateGenerator;
$.plot.dateTickGenerator = dateTickGenerator;
$.plot.composeImages = composeImages;
// Wrap color.extract to accept jQuery-wrapped elements.
var origExtract = color.extract;
$.color = Object.create(color);
$.color.extract = function(elem, cssProp) {
	if (elem instanceof $) {
		elem = /** @type {any} */ (elem)[0];
	}
    return origExtract(elem, cssProp);
};

// Chainable jQuery plugin: $(el).plot(data, options)
$.fn.plot = function(data, options) {
    return this.each(function() {
        jqueryPlot(this, data, options);
    });
};

if (typeof window !== 'undefined') {
    if (!window.Flot) {
        window.Flot = {};
    }
    window.Flot.Canvas = Canvas;
    // Exposed so standalone plugin bundles (dist/plugins/*.js) can resolve
    // their `import { plugins } from './plugin-registry.js'` and
    // `import { ... } from './helpers.js'` to live objects on this global.
    window.Flot.plugins = plugins;
    window.Flot.helpers = helpers;
}
