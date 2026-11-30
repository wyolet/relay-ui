import type { HostKey } from "@/api/types/hostkey";
import { displayLabel } from "@/lib/displayLabel";
import { useConfirmedDelete } from "@/shared/useConfirmedDelete";

/** The typed-confirm credential delete. */
export function useHostKeyDelete({ onDeleted }: { onDeleted?: () => void }) {
	const del = useConfirmedDelete("host-keys", {
		noun: "credential",
		onDeleted,
	});

	function request(hk: HostKey) {
		del.request({
			id: hk.metadata.id ?? "",
			name: hk.metadata.name,
			label: displayLabel(hk.metadata),
		});
	}

	return { del, request };
}
