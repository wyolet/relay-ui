import type { Key } from "@/api/types/key";
import type { ServiceAccount } from "@/api/types/serviceAccount";
import { displayLabel } from "@/lib/displayLabel";
import type { RailRow } from "@/shared/RailRows";

/** Service accounts as rail rows, each with how many of `keys` are issued to it, or "Disabled". */
export function serviceAccountRailRows(
	sas: readonly ServiceAccount[],
	keys: readonly Key[],
): RailRow[] {
	const counts = new Map<string, number>();
	for (const k of keys)
		counts.set(k.spec.principal.id, (counts.get(k.spec.principal.id) ?? 0) + 1);
	return sas.map((sa) => {
		const id = sa.metadata.id ?? sa.metadata.name;
		const n = counts.get(id) ?? 0;
		return {
			id,
			name: sa.metadata.name,
			label: displayLabel(sa.metadata),
			line:
				sa.spec.enabled === false
					? "Disabled"
					: n === 0
						? "No keys"
						: `${n} key${n === 1 ? "" : "s"}`,
		};
	});
}
