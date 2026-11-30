import { useQuery } from "@tanstack/react-query";
import { heldAccountLine } from "@/accounts/accountView";
import { accountListQuery } from "@/api/hooks/accounts";
import { useKeysForPrincipals } from "@/api/hooks/keys";
import type { ServiceAccount } from "@/api/types/serviceAccount";
import { displayLabel } from "@/lib/displayLabel";
import { keyStateLine } from "@/lib/keyLines";
import { serviceAccountOwner } from "@/lib/serviceAccountScope";
import { useOwnerRow } from "@/projects/useOwnerRow";
import { useScopeMembers } from "@/role-bindings/useScopeMembers";
import type { RailRow } from "@/shared/RailRows";

/**
 * What the service account's rail shows: its owner, the members of the team
 * or project that owns it, the keys issued to it and the accounts it acts in.
 * A list still loading is undefined.
 */
export function useServiceAccountRail(sa: ServiceAccount) {
	const id = sa.metadata.id ?? "";
	const ownerRef = serviceAccountOwner(sa);
	const owner = useOwnerRow(ownerRef);
	const memberScope =
		ownerRef?.kind === "team" || ownerRef?.kind === "project"
			? { kind: ownerRef.kind, id: ownerRef.id }
			: undefined;
	const members = useScopeMembers(memberScope);
	const keys = useKeysForPrincipals(id ? [id] : []);
	const accounts = useQuery({
		...accountListQuery({ holder_id: [id] }),
		enabled: id.length > 0,
	});
	const now = Date.now();
	return {
		owner,
		members,
		memberScope: memberScope?.kind,
		keys: keys.data?.items?.map(
			(k): RailRow => ({
				id: k.metadata.id ?? k.metadata.name,
				name: k.metadata.name,
				label: displayLabel(k.metadata),
				line: keyStateLine(k, now),
			}),
		),
		accounts: accounts.data?.items?.map(
			(a): RailRow => ({
				id: a.metadata.id ?? a.metadata.name,
				name: a.metadata.name,
				label: displayLabel(a.metadata),
				line: heldAccountLine(a),
			}),
		),
	};
}
