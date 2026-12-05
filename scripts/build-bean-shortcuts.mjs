#!/usr/bin/env node
// Builds the issue shortcuts in skills/bean/ from the skills they stand for.
// Each shortcut is a copy of its source skill's folder, with a SKILL.md made of
// the shortcut's own frontmatter and opening, the source's instructions, and
// the shortcut's closing. Run it again after every merge from upstream.
// With --check it changes nothing and exits 1 if a shortcut is out of date.

import {
  cpSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const script = "scripts/build-bean-shortcuts.mjs";

const issueNumber = [
  "The text after the command is a GitHub issue number, such as 42 or #42. Strip any leading #.",
  "If no number was given, ask for it and stop.",
];

const shortcuts = [
  {
    name: "utriage",
    source: "skills/engineering/triage",
    description:
      "Shortcut for bean:triage. Use only when the user runs /bean:utriage followed by a GitHub issue number.",
    opening: [
      ...issueNumber,
      "Otherwise, follow the instructions below the line in full, exactly as if the user had typed `/bean:triage issue #<number>`.",
    ],
    closing: [],
  },
  {
    name: "uspec",
    source: "skills/engineering/to-spec",
    description:
      "Shortcut for bean:to-spec, posted as an issue comment. Use only when the user runs /bean:uspec followed by a GitHub issue number.",
    opening: [
      ...issueNumber,
      "Otherwise, follow the instructions below the line in full, exactly as if the user had typed `/bean:to-spec issue #<number> as a comment on the issue`. The spec those instructions produce is posted as a comment on that same issue.",
    ],
    closing: ["Post the spec as a comment on the issue the user named."],
  },
  {
    name: "uimp",
    source: "skills/engineering/implement",
    description:
      "Shortcut for bean:implement, then refresh the munch indexes. Use only when the user runs /bean:uimp followed by a GitHub issue number.",
    opening: [
      ...issueNumber,
      "Otherwise, follow the instructions below the line in full, exactly as if the user had typed `/bean:implement issue #<number>, when you are done refresh the munch indexes`.",
    ],
    closing: [
      "When the implementation is finished, refresh the munch indexes. That step is part of this command, so don't skip it.",
    ],
  },
];

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else yield path;
  }
}

function skillText({ name, source, description, opening, closing }) {
  const original = readFileSync(join(repo, source, "SKILL.md"), "utf8");
  const match = original.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  if (!match) throw new Error(`${source}/SKILL.md: no frontmatter block`);
  const body = original.slice(match[0].length).trim();
  return [
    "---",
    `# Built by ${script} from ${source}. Change the script, not this file.`,
    `name: ${name}`,
    `description: ${description}`,
    "disable-model-invocation: true",
    "---",
    "",
    opening.join("\n\n"),
    "",
    "---",
    "",
    body,
    ...(closing.length > 0 ? ["", "---", "", closing.join("\n\n")] : []),
    "",
  ].join("\n");
}

// What a shortcut's folder should hold: path relative to the folder -> content.
function wanted(shortcut) {
  const out = new Map();
  const source = join(repo, shortcut.source);
  for (const file of files(source)) {
    const path = relative(source, file);
    if (path === "SKILL.md" || path.startsWith("agents")) continue;
    out.set(path, readFileSync(file));
  }
  out.set("SKILL.md", Buffer.from(skillText(shortcut)));
  return out;
}

function held(dir) {
  const out = new Map();
  if (!existsSync(dir)) return out;
  for (const file of files(dir)) out.set(relative(dir, file), readFileSync(file));
  return out;
}

const check = process.argv.includes("--check");
const stale = [];

for (const shortcut of shortcuts) {
  const dir = join(repo, "skills", "bean", shortcut.name);
  const want = wanted(shortcut);
  const have = held(dir);
  const same =
    want.size === have.size &&
    [...want].every(([path, content]) => have.get(path)?.equals(content));
  if (same) continue;
  stale.push(shortcut.name);
  if (check) continue;
  rmSync(dir, { recursive: true, force: true });
  for (const [path, content] of want) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }
}

if (stale.length === 0) {
  console.log("Shortcuts are up to date.");
} else if (check) {
  console.error(`Out of date: ${stale.join(", ")}. Run \`node ${script}\`.`);
  process.exit(1);
} else {
  console.log(`Built: ${stale.join(", ")}.`);
}
