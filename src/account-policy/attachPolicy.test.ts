import { describe, expect, it } from "bun:test";
import { ApiError } from "@/api/types/errors";
import { attachErrorMessage } from "./attachPolicy";

describe("attachErrorMessage", () => {
	const type = "invalid_request_error";

	it("passes scope refusals through", () => {
		for (const status of [400, 422]) {
			const err = new ApiError(status, {
				type,
				message: "policy is not usable from project web",
			});
			expect(attachErrorMessage(err)).toBe(
				"policy is not usable from project web",
			);
		}
	});

	it("leaves other failures to a toast", () => {
		const stale = new ApiError(409, {
			type,
			code: "stale_resource_version",
			message: "changed",
		});
		expect(attachErrorMessage(stale)).toBeUndefined();
		expect(attachErrorMessage(new Error("network"))).toBeUndefined();
	});
});
