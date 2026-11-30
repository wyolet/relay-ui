import { describe, expect, it } from "bun:test";
import { teamBlockScope } from "@/dashboard/teamRows";

const teams = [
	{ metadata: { id: "t1", name: "alpha", displayName: "Team Alpha" } },
	{ metadata: { id: "t2", name: "beta" } },
];
const projects = [
	{ metadata: { id: "p1", name: "web" }, spec: { teamId: "t1" } },
	{ metadata: { id: "p2", name: "api" }, spec: { teamId: "t1" } },
	{ metadata: { id: "p3", name: "batch" }, spec: { teamId: "t2" } },
];

describe("teamBlockScope", () => {
	it("lists the organization's teams with their project counts", () => {
		const scope = teamBlockScope(
			{ kind: "organization", id: "" },
			teams,
			projects,
		);
		expect(scope?.groupBy).toBe("team_id");
		expect(scope?.items.map((i) => [i.label, i.projects])).toEqual([
			["Team Alpha", 2],
			["beta", 1],
		]);
	});

	it("lists a team workspace's own projects", () => {
		const scope = teamBlockScope({ kind: "team", id: "t1" }, teams, projects);
		expect(scope?.groupBy).toBe("project_id");
		expect(scope?.items.map((i) => i.id)).toEqual(["p1", "p2"]);
	});

	it("has nothing to list in a project or Personal workspace", () => {
		expect(teamBlockScope({ kind: "project", id: "p1" }, teams, projects)).toBe(
			null,
		);
		expect(teamBlockScope({ kind: "personal", id: "u" }, teams, projects)).toBe(
			null,
		);
	});
});
