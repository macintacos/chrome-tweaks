export const BUMPS = ["patch", "minor", "major"] as const;

export type Bump = (typeof BUMPS)[number];

/** `current` bumped by `bump`. Throws unless `current` is a plain X.Y.Z, the only shape a release uses. */
export function nextVersion(current: string, bump: Bump): string {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(current);
  if (match === null) {
    throw new Error(`cannot bump ${JSON.stringify(current)}: expected X.Y.Z`);
  }

  const [major, minor, patch] = match.slice(1).map(Number) as [number, number, number];
  switch (bump) {
    case "major":
      return `${major + 1}.0.0`;
    case "minor":
      return `${major}.${minor + 1}.0`;
    case "patch":
      return `${major}.${minor}.${patch + 1}`;
  }
}

export interface Commit {
  sha: string;
  subject: string;
  pr: number | null;
}

/** Commits from `git log --format=%H%x09%s` output, in the order given. */
export function parseCommits(log: string): Commit[] {
  return log
    .split("\n")
    .filter((line) => line !== "")
    .map((line) => {
      const [sha = "", subject = ""] = line.split("\t", 2);
      const match = /\(#(\d+)\)$/.exec(subject);
      return { sha, subject, pr: match ? Number(match[1]) : null };
    });
}

/** Why `previousTag` can't anchor a release of `currentVersion`, or null when it can. */
export function releaseTagError(previousTag: string | null, currentVersion: string): string | null {
  if (previousTag === null) {
    return "no v* tag is reachable from origin/main; tag the last release first";
  }
  if (previousTag !== `v${currentVersion}`) {
    return `latest tag ${previousTag} does not match origin/main's version; expected v${currentVersion}`;
  }
  return null;
}

/** The release job's environment; release.yml names it in `environment:`. */
export const STORE_ENVIRONMENT = "chrome-web-store";

/** The store secrets; release.yml's "Check the store secrets" step must pass each one in `env:`. */
export const STORE_SECRETS = [
  "CHROME_EXTENSION_ID",
  "CHROME_PUBLISHER_ID",
  "CHROME_SERVICE_ACCOUNT_CLIENT_EMAIL",
  "CHROME_SERVICE_ACCOUNT_PRIVATE_KEY",
] as const;

/** The store secrets absent from `present`, in `STORE_SECRETS` order. */
export function missingSecrets(present: ReadonlySet<string>): string[] {
  return STORE_SECRETS.filter((name) => !present.has(name));
}
