import { expect, test } from "@playwright/test";

test("the standalone pie plugin normalizes scalar and paired data for label formatters", async ({
	page,
}) => {
	await page.goto("/");
	await page.addScriptTag({ url: "/dist/plugins/jquery.flot.pie.js" });
	const labels = await page.evaluate(() => {
		const seen = new Map<string, number>();
		const chart = $.plot(
			"#placeholder",
			[
				{ label: "A", data: 1 },
				{ label: "B", data: [[1, 3]] },
			],
			{
				series: {
					pie: {
						show: true,
						label: {
							show: true,
							formatter(label, slice) {
								seen.set(label, slice.percent);
								return label;
							},
						},
					},
				},
			},
		);
		seen.clear();
		chart.draw();
		return Array.from(seen);
	});
	expect(labels).toEqual([
		["A", 25],
		["B", 75],
	]);
	await expect(page.locator(".pieLabel")).toHaveCount(2);
});

test("formatters receive an empty string for missing labels", async ({ page }) => {
	await page.goto("/");
	await page.addScriptTag({ url: "/dist/plugins/jquery.flot.pie.js" });
	await page.evaluate(() => {
		const pie = {
			show: true,
			label: { show: true, formatter: (label: string) => label.toUpperCase() || "Unnamed" },
		};
		$.plot("#placeholder", [{ data: 1 }], { series: { pie } });
	});
	await expect(page.locator(".pieLabel")).toHaveText("Unnamed");
	await page.evaluate(() => {
		$.plot("#placeholder", [{ data: 1 }], {
			legend: { labelFormatter: (label) => label.trim() || "Other" },
			series: {
				pie: { show: true, label: { show: true, formatter: (label) => label.toUpperCase() } },
			},
		});
	});
	await expect(page.locator(".pieLabel")).toHaveText("OTHER");

	// A legend formatter can return null to hide an entry.
	await page.evaluate(() => {
		$.plot("#placeholder", [{ label: "Hidden", data: 1 }], {
			legend: { labelFormatter: () => null },
			series: {
				pie: { show: true, label: { show: true, formatter: (label) => label.trim() || "Slice" } },
			},
		});
	});
	await expect(page.locator(".pieLabel")).toHaveText("Slice");
});

test("absolute bar widths stay in axis units when point spacing changes", async ({ page }) => {
	await page.goto("/");
	const widths = await page.evaluate(() => {
		const day = 86400000;
		const input = Object.freeze({
			data: [
				[0, 1],
				[2 * day, 2],
			],
		});
		const chart = $.plot("#placeholder", [input], {
			xaxis: { mode: "time", timeBase: "milliseconds" },
			series: { bars: { show: true, barWidth: [day, true] } },
		});
		const span = () => {
			const { datamin, datamax } = chart.getXAxes()[0];
			return (datamax - datamin) / day;
		};
		const first = span();
		chart.setData([
			[
				[0, 1],
				[4 * day, 2],
			],
		]);
		chart.setupGrid(true);
		const second = span();
		const zero = $.plot("#placeholder", [input], {
			series: { bars: { show: true, barWidth: [0, true] } },
		});
		const { datamin, datamax } = zero.getXAxes()[0];
		return [first, second, (datamax - datamin) / day];
	});
	expect(widths).toEqual([3, 5, 2]);
});
