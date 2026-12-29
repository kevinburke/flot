import { expect, test } from "@playwright/test";

test("jQuery data follows the current plot through replacement and destruction", async ({
	page,
}) => {
	await page.goto("/tests/browser/harness.html");
	const result = await page.evaluate(() => {
		const placeholder = $("#placeholder");
		const data = [
			[
				[0, 0],
				[1, 1],
			],
		];
		const first = $.plot("#placeholder", data);
		const stored = placeholder.data("plot") === first;

		const chain = placeholder.plot(data);
		const second = chain.data("plot");
		const replaced = second !== first && second?.getPlaceholder() === placeholder[0];
		second?.destroy();
		return {
			stored,
			chainable: chain === placeholder,
			replaced,
			cleared: placeholder.data("plot") === undefined,
		};
	});
	expect(result).toEqual({ stored: true, chainable: true, replaced: true, cleared: true });
});

test("the first draw and shutdown retain access to the current plot", async ({ page }) => {
	await page.goto("/tests/browser/harness.html");
	const result = await page.evaluate(() => {
		const target = $("#placeholder");
		let duringDraw = false;
		const chart = $.plot(
			target,
			[
				[
					[0, 0],
					[1, 1],
				],
			],
			{
				hooks: {
					draw: [
						(instance) => {
							duringDraw = target.data("plot") === instance;
						},
					],
				},
			},
		);
		chart.shutdown();
		const afterShutdown = target.data("plot") === chart;
		chart.destroy();
		return { duringDraw, afterShutdown, cleared: target.data("plot") === undefined };
	});
	expect(result).toEqual({ duringDraw: true, afterShutdown: true, cleared: true });
});

test("a replaced plot cannot destroy its successor or another placeholder", async ({ page }) => {
	await page.goto("/tests/browser/harness.html");
	const result = await page.evaluate(() => {
		const first = $("#placeholder");
		const second = first.clone().attr("id", "second").appendTo("body");
		const data = [
			[
				[0, 0],
				[1, 1],
			],
		];
		first.add(second).plot(data);
		const old = first.data("plot");
		const other = second.data("plot");
		const current = $.plot(first, data);
		old.destroy();
		current.draw();
		return [
			first.data("plot") === current,
			first[0].contains(current.getCanvas()),
			second.data("plot") === other && other.getPlaceholder() === second[0],
		];
	});
	expect(result).toEqual([true, true, true]);
});
