import { describe, expect, it } from "vitest";
import { parseLaunchAt } from "@/lib/constants";
import { DAY_MS, formatLaunchLocal, launchPhase, launchText } from "@/lib/launch";
import { DATA_STATUS, STATE_LABEL, gameDataState } from "@/data/dataStatus";
import { restLabel } from "@/components/home/DataStatusList";
import dataVersion from "../../../packages/data/generated/version.json";
import { engineTreeText } from "@poe2/core";

const LAUNCH = Date.parse("2026-12-11T19:00:00Z");

describe("launch time in the viewer's zone", () => {
  it("19:00 UTC is 1:00 PM in Regina and 12:00 PM in Denver (MST)", () => {
    expect(formatLaunchLocal(LAUNCH, "America/Regina")).toBe("Fri, Dec 11, 1:00 PM");
    expect(formatLaunchLocal(LAUNCH, "America/Denver")).toBe("Fri, Dec 11, 12:00 PM");
  });
  // Alberta left clock changes for UTC-6 year-round on 2026-11-01 (alberta.ca), so Calgary and Edmonton read
  // 1:00 PM, like Regina. Older tzdata still says MST (12:00 PM), so accept either rather than pin the runtime's database.
  it("Calgary/Edmonton read 1:00 PM on current tzdata (12:00 PM on pre-2026 tzdata)", () => {
    expect(["Fri, Dec 11, 1:00 PM", "Fri, Dec 11, 12:00 PM"]).toContain(formatLaunchLocal(LAUNCH, "America/Edmonton"));
  });
  it("carries the UTC time, and falls back to UTC-only without a zone", () => {
    expect(launchText(LAUNCH, "America/Regina")).toBe("Conquerors of Wraeclast starts Fri, Dec 11, 1:00 PM your time (19:00 UTC)");
    expect(launchText(LAUNCH)).toBe("Conquerors of Wraeclast starts Fri, Dec 11, 7:00 PM UTC");
  });
  it("rolls over the date for zones ahead of UTC", () => {
    expect(formatLaunchLocal(LAUNCH, "Pacific/Auckland")).toBe("Sat, Dec 12, 8:00 AM");
  });
});

describe("launch phase", () => {
  it("is before, live for 7 days, then hidden", () => {
    expect(launchPhase(LAUNCH - 1, LAUNCH)).toBe("before");
    expect(launchPhase(LAUNCH, LAUNCH)).toBe("live");
    expect(launchPhase(LAUNCH + 7 * DAY_MS - 1, LAUNCH)).toBe("live");
    expect(launchPhase(LAUNCH + 7 * DAY_MS, LAUNCH)).toBe("hidden");
  });
});

describe("NEXT_PUBLIC_LAUNCH_AT parsing", () => {
  it("accepts an instant with an explicit zone", () => {
    expect(parseLaunchAt("2026-12-11T19:00:00Z")).toBe(LAUNCH);
    expect(parseLaunchAt(" 2026-12-11T12:00:00-07:00 ")).toBe(LAUNCH);
  });
  it("is null when unset, bare local, or garbage", () => {
    expect(parseLaunchAt(undefined)).toBeNull();
    expect(parseLaunchAt("")).toBeNull();
    expect(parseLaunchAt("2026-12-11T19:00:00")).toBeNull();
    expect(parseLaunchAt("soon")).toBeNull();
    expect(parseLaunchAt("2026-13-45T99:00:00Z")).toBeNull();
  });
});

describe("day-one status list", () => {
  // F1: the game-data and paste-import rows follow version.json, so they can't keep saying "pending" after the data lands.
  it("game data is ready when the shipped tree is on the live patch's line, pending otherwise", () => {
    expect(gameDataState({ treeVersion: "1_0" }, "1.0.0")).toBe("ready");
    expect(gameDataState({ treeVersion: "1_0" }, "1.0.2b")).toBe("ready");
    expect(gameDataState({ treeVersion: "0_5" }, "1.0.0")).toBe("pending");
    expect(gameDataState({ treeVersion: "1_0" }, "1.1.0")).toBe("pending");
    expect(gameDataState({}, "1.0.0")).toBe("pending");
  });

  it("the shipped rows match version.json", () => {
    const state = gameDataState(dataVersion, dataVersion.gameVersion);
    const data = DATA_STATUS.find((r) => r.id === "game-data")!;
    const paste = DATA_STATUS.find((r) => r.id === "paste-import")!;
    expect(data.state).toBe(state);
    expect(paste.state).toBe(state === "ready" ? "ready" : "limited");
    if (state === "ready") {
      expect(data.note).toContain(dataVersion.pobVersion);
      expect(data.note).toContain(dataVersion.extractedAt);
    }
  });

  it("the phone summary names only states that are in the list", () => {
    expect(restLabel([{ state: "reference" }, { state: "draft" }, { state: "ready" }] as never)).toBe("0.5 reference or draft");
    expect(restLabel([{ state: "limited" }, { state: "pending" }, { state: "draft" }] as never)).toBe("limited, pending or draft");
  });

  it("has unique ids, a label for every state, and a source on every row", () => {
    expect(new Set(DATA_STATUS.map((r) => r.id)).size).toBe(DATA_STATUS.length);
    for (const r of DATA_STATUS) {
      expect(STATE_LABEL[r.state]).toBeTruthy();
      expect(r.source.asOfPatch).toBeTruthy();
    }
  });
});

describe("engine tree notice", () => {
  it("names both trees and calls an older league's tree older, not newer", () => {
    const t = engineTreeText("PassiveTree-0.5", "PassiveTree-1.0@3d6df1a");
    expect(t).toContain("older passive tree (PassiveTree-0.5)");
    expect(t).toContain("PassiveTree-1.0)");
    expect(t).not.toContain("newer");
  });
  it("calls a newer tree newer", () => {
    expect(engineTreeText("PassiveTree-1.1", "PassiveTree-1.0")).toContain("newer passive tree");
  });
});
