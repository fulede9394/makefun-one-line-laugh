// One Line, One Laugh — make.fun entry
// A single original one-liner: a sleep tracker praising sleep the owner never got.
// The program writes exactly that one line to entry.txt and verifies it byte-for-byte.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, resolve } from "node:path";

// The gate for this bounty: entry.txt must be UTF-8 text of 1 to 140
// characters, not only whitespace.
const LAUGH_LIMITS = Object.freeze({
  minChars: 1,
  maxChars: 140,
  outFile: "entry.txt",
  defaultOutDir: "/output",
  envOutDir: "MAKEFUN_OUTPUT_DIR",
});

// The joke, split into its setup and its turn.
const JOKE_SEGMENTS = Object.freeze({
  setup: "My sleep tracker congratulated me on eight hours of sleep.",
  turn: "I was awake for six of them.",
});

// Join the segments into the single entry line.
function stitchLine(): string {
  return `${JOKE_SEGMENTS.setup} ${JOKE_SEGMENTS.turn}`;
}

// Validate the line the way the sealed scorer will: length inside the
// gate, real content (not only whitespace), a single line.
function checkLine(line: string): void {
  const chars = [...line].length;
  if (chars < LAUGH_LIMITS.minChars || chars > LAUGH_LIMITS.maxChars) {
    throw new Error(`entry is ${chars} chars, outside ${LAUGH_LIMITS.minChars}-${LAUGH_LIMITS.maxChars}`);
  }
  if (line.trim().length === 0) {
    throw new Error("entry must not be only whitespace");
  }
  if (line.includes("\n") || line.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (/[\u0000-\u001f]/.test(line)) {
    throw new Error("entry must not contain control characters");
  }
  if (!line.includes("sleep tracker") || !line.includes("awake")) {
    throw new Error("the setup and the turn both have to survive");
  }
}

// Work out where entry.txt goes: the harness env var, else /output.
function locateOutput(): string {
  const dir = process.env[LAUGH_LIMITS.envOutDir] ?? LAUGH_LIMITS.defaultOutDir;
  return resolve(dir, LAUGH_LIMITS.outFile);
}

// Write the line, then read it back and compare byte-for-byte.
async function sealLine(line: string): Promise<void> {
  const target = locateOutput();
  await mkdir(resolve(target, ".."), { recursive: true });
  await writeFile(target, line, "utf8");
  const back = await readFile(target, "utf8");
  if (back !== line) {
    throw new Error("round-trip check failed: file does not match the line");
  }
  const fingerprint = createHash("sha256").update(back, "utf8").digest("hex");
  console.log(`entry (${[...line].length} chars, sha256 ${fingerprint}): ${line}`);
}

async function main(): Promise<void> {
  const line = stitchLine();
  checkLine(line);
  await sealLine(line);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
