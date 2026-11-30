import type { Page, Route } from "@playwright/test";

const isApi = (route: Route): boolean => {
	const t = route.request().resourceType();
	return t === "xhr" || t === "fetch";
};

export interface MockGraph {
	policies: unknown[];
	hostKeys: unknown[];
	hosts: unknown[];
	models: unknown[];
	rateLimits: unknown[];
	keys: unknown[];
	providers: unknown[];
	hostBindings?: unknown[];
	serviceAccounts?: unknown[];
	accounts?: unknown[];
	/** `/me/contexts`: the workspaces the caller may act in. */
	contexts?: unknown[];
	proxyMode?: { value: { enabled: boolean; allowUnauthenticated: boolean } };
	/** whoami roles; none means a signed-in non-admin. */
	roles?: string[];
	/** Answers POST /access-review from the request body; absent = 404, a
	 * relay without the endpoint. */
	accessReview?: (body: AccessReviewBody) => MockResponse;
	/** Runtime-config feature flags; absent with `pseudoKinds` = no config document. */
	features?: Record<string, boolean>;
	/** Runtime-config one-request kinds, such as "agents". */
	pseudoKinds?: string[];
	/** Runtime-config owner kinds a service account takes; absent = projects only. */
	serviceAccountOwnerKinds?: string[];
	/** whoami's state of the caller's own personal account. */
	personalAccountEffective?: { state: "on" | "off"; source: string };
	/** Relay's plan issues; `/plan-issues` applies its `about` filter. */
	planIssues?: MockPlanIssue[];
}

export interface MockPlanIssue {
	code: string;
	message: string;
	kind: string;
	id: string;
	name: string;
	field: string;
	severity: "error" | "warning";
	refs: { kind: string; id: string; name: string }[];
}

export interface AccessReviewBody {
	subject?: { kind: string; name?: string; id?: string };
	action: string;
	resource: { kind: string; name?: string; owner?: { kind: string; name?: string } };
}

export interface MockResponse {
	status?: number;
	body: unknown;
}

export const EMPTY_GRAPH: MockGraph = {
	policies: [],
	hostKeys: [],
	hosts: [],
	models: [],
	rateLimits: [],
	keys: [],
	providers: [],
	proxyMode: { value: { enabled: false, allowUnauthenticated: false } },
};

function fulfillJson(route: Route, body: unknown, status = 200): Promise<void> {
	if (!isApi(route)) return route.fallback();
	return route.fulfill({
		status,
		contentType: "application/json",
		body: JSON.stringify(body),
	});
}

/** A standalone model↔host binding, the shape `/host-bindings` lists. */
export function hostBinding(modelId: string, hostId: string, upstreamName: string) {
	return {
		metadata: { id: `hb-${modelId}-${hostId}`, name: `${upstreamName}-${hostId}` },
		spec: { modelId, hostId, upstreamName, adapter: "openai", enabled: true },
	};
}

interface Resource {
	metadata: { id?: string; name: string };
	spec?: { policyId?: string };
}

// Graph-backed collections; every other list endpoint answers empty, so a page
// gaining a new query never falls through to the dev-server proxy.
const GRAPH_COLLECTIONS: Record<
	string,
	keyof Omit<
		MockGraph,
		| "proxyMode"
		| "roles"
		| "accessReview"
		| "features"
		| "pseudoKinds"
		| "serviceAccountOwnerKinds"
		| "personalAccountEffective"
		| "planIssues"
		| "contexts"
	>
> = {
	policies: "policies",
	"host-keys": "hostKeys",
	hosts: "hosts",
	models: "models",
	"rate-limits": "rateLimits",
	keys: "keys",
	providers: "providers",
	"host-bindings": "hostBindings",
	"service-accounts": "serviceAccounts",
	accounts: "accounts",
};
const EMPTY_COLLECTIONS = new Set([
	"budgets",
	"groups",
	"pools",
	"pricings",
	"projects",
	"role-bindings",
	"roles",
	"teams",
	"users",
	"tokens",
]);

// Server-side aggregates on a policy's detail page, answered empty: no spec
// exercises these joins.
const POLICY_SUBRESOURCES: Record<string, object> = {
	hosts: { hosts: [] },
	models: { models: [], excluded: [] },
	"rate-limits": { rateLimits: [], overlaps: [], unthrottled: [] },
};

const NOT_FOUND = { error: { type: "invalid_request_error", message: "not found" } };

/**
 * Answers every control-API XHR/fetch from `graph`, keyed on the path after
 * `/api/` (query strings ignored). Document navigations fall through to the dev
 * server so the SPA HTML still loads. Specs may register narrower routes after
 * this; Playwright runs the latest matching route first.
 */
