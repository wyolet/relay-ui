import { PolicySelectItems } from "@/account-policy/PolicySelectItems";
import { useAttachPolicyForm } from "@/account-policy/useAttachPolicyForm";
import type { Account } from "@/api/hooks/accounts";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import {
	Select,
	SelectContent,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";

const ERROR_ID = "attach-policy-error";

/** Picks the policy the entity's account names. */
export function AttachPolicyDialog({
	entityLabel,
	account,
	onClose,
}: {
	entityLabel: string;
	account: Account;
	onClose: () => void;
}) {
	const { form, values, options, policyError, isSubmitting, setPolicy } =
		useAttachPolicyForm({ entityLabel, account, onSaved: onClose });

	return (
		<Dialog open onOpenChange={(next) => !next && !isSubmitting && onClose()}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle>
						{account.spec.policyId ? "Change policy of" : "Attach a policy to"}{" "}
						{entityLabel}
					</DialogTitle>
					<DialogDescription>
						Requests in this account must pass the policy, on top of any policy
						above it.
					</DialogDescription>
				</DialogHeader>

				<form
					id="attach-policy"
					onSubmit={(e) => {
						e.preventDefault();
						e.stopPropagation();
						void form.handleSubmit();
					}}
					className="flex flex-col gap-1.5"
				>
					<Select
						value={values.policyId || null}
						items={options}
						onValueChange={(v) => v && setPolicy(v)}
					>
						<SelectTrigger
							className="w-full"
							aria-label="Policy"
							aria-invalid={policyError ? true : undefined}
							aria-describedby={policyError ? ERROR_ID : undefined}
						>
							<SelectValue placeholder="Pick a policy" />
						</SelectTrigger>
						<SelectContent>
							<PolicySelectItems options={options} />
						</SelectContent>
					</Select>
					{options.length === 0 && (
						<p className="text-[11px] text-muted-foreground">
							No policy this scope may use.
						</p>
					)}
					{policyError && (
						<p id={ERROR_ID} className="text-[11px] text-destructive">
							{policyError}
						</p>
					)}
				</form>

				<DialogFooter>
					<Button
						type="button"
						variant="ghost"
						onClick={onClose}
						disabled={isSubmitting}
					>
						Cancel
					</Button>
					<Button
						type="submit"
						form="attach-policy"
						variant="cta"
						disabled={isSubmitting}
					>
						{isSubmitting ? "Saving…" : "Save"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
