import { Link } from "@tanstack/react-router";
import { KeyRound } from "lucide-react";
import { KEY_HEALTH_TONE_CLASS } from "@/host-keys/keyHealth";
import { BLOCK_ACTION, Block } from "./Block";
import { useCredentialsBlock } from "./useCredentialsBlock";

/** Provider credentials by host, their health and the period's spend, with Bring your own key. */
export function CredentialsBlock() {
	const { rows, more, period } = useCredentialsBlock();
	return (
		<Block
			title="Credentials"
			meta={`${period}, by spend`}
			action={
				<Link to="/host-keys/byok" className={BLOCK_ACTION}>
					<KeyRound data-icon="inline-start" className="size-3.5" />
					Bring your own key
				</Link>
			}
			empty="No provider credentials in this workspace. Bring your own key stores one and makes it usable."
			lines={rows.map((r) => ({
				id: r.id,
				name: (
					<Link
						to="/hosts/$name"
						params={{ name: r.name }}
						className="truncate hover:underline"
						title={r.label}
					>
						{r.label}
					</Link>
				),
				detail: (
					<span className={KEY_HEALTH_TONE_CLASS[r.status.tone]}>
						{r.status.text}
					</span>
				),
				value: r.spend,
			}))}
			foot={
				<Link
					to="/keys"
					search={{ tab: "accounts" }}
					className="hover:text-foreground"
				>
					{more > 0 ? `${more} more in Credentials →` : "Open Credentials →"}
				</Link>
			}
		/>
	);
}
