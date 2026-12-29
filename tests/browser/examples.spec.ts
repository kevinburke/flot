import { readdirSync } from "node:fs";
import { sep } from "node:path";
import { expect, test } from "@playwright/test";

type FlotWindow = typeof window & {
	Flot: { plugins: Array<{ name?: string }> };
};

// Discover new demos automatically, including pages not yet linked in the index.
const examples = readdirSync("examples", { recursive: true })
	.map((path) => path.split(sep).join("/"))
	.filter((path) => path.endsWith("/index.html"))
	.sort();
if (!examples.length) {
	throw new Error("No Flot examples found");
}

test("the gallery links to every demo", async ({ page }) => {
	await page.goto("/examples/index.html");
	const links = await page
		.locator("a")
		.evaluateAll((anchors) => anchors.map((anchor) => anchor.getAttribute("href")).sort());
	expect(links).toEqual(examples);
});

for (const path of examples) {
	const examplePath = "/examples/" + path;
	test(`example loads without errors: ${examplePath}`, async ({ page }) => {
		const errors: string[] = [];
		page.on("pageerror", (err) => {
			errors.push(err.message);
		});

		page.on("response", (response) => {
			if (response.status() >= 400) {
				errors.push(`${response.status()} ${response.url()}`);
			}
		});
		page.on("requestfailed", (request) => {
			errors.push(`${request.failure()?.errorText} ${request.url()}`);
		});

		await page.goto(examplePath, { waitUntil: "networkidle" });

		const canvasCount = await page.locator("canvas").count();
		expect(canvasCount, `expected at least one <canvas> in ${examplePath}`).toBeGreaterThan(0);

		expect(errors, `Errors on ${examplePath}`).toEqual([]);
	});
}

test("standalone plugin registers with the jQuery bundle", async ({ page }) => {
	const errors: string[] = [];
	page.on("pageerror", (err) => {
		errors.push(err.message);
	});

	await page.goto("/tests/browser/harness.html", { waitUntil: "networkidle" });
	const pluginCount = await page.evaluate(() => (window as FlotWindow).Flot.plugins.length);

	await page.addScriptTag({ url: "/dist/plugins/jquery.flot.crosshair.js" });

	const registeredPlugins = await page.evaluate(() =>
		(window as FlotWindow).Flot.plugins.map((plugin) => plugin.name),
	);
	expect(registeredPlugins).toHaveLength(pluginCount + 1);
	expect(registeredPlugins).toContain("crosshair");
	expect(errors).toEqual([]);
});

test("the standalone demo redraws and reports coordinates without jQuery", async ({ page }) => {
	await page.goto("/examples/without-jquery/index.html");
	expect(await page.evaluate(() => "jQuery" in window)).toBe(false);
	const canvas = page.locator("canvas.flot-base");
	const before = await canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL());
	await page.getByRole("slider").press("ArrowRight");
	await expect(page.locator("#value")).toHaveText("3 Hz");
	expect(await canvas.evaluate((el: HTMLCanvasElement) => el.toDataURL())).not.toBe(before);
	await page.locator("canvas.flot-overlay").hover();
	const reading = page.locator("#reading");
	await expect(reading).toContainText("Amplitude");
	// At 3 Hz the wave is at its minimum after a quarter of a second,
	// regardless of the pointer's vertical position.
	await page.locator("#placeholder").evaluate((el) => {
		el.dispatchEvent(new CustomEvent("plothover", { detail: [{ x: 0.25, y: 0.5 }] }));
	});
	await expect(reading).toHaveText("Time 0.250 s · Amplitude -1.000");
});

test("the resize example redraws at the new width", async ({ page }) => {
	await page.goto("/examples/resize/index.html");
	const canvas = page.locator("canvas.flot-base");
	const placeholder = page.locator("#placeholder");
	const width = await placeholder.evaluate((el) => el.clientWidth);
	await page.locator(".demo-container").evaluate((el) => {
		el.style.width = "600px";
	});
	const resized = await placeholder.evaluate((el) => el.clientWidth);
	expect(resized).toBeLessThan(width);
	await expect.poll(() => canvas.evaluate((el) => el.clientWidth)).toBe(resized);
});
