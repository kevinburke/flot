/** ## jquery.flot.canvaswrapper

This plugin contains the function for creating and manipulating both the canvas
layers and svg layers.

The Canvas object is a wrapper around an HTML5 canvas tag.
The constructor Canvas(cls, container) takes as parameters cls,
the list of classes to apply to the canvas and the container,
element onto which to append the canvas. The canvas operations
don't work unless the canvas is attached to the DOM.

### jquery.canvaswrapper.js API functions
*/

import { browser } from './jquery.flot.browser.js';
import { width, height } from './helpers.js';

/**
 * @typedef {Object} FontSpec
 * @property {string} style CSS font style.
 * @property {string} variant CSS font variant.
 * @property {string} weight CSS font weight.
 * @property {number} size Font size in pixels.
 * @property {number} [lineHeight] Line height in pixels.
 * @property {string} family CSS font family.
 * @property {string} [color] Text fill color.
 * @property {string} [fill] Text fill color; older alias for color.
 */

/** @typedef {string | FontSpec} CanvasFont */

/** @typedef {string | number} CanvasText */

/** @typedef {Record<string, Record<string, Record<string, TextInfo>>>} TextCache */

/**
 * @typedef {Object} TextPosition
 * @property {boolean} active Whether this position is active in the next render.
 * @property {boolean} rendered Whether this position is currently in the DOM.
 * @property {SVGTextElement} element SVG element containing the text.
 * @property {string} text Text rendered at this position.
 * @property {number} x Horizontal position in pixels.
 * @property {number} y Vertical position in pixels.
 */

/**
 * @typedef {Object} TextInfo
 * @property {number} width Measured text width in pixels.
 * @property {number} height Measured text height in pixels.
 * @property {boolean} measured Whether the text has been measured.
 * @property {SVGTextElement} element The measured SVG text element.
 * @property {TextPosition[]} positions Positions where the text is drawn.
 */

/**
 * @typedef {typeof canvasMethods & {
 *   element: HTMLCanvasElement, context: CanvasRenderingContext2D,
 *   pixelRatio: number, width: number, height: number,
 *   SVGContainer: HTMLDivElement | null, SVG: Record<string, SVGGElement>,
 *   _textCache: TextCache
 * }} CanvasInstance
 */

/**
 * @param {HTMLElement} container
 * @param {string} cls Space-separated CSS class names to find.
 * @returns {HTMLCanvasElement | null}
 */
