import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import {
  BUMPS,
  type Bump,
  missingSecrets,
  nextVersion,
  parseCommits,
  releaseTagError,
  STORE_ENVIRONMENT,
  STORE_SECRETS,
} from "./release";

const USAGE = "usage: bun scripts/release-cli.ts <compute | version <bump> | check-secrets>";

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function run(command: string, args: string[]): string {
  const { status, stdout, stderr } = spawnSync(command, args, { encoding: "utf8" });
  if (status !== 0) {
    fail(`${command} ${args.join(" ")} failed: ${stderr.trim()}`);
  }
  return stdout.trim();
}

const isBump = (value: string | undefined): value is Bump => BUMPS.some((bump) => bump === value);

/** Prints the next release's versions, commits, and missing store secrets, read from origin/main. */
function compute(): void {
  run("git", ["fetch", "--quiet", "--tags", "origin", "main"]);
  const { version } = JSON.parse(run("git", ["show", "origin/main:package.json"])) as {
    version: string;
  };

  const described = spawnSync(
    "git",
    ["describe", "--tags", "--abbrev=0", "--match", "v*", "origin/main"],
    { encoding: "utf8" },
  );
  const previousTag = described.status === 0 ? described.stdout.trim() : null;
  const error = releaseTagError(previousTag, version);
  if (error !== null) {
    fail(error);
  }

  const secrets = run("gh", [
    "secret",
    "list",
    "--env",
    STORE_ENVIRONMENT,
    "--json",
    "name",
    "-q",
    ".[].name",
  ]);
  console.log(
    JSON.stringify(
      {
        currentVersion: version,
        next: Object.fromEntries(BUMPS.map((bump) => [bump, nextVersion(version, bump)])),
        previousTag,
        mainSha: run("git", ["rev-parse", "origin/main"]),
        repoSlug: run("gh", ["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"]),
        commits: parseCommits(
          run("git", ["log", "--format=%H%x09%s", `${previousTag}..origin/main`]),
        ),
        missingSecrets: missingSecrets(new Set(secrets.split("\n").filter(Boolean))),
      },
      null,
      2,
    ),
  );
}

/** Bumps package.json's version in place and prints the new one. */
function version(bump: Bump): void {
  const text = readFileSync("package.json", "utf8");
  const { version: current } = JSON.parse(text) as { version: string };
  const next = nextVersion(current, bump);
  writeFileSync("package.json", text.replace(`"version": "${current}"`, `"version": "${next}"`));
  console.log(next);
}

function checkSecrets(): void {
  const missing = missingSecrets(new Set(STORE_SECRETS.filter((name) => process.env[name])));
  if (missing.length > 0) {
    fail(`missing store secrets in the ${STORE_ENVIRONMENT} environment: ${missing.join(", ")}`);
  }
}

const [command, arg] = process.argv.slice(2);
switch (command) {
  case "compute":
    compute();
    break;
  case "version":
    if (!isBump(arg)) fail(`version takes one of ${BUMPS.join(", ")}\n${USAGE}`);
    version(arg);
    break;
  case "check-secrets":
    checkSecrets();
    break;
  default:
    fail(USAGE);
}
