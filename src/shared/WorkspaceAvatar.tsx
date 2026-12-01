import type { WorkContext } from "@/lib/workContext";
import { Monogram } from "@/shared/Monogram";

/** A workspace's mark: a team or project's initials, an icon for you and the organization. */
export function WorkspaceAvatar({
	context,
	size = "md",
}: {
	context: WorkContext;
	size?: "sm" | "md";
}) {
	return (
		<Monogram kind={context.kind} name={context.displayName} size={size} />
	);
}
