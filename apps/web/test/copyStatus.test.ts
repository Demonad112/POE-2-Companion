import { describe, expect, it } from "vitest";
import { sharedStatus } from "../src/lib/pobLink";

describe("what Copy link says", () => {
  it("says so when a short link could not be made and the long one was used", () => {
    expect(sharedStatus({ fellBack: true, shared: false })).toBe("Short link unavailable — long link copied");
    expect(sharedStatus({ fellBack: true, shared: true })).toBe("Short link unavailable — long link shared");
  });

  it("is unchanged when the link asked for is the one used", () => {
    expect(sharedStatus({ fellBack: false, shared: false })).toBe("Link copied");
    expect(sharedStatus({ fellBack: false, shared: true })).toBe("Link shared");
  });
});
