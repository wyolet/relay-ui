import { useForm } from "@tanstack/react-form";
import { useQuery } from "@tanstack/react-query";
import { useStore } from "@tanstack/react-store";
import { useState } from "react";
import { z } from "zod";
import { accountPolicyOptions } from "@/account-policy/accountLookup";
import { attachErrorMessage } from "@/account-policy/attachPolicy";
import { useAuth } from "@/api/auth";
import { type Account, useSetAccountPolicy } from "@/api/hooks/accounts";
import {
	policiesListQueryOptions,
	useUsablePolicies,
} from "@/api/hooks/policies";
import { useSaveErrorToast } from "@/hooks/useSaveErrorToast";
import { displayLabel } from "@/lib/displayLabel";
import { shownError, zodFieldValidator } from "@/lib/formErrors";
import { ownerUsableBy } from "@/lib/workContext";
import { toast } from "@/shared/Toast";

interface AttachPolicyValues {
	policyId: string;
}

const schema = z.object({
	policyId: z.string().min(1, "Pick a policy."),
});

/** Attaches a policy to the entity's account, or changes the one it has. */
export function useAttachPolicyForm({
	entityLabel,
	account,
	onSaved,
}: {
	entityLabel: string;
	account: Account;
	onSaved: () => void;
}) {
	const { userId } = useAuth();
	const accountId = account.metadata.id ?? "";
	const currentPolicyId = account.spec.policyId ?? "";
	const policies = useQuery(policiesListQueryOptions);
	const usablePolicies = useUsablePolicies(
		ownerUsableBy(account.metadata.owner, userId),
	);
	const setAccountPolicy = useSetAccountPolicy();
	const toastSaveError = useSaveErrorToast();
	const [serverError, setServerError] = useState<string>();

	const runValidation = zodFieldValidator<AttachPolicyValues>(schema);
	const form = useForm({
		defaultValues: { policyId: currentPolicyId },
		validators: { onSubmit: runValidation, onChange: runValidation },
		onSubmit: async ({ value }) => {
			setServerError(undefined);
			if (currentPolicyId === value.policyId) {
				onSaved();
				return;
			}
			try {
				await setAccountPolicy.mutateAsync({
					accountRef: accountId,
					policyId: value.policyId,
				});
				const picked = (policies.data?.items ?? []).find(
					(p) => p.metadata.id === value.policyId,
				);
				const name = picked
					? `policy "${displayLabel(picked.metadata)}"`
					: "the policy";
				toast("success", `Attached ${name} to ${entityLabel}.`);
				onSaved();
			} catch (err) {
				const inline = attachErrorMessage(err);
				if (inline) {
					setServerError(inline);
					return;
				}
				toastSaveError(err, "Failed to attach the policy.");
			}
		},
	});

	const values = useStore(form.store, (s) => s.values);
	const fieldError = useStore(form.store, (s) =>
		shownError(s.fieldMeta?.policyId, s.submissionAttempts),
	);
	const isSubmitting = useStore(form.store, (s) => s.isSubmitting);
	const options = accountPolicyOptions(
		usablePolicies.items,
		policies.data?.items ?? [],
		values.policyId,
	);

	function setPolicy(policyId: string) {
		setServerError(undefined);
		form.setFieldValue("policyId", policyId);
	}

	return {
		form,
		values,
		options,
		policyError: fieldError ?? serverError,
		isSubmitting,
		setPolicy,
	};
}
