import type { RoleBinding } from "@/api/types/roleBinding";
import {
	findSubject,
	type SubjectDirectory,
} from "@/role-bindings/subjectDirectory";

/** A user, group or service account granted roles at a scope, once. */
export interface ScopeMember {
	kind: "user" | "group" | "serviceaccount";
	/** The subject's id, a group's name when it names none. */
	id: string;
	/** The slug its page is found by, a user's id; undefined while the caller can't look it up. */
	name: string | undefined;
	label: string;
	/** Role display names, each once, in binding order; one held at the scope above reads "Admin in Platform". */
	roles: string[];
}

/** The bindings at one scope; `via` names the scope above that they reach down from. */
export interface ScopeGrants {
	bindings: readonly RoleBinding[];
	via?: string;
}

const KIND_ORDER: Record<ScopeMember["kind"], number> = {
	user: 0,
	group: 1,
	serviceaccount: 2,
};

/**
 * Each subject of the enabled bindings once, with every role it holds at the
 * scope or above it: users, then groups, then service accounts, each by name.
 */
export function scopeMembers(
	grants: readonly ScopeGrants[],
	roleLabels: ReadonlyMap<string, string>,
	dir: SubjectDirectory,
): ScopeMember[] {
	const members = new Map<string, ScopeMember>();
	for (const { bindings, via } of grants)
		for (const b of bindings) {
			if (b.spec.enabled === false) continue;
			const roleName =
				roleLabels.get(b.spec.roleId) ?? `${b.spec.roleId.slice(0, 6)}…`;
			const role = via === undefined ? roleName : `${roleName} in ${via}`;
			for (const s of b.spec.subjects ?? []) {
				const id = s.id ?? s.name ?? "";
				const key = `${s.kind}:${id}`;
				const seen = members.get(key);
				if (seen) {
					if (!seen.roles.includes(role)) seen.roles.push(role);
					continue;
				}
				const row = findSubject(s, dir);
				members.set(key, {
					kind: s.kind,
					id,
					name: s.kind === "user" ? row?.id : row?.name,
					label: row?.label ?? s.name ?? `${id.slice(0, 6)}…`,
					roles: [role],
				});
			}
		}
	return [...members.values()].sort(
		(a, b) =>
			KIND_ORDER[a.kind] - KIND_ORDER[b.kind] || a.label.localeCompare(b.label),
	);
}
