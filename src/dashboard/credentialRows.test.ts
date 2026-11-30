import { describe, expect, it } from "bun:test";
import {
	type CredentialKey,
	credentialHostRows,
	credentialStatus,
} from "@/dashboard/credentialRows";
import type { KeyHealthView } from "@/host-keys/keyHealth";

const HEALTHY: KeyHealthView = {
	label: "Healthy",
	tone: "ok",
	detail: undefined,
};
const FAILING: KeyHealthView = {
	label: "Failing",
	tone: "alert",
	detail: "401",
};
const COOLING: KeyHealthView = {
	label: "Cooling down",
	tone: "warn",
	detail: undefined,
};
const CHECKING: KeyHealthView = {
	label: "Checking",
	tone: "muted",
	detail: undefined,
};

const key = (
	hostId: string,
	health: KeyHealthView,
	enabled = true,
): CredentialKey => ({ hostId, health, enabled });

describe("credentialStatus", () => {
	it("counts healthy credentials", () => {
		expect(credentialStatus([key("h", HEALTHY), key("h", HEALTHY)])).toEqual({
			text: "2 healthy",
			tone: "ok",
		});
	});

	it("names the worst state and how many are in it", () => {
		expect(
			credentialStatus([
				key("h", HEALTHY),
				key("h", COOLING),
				key("h", FAILING),
				key("h", FAILING),
			]),
		).toEqual({ text: "2 failing", tone: "alert" });
	});

	it("waits while a credential is still checked", () => {
		expect(credentialStatus([key("h", HEALTHY), key("h", CHECKING)])).toEqual({
			text: "Checking",
			tone: "muted",
		});
	});

	it("leaves disabled credentials out", () => {
		expect(credentialStatus([key("h", FAILING, false)])).toEqual({
			text: "Off",
			tone: "muted",
		});
	});
});

describe("credentialHostRows", () => {
	const hosts = [
		{ id: "h1", name: "openai", label: "OpenAI" },
		{ id: "h2", name: "anthropic", label: "Anthropic" },
		{ id: "h3", name: "groq", label: "Groq" },
	];

	it("lists hosts holding a credential, by spend", () => {
		const rows = credentialHostRows(
			[key("h1", HEALTHY), key("h2", FAILING)],
			hosts,
			[
				{
					key: "h2",
					requests: 3,
					cost: { usd: 4, unpricedEvents: 0, unpricedShare: 0 },
					lastSeen: "",
				},
			],
		);
		expect(rows.map((r) => [r.label, r.status.text])).toEqual([
			["Anthropic", "1 failing"],
			["OpenAI", "1 healthy"],
		]);
		expect(rows[1]?.usage).toBeUndefined();
	});
});
