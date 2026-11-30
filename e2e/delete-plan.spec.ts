import { expect, test } from "@playwright/test";
import { EMPTY_GRAPH, emptyDeletePlan, mockApi } from "./fixtures/mockApi";

const serviceAccount = {
	metadata: { id: "sa-1", name: "legacy", displayName: "Legacy" },
	spec: { enabled: true },
};
const key = (id: string, name: string, displayName: string) => ({
	metadata: { id, name, displayName },
	spec: { principal: { kind: "serviceaccount", id: "sa-1" }, keyHash: "h" },
});
const PLAN_URL = "**/api/service-accounts/by-id/sa-1/delete-plan";
const base = emptyDeletePlan("service-accounts", "sa-1");
const keyRow = (id: string, name: string) => ({
	kind: "key",
	id,
	name,
	via: "spec.principal.id",
	otherScope: false,
});

async function legacyPage(page: import("@playwright/test").Page) {
	await mockApi(page, {
		...EMPTY_GRAPH,
		roles: ["admin"],
		serviceAccounts: [serviceAccount],
		keys: [
			key("k1", "claude-code-353472", "Claude Code"),
			key("k2", "first-relay-key-477596", "First relay key"),
		],
	});
}

test("the plan lists what goes with it, what changes, and applies by fingerprint", async ({
	page,
}) => {
	await legacyPage(page);
	const plan = {
		...base,
		deletes: [
			keyRow("k1", "claude-code-353472"),
			{ kind: "account", id: "a-share", name: "legacy-share", via: "spec.sourceAccountId", otherScope: true },
		],
		deletesHidden: 1,
		changes: [{ kind: "pool", id: "pool-1", name: "shared-pool", field: "spec.accountIds", change: "drops_entry" }],
		implicit: 1,
		fingerprint: "sha256:one",
	};
	const applied: unknown[] = [];
	await page.route(PLAN_URL, (route) => {
		if (route.request().method() === "GET") return route.fulfill({ json: plan });
		applied.push(route.request().postDataJSON());
		return route.fulfill({ json: plan });
	});

	await page.goto("/service-accounts/legacy");
	await page.getByRole("button", { name: "Delete" }).click();
	const dialog = page.getByRole("dialog");

	const goes = dialog.getByRole("region", { name: "Deleted with it" });
	const claude = goes.getByRole("link", { name: "Claude Code" });
	await expect(claude).toHaveAttribute("href", /\/keys\/claude-code-353472$/);
	await expect(claude).toHaveAttribute("target", "_blank");
	await expect(goes.getByText("Another team or project loses access")).toBeVisible();
	await expect(goes.getByText("1 more you can't see.")).toBeVisible();
	await expect(goes.getByText("Its own account goes with it too.")).toBeVisible();
	await expect(dialog.getByText("Changed by the delete")).toBeVisible();
	await expect(dialog.getByText("Loses its link to it")).toBeVisible();

	await dialog.screenshot({ path: "e2e/__shots__/delete-plan.png" });
	const remove = dialog.getByRole("button", { name: "Delete" });
	await expect(remove).toBeDisabled();
	await dialog.getByRole("textbox").fill("legacy");
	await remove.click();

	await expect(page).toHaveURL(/\/service-accounts$/);
	await expect(page.getByText('Service account "Legacy" deleted, with 3 rows that went with it.')).toBeVisible();
	expect(applied).toEqual([{ fingerprint: "sha256:one" }]);
});

test("blocks hide the name until fixed, read again on return to the tab", async ({ page }) => {
	await legacyPage(page);
	let plan: object = {
		...base,
		blocks: [
			{
				kind: "account",
				id: "a-other",
				name: "team-platform",
				field: "spec.policyId",
				reason: "uses_policy",
				target: { kind: "policy", id: "p1", name: "legacy-policy" },
			},
		],
		blocksHidden: 1,
	};
	await page.route(PLAN_URL, (route) => route.fulfill({ json: plan }));

	await page.goto("/service-accounts/legacy");
	await page.getByRole("button", { name: "Delete" }).click();
	const dialog = page.getByRole("dialog");

	await expect(dialog.getByText("Fix these first")).toBeVisible();
	await expect(dialog.getByText("Uses policy legacy-policy")).toBeVisible();
	await expect(dialog.getByText("1 more you can't see.")).toBeVisible();
	await expect(dialog.getByRole("textbox")).toHaveCount(0);
	await expect(dialog.getByRole("button", { name: "Delete" })).toBeDisabled();

	plan = base;
	await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange", { bubbles: true })));
	await expect(dialog.getByRole("textbox")).toBeVisible();
	await expect(dialog.getByText("Fix these first")).toHaveCount(0);
});

test("a plan that changed before the confirm is shown and asked for again", async ({ page }) => {
	await legacyPage(page);
	const first = { ...base, fingerprint: "sha256:first" };
	const second = {
		...base,
		deletes: [keyRow("k2", "first-relay-key-477596")],
		fingerprint: "sha256:second",
	};
	const applied: unknown[] = [];
	await page.route(PLAN_URL, (route) => {
		if (route.request().method() === "GET") return route.fulfill({ json: first });
		const body = route.request().postDataJSON();
		applied.push(body);
		if (body.fingerprint === "sha256:first") {
			return route.fulfill({
				status: 409,
				json: {
					error: { type: "invalid_request_error", code: "delete_plan_changed", message: "changed" },
					plan: second,
				},
			});
		}
		return route.fulfill({ json: second });
	});

	await page.goto("/service-accounts/legacy");
	await page.getByRole("button", { name: "Delete" }).click();
	const dialog = page.getByRole("dialog");
	await dialog.getByRole("textbox").fill("legacy");
	await dialog.getByRole("button", { name: "Delete" }).click();

	await expect(dialog.getByText("Something changed")).toBeVisible();
	await expect(dialog.getByRole("link", { name: "First relay key" })).toBeVisible();
	await expect(dialog.getByRole("textbox")).toHaveValue("");
	await dialog.getByRole("textbox").fill("legacy");
	await dialog.getByRole("button", { name: "Delete" }).click();

	await expect(page).toHaveURL(/\/service-accounts$/);
	expect(applied).toEqual([{ fingerprint: "sha256:first" }, { fingerprint: "sha256:second" }]);
});
