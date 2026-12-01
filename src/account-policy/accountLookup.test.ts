import { describe, expect, it } from "bun:test";
import { accountLabel } from "@/accounts/accountView";
import type { Account } from "@/api/hooks/accounts";
import type { components } from "@/api/types.gen";
import {
	defaultLane,
	heldAccounts,
	laneAccounts,
	ownAccount,
} from "./accountLookup";

type Owner = components["schemas"]["Owner"];

function account(
	id: string,
	kind: Account["spec"]["kind"],
	owner: Owner,
	extra: Partial<Account["spec"]> = {},
): Account {
	return { metadata: { id, name: id, owner }, spec: { kind, ...extra } };
}

const sa = { kind: "serviceaccount", id: "sa1" } as const;
const alice = { kind: "user", id: "u1" } as const;

const teamAcct = account("team-a", "team", { kind: "team", id: "t1" });
const projectAcct = account("project-p", "project", {
	kind: "project",
	id: "p1",
});
const saAcct = account(
	"sa-ci",
	"service",
	{ kind: "project", id: "p1" },
	{
		holder: sa,
	},
);
const personal = account(
	"user-alice",
	"personal",
	{ kind: "user", id: "u1" },
	{
		holder: alice,
	},
);
const member = account(
	"alice-team",
	"member",
	{ kind: "team", id: "t1" },
	{
		holder: alice,
	},
);
const closedMember = account(
	"alice-old",
	"member",
	{ kind: "project", id: "p2" },
	{ holder: alice, closed: true },
);
const all = [teamAcct, projectAcct, saAcct, personal, member, closedMember];

describe("accountLabel", () => {
	it("prefixes the kind", () => {
		expect(accountLabel(saAcct)).toBe("Service · sa-ci");
	});
});

describe("held accounts", () => {
	it("matches the holder and skips closed accounts", () => {
		expect(heldAccounts(all, alice)).toEqual([personal, member]);
		expect(heldAccounts(all, sa)).toEqual([saAcct]);
	});

	it("defaults a lane to the service or personal account", () => {
		expect(defaultLane(all, sa)).toBe(saAcct);
		expect(defaultLane(all, alice)).toBe(personal);
		expect(defaultLane([member], alice)).toBeUndefined();
	});
});

describe("ownAccount", () => {
	it("finds teams and projects by kind and owner", () => {
		expect(ownAccount(all, { kind: "team", id: "t1" })).toBe(teamAcct);
		expect(ownAccount(all, { kind: "project", id: "p1" })).toBe(projectAcct);
		expect(ownAccount(all, { kind: "project", id: "p2" })).toBeUndefined();
	});

	it("finds a service account's by holder", () => {
		expect(ownAccount(all, { kind: "serviceaccount", id: "sa1" })).toBe(saAcct);
	});
});

describe("laneAccounts", () => {
	const ownProvider = account("openai-alice", "provider", {
		kind: "user",
		id: "u1",
	});
	const teamProvider = account("openai-team", "provider", {
		kind: "team",
		id: "t1",
	});
	const all = [personal, saAcct, ownProvider, teamProvider];

	it("adds the provider accounts a user owns to the ones it holds", () => {
		expect(laneAccounts(all, alice).map((a) => a.metadata.id)).toEqual([
			"user-alice",
			"openai-alice",
		]);
	});

	it("gives a service account no provider accounts", () => {
		expect(laneAccounts(all, sa).map((a) => a.metadata.id)).toEqual(["sa-ci"]);
	});
});
