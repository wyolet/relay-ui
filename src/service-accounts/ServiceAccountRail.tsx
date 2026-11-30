import type { ServiceAccount } from "@/api/types/serviceAccount";
import { OwnerSection } from "@/projects/OwnerSection";
import { MembersSection } from "@/role-bindings/MembersSection";
import { useServiceAccountRail } from "@/service-accounts/useServiceAccountRail";
import { RailRows } from "@/shared/RailRows";

/** Who owns the service account and who works beside it, then what it acts with. */
export function ServiceAccountRail({ sa }: { sa: ServiceAccount }) {
	const rail = useServiceAccountRail(sa);
	return (
		<>
			<OwnerSection owner={rail.owner} />
			{rail.memberScope && (
				<MembersSection members={rail.members} scope={rail.memberScope} />
			)}
			<RailRows
				title="Keys"
				kind="key"
				rows={rail.keys}
				empty="No keys issued to it yet."
			/>
			<RailRows
				title="Accounts"
				kind="account"
				rows={rail.accounts}
				empty="It acts in no account yet."
			/>
		</>
	);
}
