import { AttachPolicyDialog } from "@/account-policy/AttachPolicyDialog";
import { useAccountPolicyActions } from "@/account-policy/useAccountPolicyActions";
import type { Account } from "@/api/hooks/accounts";
import { Button } from "@/components/ui/button";

/** Attach, change or detach the policy on the entity's own account. */
export function AccountPolicyActions({
	entityLabel,
	account,
	policyLabel,
}: {
	entityLabel: string;
	account: Account;
	policyLabel: string;
}) {
	const actions = useAccountPolicyActions({
		entityLabel,
		account,
		policyLabel,
	});
	if (!actions.canAttach && !actions.canDetach) return null;

	return (
		<span className="inline-flex shrink-0 items-center gap-1">
			{actions.canAttach && (
				<Button
					size="sm"
					variant={actions.hasPolicy ? "ghost" : "default"}
					onClick={actions.openDialog}
				>
					{actions.hasPolicy ? "Change" : "Attach policy"}
				</Button>
			)}
			{actions.canDetach && (
				<Button
					size="sm"
					variant="ghost"
					onClick={() => void actions.detach()}
					disabled={actions.detaching}
				>
					Detach
				</Button>
			)}
			{actions.dialogOpen && (
				<AttachPolicyDialog
					entityLabel={entityLabel}
					account={account}
					onClose={actions.closeDialog}
				/>
			)}
		</span>
	);
}