export async function mockApi(page: Page, graph: MockGraph): Promise<void> {
	const { features, pseudoKinds, serviceAccountOwnerKinds } = graph;
	if (features || pseudoKinds || serviceAccountOwnerKinds) {
		await page.route("**/*config.json", (route) =>
			fulfillJson(route, {
				features,
				pseudoKinds: pseudoKinds ?? [],
				serviceAccountOwnerKinds,
			}),
		);
	}
	await page.route("**/api/**", (route) => {
		if (!isApi(route)) return route.fallback();
		const path = new URL(route.request().url()).pathname.replace(/^.*?\/api\//, "");
		if (path === "auth/whoami") {
			// fetchWhoami treats `user_id` truthy as authenticated.
			return fulfillJson(route, {
				user_id: "test-user",
				username: "test",
				roles: graph.roles ?? [],
				personalAccountEffective: graph.personalAccountEffective,
			});
		}
		if (path === "settings/proxy-mode") {
			return fulfillJson(route, graph.proxyMode ?? EMPTY_GRAPH.proxyMode);
		}
		if (path === "settings/auth:tokens") {
			// relay's defaults: on, 1h default, 24h max (nanoseconds).
			return fulfillJson(route, {
				section: "auth:tokens",
				value: { enabled: true, defaultTTL: 3.6e12, maxTTL: 8.64e13 },
			});
		}
		if (path.startsWith("settings/governance:")) {
			return fulfillJson(route, {
				section: path.slice("settings/".length),
				value: { allowEdit: true, allowDelete: true },
			});
		}
		if (path === "access-review" && graph.accessReview) {
			const res = graph.accessReview(route.request().postDataJSON());
			return fulfillJson(route, res.body, res.status);
		}
		if (path === "version") return fulfillJson(route, { version: "test" });
		if (path === "me/contexts") return fulfillJson(route, graph.contexts ?? []);
		if (path === "catalog/graph") {
			return fulfillJson(route, { hosts: [], models: [], providers: [] });
		}
		if (path === "usage/summary") {
			return fulfillJson(route, { from: "", to: "", rows: [] });
		}
		if (path === "usage/timeseries") {
			// The relay's answer for a window without events: a zero range.
			const zero = "0001-01-01T00:00:00Z";
			return fulfillJson(route, { from: zero, to: zero, interval: "1h", rows: [] });
		}
		if (path === "plan-issues") {
			const about = new URL(route.request().url()).searchParams.getAll("about");
			const issues = (graph.planIssues ?? []).filter(
				(i) =>
					about.length === 0 ||
					[i, ...i.refs].some((o) => about.includes(`${o.kind}:${o.id}`)),
			);
			return fulfillJson(route, issues);
		}
		const [collection = "", ...rest] = path.split("/");
		const key = GRAPH_COLLECTIONS[collection];
		const items = (key ? (graph[key] ?? []) : []) as Resource[];
		if (rest[0] === "by-id" && rest[2] === "delete-plan") {
			return fulfillJson(route, emptyDeletePlan(collection, rest[1] ?? ""));
		}
		if (rest[0] === "by-id" && rest[2] === "references") {
			return fulfillJson(route, { items: [] });
		}
		if (collection === "policies" && rest.length === 2) {
			const match = items.find((i) => i.metadata.name === rest[0]);
			const policy = { id: match?.metadata.id ?? "", name: rest[0] };
			const sub = POLICY_SUBRESOURCES[rest[1] ?? ""];
			if (match && sub) return fulfillJson(route, { policy, ...sub });
		}
		if (rest.length === 0 && (key || EMPTY_COLLECTIONS.has(collection))) {
			const policyIds = new URL(route.request().url()).searchParams.getAll("policy_id");
			const listed =
				collection === "accounts" && policyIds.length > 0
					? items.filter((i) => policyIds.includes(i.spec?.policyId ?? ""))
					: items;
			return fulfillJson(route, { items: listed, total: listed.length });
		}
		if (key && rest.length === 1) {
			const match = items.find(
				(i) => i.metadata.name === rest[0] || i.metadata.id === rest[0],
			);
			return match
				? fulfillJson(route, match)
				: fulfillJson(route, NOT_FOUND, 404);
		}
		return fulfillJson(route, NOT_FOUND, 404);
	});
}

/** Relay's plan for a delete that takes nothing else and nothing blocks. */
export function emptyDeletePlan(plural: string, id: string) {
	return {
		target: { kind: plural.replace(/s$/, ""), id, name: id },
		deletes: [],
		deletesHidden: 0,
		changes: [],
		changesHidden: 0,
		blocks: [],
		blocksHidden: 0,
		implicit: 0,
		fingerprint: `sha256:${plural}-${id}`,
	};
}

/** whoami answers 401, as it does for a browser with no session. Call after
 * {@link mockApi}; the later route wins. */
export async function mockSignedOut(page: Page): Promise<void> {
	await page.route("**/api/auth/whoami", (route) =>
		fulfillJson(
			route,
			{ error: { type: "authentication_error", message: "no session" } },
			401,
		),
	);
}
