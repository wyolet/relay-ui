import { expect, test } from "@playwright/test";
import { EMPTY_GRAPH, mockApi } from "./fixtures/mockApi";

const serviceAccount = {
	metadata: { id: "sa-1", name: "legacy", displayName: "Legacy" },
	spec: { enabled: true },
};
const key = (id: string, name: string, displayName: string) => ({
	metadata: { id, name, displayName },
	spec: { principal: { kind: "serviceaccount", id: "sa-1" }, keyHash: "h" },
});

test("a refused delete lists each row once, by name, linked in a new tab", async ({ page }) => {
	await mockApi(page, {
		...EMPTY_GRAPH,
		roles: ["admin"],
		serviceAccounts: [serviceAccount],
		keys: [
			key("k1", "claude-code-353472", "Claude Code"),
			key("k2", "first-relay-key-477596", "First relay key"),
		],
	});
	await page.route("**/api/service-accounts/by-id/sa-1", (route) =>
		route.request().method() === "DELETE"
			? route.fulfill({
					status: 409,
					json: {
						error: {
							type: "invalid_request_error",
							code: "resource_in_use",
							message: "service account is referenced",
						},
						blockers: [
							{
								kind: "key",
								field: "metadata.owner.id",
								count: 2,
								hidden: 0,
								detachable: false,
								items: [
									{ id: "k1", name: "claude-code-353472" },
									{ id: "k2", name: "first-relay-key-477596" },
								],
							},
							{
								kind: "key",
								field: "spec.principal.id",
								count: 2,
								hidden: 1,
								detachable: false,
								items: [{ id: "k1", name: "claude-code-353472" }],
							},
						],
					},
				})
			: route.fallback(),
	);

	await page.goto("/service-accounts/legacy");
	await page.getByRole("button", { name: "Delete" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByRole("textbox").fill("legacy");
	await dialog.getByRole("button", { name: "Delete" }).click();

	await expect(dialog.getByText("Still in use")).toBeVisible();
	await expect(dialog).toContainText("3 API keys still point at it.");
	const claude = dialog.getByRole("link", { name: "Claude Code" });
	await expect(claude).toHaveAttribute("href", /\/keys\/claude-code-353472$/);
	await expect(claude).toHaveAttribute("target", "_blank");
	await expect(dialog.getByText("Owned by it, issued to it")).toBeVisible();
	await expect(dialog.getByText("1 more you can't see")).toBeVisible();
	await expect(dialog.getByText("metadata.owner.id")).toHaveCount(0);
	await dialog.screenshot({ path: "e2e/__shots__/delete-blockers.png" });
});

test("the name is asked only once nothing blocks, read again on return to the tab", async ({ page }) => {
	await mockApi(page, {
		...EMPTY_GRAPH,
		roles: ["admin"],
		serviceAccounts: [serviceAccount],
		keys: [key("k1", "claude-code-353472", "Claude Code")],
	});
	let items = [
		{
			kind: "key",
			id: "k1",
			name: "claude-code-353472",
			via: "spec.principal.id",
			blocks: true,
			detachable: false,
		},
		{
			kind: "policy-binding",
			id: "pb1",
			name: "legacy-binding",
			via: "spec.accountIds",
			blocks: false,
			detachable: false,
		},
	];
	await page.route("**/api/service-accounts/by-id/sa-1/references", (route) =>
		route.fulfill({ json: { items } }),
	);

	await page.goto("/service-accounts/legacy");
	await page.getByRole("button", { name: "Delete" }).click();
	const dialog = page.getByRole("dialog");

	await expect(dialog).toContainText("1 API key still points at it.");
	await expect(dialog.getByRole("link", { name: "Claude Code" })).toBeVisible();
	await expect(dialog.getByText("legacy-binding")).toHaveCount(0);
	await expect(dialog.getByRole("textbox")).toHaveCount(0);
	await expect(dialog.getByRole("button", { name: "Delete" })).toBeDisabled();

	items = [];
	await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange", { bubbles: true })));
	await expect(dialog.getByRole("textbox")).toBeVisible();
	await expect(dialog.getByText("Still in use")).toHaveCount(0);
});
