import { useState } from "react";
import { DETACH_DESCRIPTION } from "@/account-policy/attachPolicy";
import { type Account, useSetAccountPolicy } from "@/api/hooks/accounts";
import { useSaveErrorToast } from "@/hooks/useSaveErrorToast";
import { useScopeCaller } from "@/hooks/useScopeCaller";
import { administersOwner } from "@/lib/ownership";
import { confirm } from "@/shared/ConfirmDialog";
import { toast } from "@/shared/Toast";

/**
 * Who may attach, change or detach the account's policy, and the detach flow.
 * The buttons follow the caller's admin scopes; the server has the last word.
 */
export function useAccountPolicyActions({
	entityLabel,
	account,
	policyLabel,
}: {
	entityLabel: string;
	account: Account;
	policyLabel: string;
}) {
	const caller = useScopeCaller();
	const setAccountPolicy = useSetAccountPolicy();
	const toastSaveError = useSaveErrorToast();
	const [dialogOpen, setDialogOpen] = useState(false);
	const [detaching, setDetaching] = useState(false);
	const accountId = account.metadata.id ?? "";
	const hasPolicy = Boolean(account.spec.policyId);
	const canWrite = administersOwner(account.metadata.owner, caller);

	async function detach() {
		const ok = await confirm({
			title: `Detach "${policyLabel}" from ${entityLabel}?`,
			description: DETACH_DESCRIPTION,
			confirmLabel: "Detach",
			danger: true,
		});
		if (!ok) return;
		setDetaching(true);
		try {
			await setAccountPolicy.mutateAsync({
				accountRef: accountId,
				policyId: null,
			});
			toast("success", `Detached "${policyLabel}" from ${entityLabel}.`);
		} catch (err) {
			toastSaveError(err, "Failed to detach the policy.");
		} finally {
			setDetaching(false);
		}
	}

	return {
		canAttach: canWrite,
		canDetach: canWrite && hasPolicy,
		hasPolicy,
		dialogOpen,
		openDialog: () => setDialogOpen(true),
		closeDialog: () => setDialogOpen(false),
		detach,
		detaching,
	};
}
