import { describe, expect, it } from "vitest";
import {
  missingSecrets,
  nextVersion,
  parseCommits,
  releaseTagError,
  STORE_SECRETS,
} from "./release";

describe("nextVersion", () => {
  it("bumps each part and resets the parts below it", () => {
    expect(nextVersion("1.2.3", "patch")).toBe("1.2.4");
    expect(nextVersion("1.2.3", "minor")).toBe("1.3.0");
    expect(nextVersion("1.2.3", "major")).toBe("2.0.0");
  });

  it("rejects a version Chrome's manifest can't carry as X.Y.Z", () => {
    expect(() => nextVersion("1.2.3-beta.1", "patch")).toThrow("1.2.3-beta.1");
    expect(() => nextVersion("1.2", "patch")).toThrow();
  });
});

describe("parseCommits", () => {
  it("reads a squash-merge's PR number and leaves direct commits without one", () => {
    const log = "aaa\tfeat: add Copy Link (#12)\nbbb\tfix: handle (#3) in a subject\n";
    expect(parseCommits(log)).toEqual([
      { sha: "aaa", subject: "feat: add Copy Link (#12)", pr: 12 },
      { sha: "bbb", subject: "fix: handle (#3) in a subject", pr: null },
    ]);
  });

  it("returns no commits for empty output", () => {
    expect(parseCommits("")).toEqual([]);
  });
});

describe("releaseTagError", () => {
  it("accepts the tag of the current version", () => {
    expect(releaseTagError("v0.1.0", "0.1.0")).toBeNull();
  });

  it("names a missing tag and a mismatched one", () => {
    expect(releaseTagError(null, "0.1.0")).toMatch(/no v\* tag/);
    expect(releaseTagError("v0.1.0", "0.2.0")).toMatch(/expected v0\.2\.0/);
  });
});

describe("missingSecrets", () => {
  it("lists the absent secrets in STORE_SECRETS order", () => {
    expect(missingSecrets(new Set(["CHROME_PUBLISHER_ID"]))).toEqual(
      STORE_SECRETS.filter((name) => name !== "CHROME_PUBLISHER_ID"),
    );
    expect(missingSecrets(new Set(STORE_SECRETS))).toEqual([]);
  });
});
