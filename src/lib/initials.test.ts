import { describe, expect, test } from "bun:test";
import { initials } from "@/lib/initials";

describe("initials", () => {
	test("take two words' first letters, else the name's first two", () => {
		expect(initials("Wyolet Relay")).toBe("WR");
		expect(initials("platform")).toBe("PL");
		expect(initials("ml-ops")).toBe("MO");
	});
});
