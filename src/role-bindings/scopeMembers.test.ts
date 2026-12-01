import { describe, expect, it } from "bun:test";
import type { RoleBinding } from "@/api/types/roleBinding";
import { scopeMembers } from "@/role-bindings/scopeMembers";
import type { SubjectDirectory } from "@/role-bindings/subjectDirectory";

const dir: SubjectDirectory = {
	users: [
		{ id: "u1", name: "zoe", label: "zoe" },
		{ id: "u2", name: "ann", label: "ann" },
	],
	groups: [{ id: "g1", name: "ops", label: "Ops" }],
	serviceAccounts: [{ id: "s1", name: "indexer", label: "Indexer" }],
};

const roles = new Map([
	["r-admin", "Admin"],
	["r-view", "Viewer"],
]);

function binding(
	roleId: string,
	subjects: RoleBinding["spec"]["subjects"],
	enabled?: boolean,
): RoleBinding {
	return {
		metadata: { name: roleId },
		spec: { roleId, scope: { kind: "team", id: "t1" }, subjects, enabled },
	};
}

describe("scopeMembers", () => {
	it("lists each subject once with every role, users first, by name", () => {
		const members = scopeMembers(
			[
				{
					bindings: [
						binding("r-view", [
							{ kind: "serviceaccount", id: "s1" },
							{ kind: "user", id: "u1" },
							{ kind: "group", name: "ops" },
						]),
						binding("r-admin", [
							{ kind: "user", id: "u1" },
							{ kind: "user", id: "u2" },
						]),
					],
				},
			],
			roles,
			dir,
		);
		expect(
			members.map((m) => [m.kind, m.label, m.name, m.roles.join(", ")]),
		).toEqual([
			["user", "ann", "u2", "Admin"],
			["user", "zoe", "u1", "Viewer, Admin"],
			["group", "Ops", "ops", "Viewer"],
			["serviceaccount", "Indexer", "indexer", "Viewer"],
		]);
	});

	it("skips suspended bindings and keeps unknown subjects by short id", () => {
		const members = scopeMembers(
			[
				{
					bindings: [
						binding("r-admin", [{ kind: "user", id: "u1" }], false),
						binding("r-gone", [{ kind: "user", id: "0193abcdef" }]),
					],
				},
			],
			roles,
			dir,
		);
		expect(members).toEqual([
			{
				kind: "user",
				id: "0193abcdef",
				name: undefined,
				label: "0193ab…",
				roles: ["r-gone…"],
			},
		]);
	});

	it("adds the roles held at the scope above, named by it", () => {
		const members = scopeMembers(
			[
				{ bindings: [binding("r-view", [{ kind: "user", id: "u1" }])] },
				{
					bindings: [
						binding("r-admin", [
							{ kind: "user", id: "u1" },
							{ kind: "group", name: "ops" },
						]),
					],
					via: "Platform",
				},
			],
			roles,
			dir,
		);
		expect(members.map((m) => [m.label, m.roles.join(", ")])).toEqual([
			["zoe", "Viewer, Admin in Platform"],
			["Ops", "Admin in Platform"],
		]);
	});
});
