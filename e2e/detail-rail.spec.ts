import { expect, test } from "@playwright/test";
import { EMPTY_GRAPH, mockApi } from "./fixtures/mockApi";

const binding = (
	name: string,
	roleId: string,
	scope: { kind: string; id: string },
	subjects: { kind: string; id?: string; name?: string }[],
) => ({ metadata: { id: name, name }, spec: { roleId, scope, subjects } });

const BINDINGS = [
	binding("platform-admins", "r-admin", { kind: "team", id: "t1" }, [
		{ kind: "user", id: "u1" },
		{ kind: "group", name: "ops" },
	]),
	binding("crawler-viewers", "r-view", { kind: "project", id: "p1" }, [
		{ kind: "user", id: "u1" },
		{ kind: "user", id: "u2" },
	]),
];

const list = (items: unknown[]) => ({ json: { items, total: items.length } });

test("a service account's rail names its owner, the members with their roles, its keys and accounts", async ({ page }) => {
	await mockApi(page, {
		...EMPTY_GRAPH,
		roles: ["admin"],
		serviceAccounts: [
			{
				metadata: {
					id: "sa-1",
					name: "indexer",
					displayName: "Indexer",
					owner: { kind: "project", id: "p1" },
				},
				spec: { enabled: true, projectId: "p1" },
			},
		],
		keys: [
			{
				metadata: { id: "k1", name: "indexer-key", displayName: "Indexer key" },
				spec: { principal: { kind: "serviceaccount", id: "sa-1" }, keyHash: "h" },
			},
		],
		accounts: [
			{
				metadata: { id: "a1", name: "indexer", displayName: "Indexer" },
				spec: { kind: "service", holder: { kind: "serviceaccount", id: "sa-1" } },
			},
			{
				metadata: { id: "a2", name: "openai-shared", displayName: "OpenAI" },
				spec: {
					kind: "provider",
					sourceAccountId: "a0",
					sharedBy: { kind: "team", id: "t1", name: "platform" },
				},
			},
		],
	});
	await page.route("**/api/projects", (r) =>
		r.fulfill(list([{ metadata: { id: "p1", name: "crawler", displayName: "Crawler" }, spec: { teamId: "t1" } }])),
	);
	await page.route("**/api/teams", (r) =>
		r.fulfill(list([{ metadata: { id: "t1", name: "platform", displayName: "Platform" }, spec: {} }])),
	);
	await page.route("**/api/roles", (r) =>
		r.fulfill(
			list([
				{ metadata: { id: "r-admin", name: "admin", displayName: "Admin" }, spec: {} },
				{ metadata: { id: "r-view", name: "viewer", displayName: "Viewer" }, spec: {} },
			]),
		),
	);
	await page.route("**/api/users", (r) =>
		r.fulfill(list([
			{ id: "u1", username: "zoe" },
			{ id: "u2", username: "ann" },
		])),
	);
	await page.route("**/api/groups", (r) =>
		r.fulfill(list([{ metadata: { id: "g1", name: "ops", displayName: "Ops" }, spec: {} }])),
	);
	await page.route("**/api/role-bindings?**", (r) => {
		const ids = new URL(r.request().url()).searchParams.getAll("scope_id");
		return r.fulfill(list(BINDINGS.filter((b) => ids.includes(b.spec.scope.id))));
	});

	await page.goto("/service-accounts/indexer");
	const rail = page.getByRole("complementary");

	await expect(rail.getByRole("link", { name: "Crawler" })).toHaveAttribute("href", /\/projects\/crawler$/);
	await expect(rail.getByText("Project", { exact: true })).toBeVisible();

	const members = rail.getByRole("listitem").filter({ has: page.getByRole("link", { name: "zoe" }) });
	await expect(members).toContainText("Viewer, Admin in Platform");
	await expect(rail.getByRole("listitem").filter({ hasText: "ann" })).toContainText("Viewer");
	await expect(rail.getByRole("listitem").filter({ hasText: "Ops" })).toContainText("Admin in Platform");

	await expect(rail.getByRole("link", { name: "Indexer key" })).toHaveAttribute("href", /\/keys\/indexer-key$/);
	await expect(rail.getByText("Never expires")).toBeVisible();
	await expect(rail.getByText("Own account")).toBeVisible();
	await expect(rail.getByText("Shared by platform")).toBeVisible();
	await page.screenshot({ path: "e2e/__shots__/detail-rail.png", fullPage: true });
});