function findCanvas(container, cls) {
    var element = container.getElementsByClassName(cls)[0];
    return element instanceof HTMLCanvasElement ? element : null;
}

    /**
     * Keep a function constructor for plugins that use Canvas.call(this, ...).
     * @constructor
     * @this {CanvasInstance}
     * @param {string} cls Space-separated CSS class names to apply to the canvas.
     * @param {HTMLElement} container Element to contain the canvas.
     */
    function Canvas(cls, container) {
        var element = findCanvas(container, cls);

        if (!element) {
            element = document.createElement('canvas');
            element.className = cls;
            element.style.cssText = 'direction:ltr;position:absolute;left:0px;top:0px';

            container.appendChild(element);
        }

        var context = element.getContext && element.getContext('2d');
        if (!context) {
            throw new Error('Canvas 2D context unavailable.');
        }
        this.element = element;
        this.context = context;
        this.pixelRatio = browser.getPixelRatio(context);

        // Size the canvas to match the internal dimensions of its container
        var w = width(container);
        var h = height(container);
        this.resize(w, h);

        // Collection of HTML div layers for text overlaid onto the canvas

        this.SVGContainer = null;
        this.SVG = {};

        // Cache of text fragments and metrics, so we can avoid expensively
        // re-calculating them when the plot is re-rendered in a loop.

        this._textCache = {};
    }

    /**
    - resize(width, height)

     Resizes the canvas to the given dimensions.
     The width represents the new width of the canvas, meanwhile the height
     is the new height of the canvas, both of them in pixels.
    */

	/**
	 * @this {CanvasInstance}
	 * @param {number} width Canvas width in pixels.
	 * @param {number} height Canvas height in pixels.
	 */
    function resize(width, height) {
        var minSize = 10;
        width = width < minSize ? minSize : width;
        height = height < minSize ? minSize : height;

        var element = this.element,
            context = this.context,
            pixelRatio = this.pixelRatio;

        // Resize the canvas, increasing its density based on the display's
        // pixel ratio; basically giving it more pixels without increasing the
        // size of its element, to take advantage of the fact that retina
        // displays have that many more pixels in the same advertised space.

        // Resizing should reset the state (excanvas seems to be buggy though)

        if (this.width !== width) {
            element.width = width * pixelRatio;
            element.style.width = width + 'px';
			this.width = width;
        }

        if (this.height !== height) {
            element.height = height * pixelRatio;
            element.style.height = height + 'px';
			this.height = height;
        }

        // Save the context, so we can reset in case we get replotted.  The
        // restore ensure that we're really back at the initial state, and
        // should be safe even if we haven't saved the initial state yet.

        context.restore();
        context.save();

        // Scale the coordinate space to match the display density; so even though we
        // may have twice as many pixels, we still want lines and other drawing to
        // appear at the same size; the extra pixels will just make them crisper.

        context.scale(pixelRatio, pixelRatio);
    }

    /**
    - clear()

     Clears the entire canvas area, not including any overlaid HTML text
    */
    /** @this {CanvasInstance} */
    function clear() {
        this.context.clearRect(0, 0, this.width, this.height);
    }

    /**
    - render()

     Finishes rendering the canvas, including managing the text overlay.
    */
    /** @this {CanvasInstance} */
    function render() {
        var cache = this._textCache;

        // For each text layer, add elements marked as active that haven't
        // already been rendered, and remove those that are no longer active.

        for (var layerKey of Object.keys(cache)) {
            var layer = this.getSVGLayer(layerKey),
                layerCache = cache[layerKey];

            var display = layer.style.display;
            layer.style.display = 'none';

            for (var styleKey of Object.keys(layerCache)) {
                var styleCache = layerCache[styleKey];
                for (var key of Object.keys(styleCache)) {
                    var val = styleCache[key],
                        positions = val.positions;

                    for (var i = 0, position; positions[i]; i++) {
                        position = positions[i];
                        if (position.active) {
                            if (!position.rendered) {
                                layer.appendChild(position.element);
                                position.rendered = true;
                            }
                        } else {
                            positions.splice(i--, 1);
                            if (position.rendered) {
                                position.element.textContent = '';
                                position.element.remove();
                            }
                        }
                    }

                    if (positions.length === 0) {
                        if (val.measured) {
                            val.measured = false;
                        } else {
                            delete styleCache[key];
                        }
                    }
                }
            }

            layer.style.display = display;
        }
    }

    /**
     * @param {CanvasInstance} canvas
     * @returns {SVGSVGElement} The shared SVG root for this canvas.
     */
    function getSVGRoot(canvas) {
        if (canvas.SVGContainer) {
            var root = canvas.SVGContainer.firstElementChild;
            if (!(root instanceof SVGSVGElement)) {
                throw new Error('Missing canvas SVG root.');
            }
            return root;
        }

        var parent = canvas.element.parentNode;
        if (!parent) {
            throw new Error('Cannot add SVG to a detached canvas.');
        }

        var container = document.createElement('div');
        container.className = 'flot-svg';
        container.style.cssText = 'position:absolute;top:0px;left:0px;height:100%;width:100%;pointer-events:none';
        var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.style.cssText = 'width:100%;height:100%';
        container.appendChild(svg);
        parent.appendChild(container);
        canvas.SVGContainer = container;
        return svg;
    }

    /**
     * @this {CanvasInstance}
     * @param {string} classes Space-separated CSS class names for the layer.
     * @returns {SVGGElement} The SVG group for this text layer.
     */
    function getSVGLayer(classes) {
        var layer = this.SVG[classes];
        if (!layer) {
            var svgElement = getSVGRoot(this);
            layer = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            layer.setAttribute('class', classes);
            layer.style.cssText = 'position:absolute;top:0px;left:0px;bottom:0px;right:0px';
            svgElement.appendChild(layer);
            this.SVG[classes] = layer;
        }

        return layer;
    }

    /**
    - getTextInfo(layer, text, font, angle, width)

     Creates (if necessary) and returns a text info object.
     The object looks like this:
     ```js
     {
         width //Width of the text's wrapper div.
         height //Height of the text's wrapper div.
         element //The HTML div containing the text.
         positions //Array of positions at which this text is drawn.
      }
      ```
      The positions array contains objects that look like this:
      ```js
      {
         active //Flag indicating whether the text should be visible.
         rendered //Flag indicating whether the text is currently visible.
         element //The HTML div containing the text.
         text //The actual text and is identical with element[0].textContent.
         x //X coordinate at which to draw the text.
         y //Y coordinate at which to draw the text.
      }
      ```
      Each position after the first receives a clone of the original element.
      The idea is that that the width, height, and general 'identity' of the
      text is constant no matter where it is placed; the placements are a
      secondary property.

      Canvas maintains a cache of recently-used text info objects; getTextInfo
      either returns the cached element or creates a new entry.

     The layer parameter is string of space-separated CSS classes uniquely
     identifying the layer containing this text.
     Text is the text string to retrieve info for.
     Font is either a string of space-separated CSS classes or a font-spec object,
     defining the text's font and style.
     Angle is the angle at which to rotate the text, in degrees. Angle is currently unused,
     it will be implemented in the future.
     The last parameter is the Maximum width of the text before it wraps.
     The method returns a text info object.
    */
	/**
	 * @this {CanvasInstance}
	 * @param {string} layer CSS classes identifying the text layer.
	 * @param {CanvasText} text Text to measure.
	 * @param {CanvasFont} [font] CSS classes or a font specification.
	 * @param {number} [angle] Rotation angle in degrees.
	 * @param {number} [width] Maximum text width in pixels.
	 */
    function getTextInfo(layer, text, font = '', angle, width) {
        var textStyle, styleKey, fill, layerCache, styleCache, info;

        // Cast the value to a string, in case we were given a number or such

        var textString = '' + text;

        // If the font is a font-spec object, generate a CSS font definition.
        // "color" is the documented font-spec key for the text color; "fill"
        // is accepted for backwards compatibility. The color is part of the
        // cache key so that two font specs that differ only in color don't
        // share a cached element.

        if (typeof font === 'object') {
            textStyle = font.style + ' ' + font.variant + ' ' + font.weight + ' ' + font.size + 'px/' + font.lineHeight + 'px ' + font.family;
            fill = font.fill || font.color;
            styleKey = fill ? textStyle + ' ' + fill : textStyle;
        } else {
            textStyle = styleKey = font;
        }

        // Retrieve (or create) the cache for the text's layer and styles

        layerCache = this._textCache[layer];

        if (layerCache == null) {
            layerCache = this._textCache[layer] = {};
        }

        styleCache = layerCache[styleKey];

        if (styleCache == null) {
            styleCache = layerCache[styleKey] = {};
        }

        var key = generateKey(textString);
        info = styleCache[key];

        // If we can't find a matching element in our cache, create a new one

        if (!info) {
            var element = document.createElementNS('http://www.w3.org/2000/svg', 'text');
            if (textString.indexOf('<br>') !== -1) {
                addTspanElements(textString, element, -9999);
            } else {
                var textNode = document.createTextNode(textString);
                element.appendChild(textNode);
            }

            element.style.position = 'absolute';
            element.style.maxWidth = width == null ? '' : String(width);
            element.setAttributeNS(null, 'x', String(-9999));
            element.setAttributeNS(null, 'y', String(-9999));

            // SVG text is colored by `fill`, which defaults to black and
            // ignores the CSS `color` property. Default it to currentColor
            // so text follows the placeholder's CSS color (and therefore
            // the page theme). This is a presentation attribute rather
            // than an inline style, so any stylesheet rule that sets
            // `fill`, e.g. `.flot-tick-label { fill: red; }`, still wins.
            element.setAttributeNS(null, 'fill', 'currentColor');

            if (typeof font === 'object') {
                element.style.font = textStyle;
                if (fill) {
                    element.style.fill = fill;
                }
            } else if (typeof font === 'string') {
                element.setAttribute('class', font);
            }

            this.getSVGLayer(layer).appendChild(element);
            var elementRect = element.getBBox();

            info = styleCache[key] = {
                width: elementRect.width,
                height: elementRect.height,
                measured: true,
                element: element,
                positions: []
            };

            //remove elements from dom
            element.textContent = '';
            element.remove();
        }

        info.measured = true;
        return info;
    }

    /**
    - addText (layer, x, y, text, font, angle, width, halign, valign, transforms)

     Adds a text string to the canvas text overlay.
     The text isn't drawn immediately; it is marked as rendering, which will
     result in its addition to the canvas on the next render pass.

     The layer is string of space-separated CSS classes uniquely
     identifying the layer containing this text.
     X and Y represents the X and Y coordinate at which to draw the text.
     and text is the string to draw
    */
	/**
	 * @this {CanvasInstance}
	 * @param {string} layer CSS classes identifying the text layer.
	 * @param {number} x Horizontal position in pixels.
	 * @param {number} y Vertical position in pixels.
	 * @param {CanvasText} text Text to draw.
	 * @param {CanvasFont} font CSS classes or a font specification.
	 * @param {number} [angle] Rotation angle in degrees.
	 * @param {number} [width] Maximum text width in pixels.
	 * @param {'left' | 'center' | 'right'} [halign] Horizontal alignment.
	 * @param {'top' | 'middle' | 'bottom'} [valign] Vertical alignment.
	 * @param {SVGTransform[]} [transforms] SVG transforms to apply to the text.
	 */
    function addText(layer, x, y, text, font, angle, width, halign, valign, transforms) {
		var textString = '' + text,
			info = this.getTextInfo(layer, textString, font, angle, width),
            positions = info.positions;

        // Tweak the div's position to match the text's alignment

        if (halign === 'center') {
            x -= info.width / 2;
        } else if (halign === 'right') {
            x -= info.width;
        }

        if (valign === 'middle') {
            y -= info.height / 2;
        } else if (valign === 'bottom') {
            y -= info.height;
        }

        y += 0.75 * info.height;

        // Determine whether this text already exists at this position.
        // If so, mark it for inclusion in the next render pass.

        for (var i = 0, position; positions[i]; i++) {
            position = positions[i];
            if (position.x === x && position.y === y && position.text === textString) {
                position.active = true;
                // update the transforms
                updateTransforms(position.element, transforms);

                return;
            } else if (position.active === false) {
                position.active = true;
                position.text = textString;
                if (textString.indexOf('<br>') !== -1) {
                    y -= 0.25 * info.height;
                    addTspanElements(textString, position.element, x);
                } else {
                    position.element.textContent = textString;
                }
                position.element.setAttributeNS(null, 'x', String(x));
                position.element.setAttributeNS(null, 'y', String(y));
                position.x = x;
                position.y = y;
                // update the transforms
                updateTransforms(position.element, transforms);

                return;
            }
        }

        // If the text doesn't exist at this position, create a new entry

        // For the very first position we'll re-use the original element,
        // while for subsequent ones we'll clone it.

        position = {
            active: true,
            rendered: false,
            element: positions.length ? /** @type {SVGTextElement} */ (info.element.cloneNode()) : info.element,
            text: textString,
            x: x,
            y: y
        };

        positions.push(position);

        if (textString.indexOf('<br>') !== -1) {
            y -= 0.25 * info.height;
            addTspanElements(textString, position.element, x);
        } else {
            position.element.textContent = textString;
        }

        // Move the element to its final position within the container
        position.element.setAttributeNS(null, 'x', String(x));
        position.element.setAttributeNS(null, 'y', String(y));
        position.element.style.textAlign = halign || '';
        // update the transforms
        updateTransforms(position.element, transforms);
    }

    /**
    - removeText (layer, x, y, text, font, angle)

      The function removes one or more text strings from the canvas text overlay.
      If no parameters are given, all text within the layer is removed.

      Note that the text is not immediately removed; it is simply marked as
      inactive, which will result in its removal on the next render pass.
      This avoids the performance penalty for 'clear and redraw' behavior,
      where we potentially get rid of all text on a layer, but will likely
      add back most or all of it later, as when redrawing axes, for example.

      The layer is a string of space-separated CSS classes uniquely
      identifying the layer containing this text. The following parameter are
      X and Y coordinate of the text.
      Text is the string to remove, while the font is either a string of space-separated CSS
      classes or a font-spec object, defining the text's font and style.
     */
	/**
	 * @this {CanvasInstance}
	 * @param {string} layer CSS classes identifying the text layer.
	 * @param {number} [x] Horizontal position in pixels.
	 * @param {number} [y] Vertical position in pixels.
	 * @param {CanvasText} [text] Text to remove; omit to clear the layer.
	 * @param {CanvasFont} [font] CSS classes or a font specification.
	 * @param {number} [angle] Rotation angle in degrees.
	 */
    function removeText(layer, x, y, text, font, angle) {
		/** @type {TextInfo} */
		var info;
		/** @type {TextPosition[]} */
		var positions;
        if (text == null) {
            var layerCache = this._textCache[layer];
            if (layerCache != null) {
                for (var styleKey of Object.keys(layerCache)) {
                    var styleCache = layerCache[styleKey];
                    for (var key of Object.keys(styleCache)) {
                        // styleCache entries can exist without a
                        // positions array (e.g. when a Flot plugin
                        // populates the cache outside the normal
                        // addText path). Upstream flot/flot#1444.
                        positions = styleCache[key].positions;
                        if (positions != null) {
                            positions.forEach(/** @param {TextPosition} position */ function(position) {
                                position.active = false;
                            });
                        }
                    }
                }
            }
        } else if (x != null && y != null) {
            info = this.getTextInfo(layer, text, font, angle);
            var htmlYCoord = y + 0.75 * info.height;
            positions = info.positions;
            positions.forEach(/** @param {TextPosition} position */ function(position) {
                if (position.x === x && position.y === htmlYCoord && position.text === String(text)) {
                    position.active = false;
                }
            });
        }
    }

    /**
    - clearCache()

     Clears the cache used to speed up the text size measurements.
     As an (unfortunate) side effect all text within the text Layer is removed.
     Use this function before plot.setupGrid() and plot.draw() if the plot just
     became visible or the styles changed.
    */
    /** @this {CanvasInstance} */
    function clearCache() {
        var cache = this._textCache;
        for (var layerKey of Object.keys(cache)) {
            var layer = this.getSVGLayer(layerKey);
            layer.textContent = '';
        }

        this._textCache = {};
    }

