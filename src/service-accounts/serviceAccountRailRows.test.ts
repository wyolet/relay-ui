import { describe, expect, it } from "bun:test";
import type { Key } from "@/api/types/key";
import type { ServiceAccount } from "@/api/types/serviceAccount";
import { serviceAccountRailRows } from "@/service-accounts/serviceAccountRailRows";

const sa = (id: string, enabled?: boolean): ServiceAccount => ({
	metadata: { id, name: id, displayName: id.toUpperCase() },
	spec: { enabled },
});
const key = (principal: string): Key => ({
	metadata: { name: `k-${principal}` },
	spec: { keyHash: "h", principal: { kind: "serviceaccount", id: principal } },
});

describe("serviceAccountRailRows", () => {
	it("counts each account's keys and names a disabled one", () => {
		const rows = serviceAccountRailRows(
			[sa("a"), sa("b"), sa("c"), sa("d", false)],
			[key("a"), key("a"), key("b"), key("d")],
		);
		expect(rows.map((r) => [r.label, r.line])).toEqual([
			["A", "2 keys"],
			["B", "1 key"],
			["C", "No keys"],
			["D", "Disabled"],
		]);
	});
});
