import { ApiError } from "@/api/types/errors";

/**
 * The refusals the dialog shows by its picker: the account's scope may not
 * use the policy. Undefined leaves the error to a toast.
 */
export function attachErrorMessage(err: unknown): string | undefined {
	if (err instanceof ApiError && (err.status === 400 || err.status === 422))
		return err.body.message;
	return undefined;
}

export const DETACH_DESCRIPTION =
	"Its requests then follow only the policies above it.";