/**
 * @param {SVGTextElement} element Text element to transform.
 * @param {SVGTransform[]} [transforms] SVG transforms to apply.
 */
function updateTransforms (element, transforms) {
    element.transform.baseVal.clear();
    if (transforms) {
        transforms.forEach(/** @param {SVGTransform} t */ function(t) {
            element.transform.baseVal.appendItem(t);
        });
    }
}

/**
 * @param {SVGTextElement} element SVG text element to inspect.
 * @param {number} index Tspan index within the text element.
 * @returns {SVGTSpanElement | null} Tspan at the requested index.
 */
function findTspanElement(element, index) {
    var child = element.children[index];
    return child instanceof SVGTSpanElement ? child : null;
}

/**
 * @param {string} text Text to split into SVG tspan elements.
 * @param {SVGTextElement} element SVG text element to populate.
 * @param {number} x Horizontal position in pixels.
 */
function addTspanElements(text, element, x) {
    var lines = text.split('<br>'),
        tspan, i, offset;

    for (i = 0; i < lines.length; i++) {
        tspan = findTspanElement(element, i);
        if (!tspan) {
            tspan = document.createElementNS('http://www.w3.org/2000/svg', 'tspan');
            element.appendChild(tspan);
        }
        tspan.textContent = lines[i];
        offset = (i === 0 ? 0 : 1) + 'em';
        tspan.setAttributeNS(null, 'dy', offset);
        tspan.setAttributeNS(null, 'x', String(x));
    }
}

/** @param {string} text */
function generateKey(text) {
    return text.replace(/\d/g, '0');
}

const canvasMethods = { resize, clear, render, getSVGLayer, getTextInfo, addText, removeText, clearCache };
Object.assign(Canvas.prototype, canvasMethods);

// TypeScript needs an explicit construct signature for a function constructor.
/** @typedef {new (...args: Parameters<typeof Canvas>) => CanvasInstance} CanvasConstructor */
const CanvasConstructor = /** @type {typeof Canvas & CanvasConstructor} */ (Canvas);
export { CanvasConstructor as Canvas };
