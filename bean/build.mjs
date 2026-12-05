#!/usr/bin/env node
// Applies everything that makes this fork differ from upstream's files:
// the plugin and marketplace names, the shortcut skills in skills/bean/ and
// their entries in plugin.json, and the section at the top of README.md.
// Running it twice changes nothing the second time. bean/sync.sh runs it after
// taking a new release from upstream.
// With --check it changes nothing and exits 1 if anything is out of date.

import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const self = "bean/build.mjs";
const name = "bean";
const read = (path) => readFileSync(join(repo, path), "utf8");

const issueNumber = [
  "The text after the command is a GitHub issue number, such as 42 or #42. Strip any leading #.",
  "If no number was given, ask for it and stop.",
];

// Shortcuts built from an upstream skill: its folder is copied, and its
// SKILL.md becomes the opening, the upstream instructions, then the closing.
const built = [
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

// Shortcuts written by hand: the folder under bean/ is copied as it is.
const copied = [{ name: "anything", source: "bean/anything" }];

const shortcutPaths = [...built, ...copied].map((s) => `./skills/bean/${s.name}`);

function* files(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* files(path);
    else yield path;
  }
}

function folder(dir) {
  const out = new Map();
  if (!existsSync(dir)) return out;
  for (const file of files(dir)) out.set(relative(dir, file), readFileSync(file));
  return out;
}

function builtSkill({ name, source, description, opening, closing }) {
  const original = read(`${source}/SKILL.md`);
  const match = original.match(/^---\r?\n[\s\S]*?\r?\n---\r?\n/);
  if (!match) throw new Error(`${source}/SKILL.md: no frontmatter block`);
  const body = original.slice(match[0].length).trim();
  return [
    "---",
    `# Built by ${self} from ${source}. Change the script, not this file.`,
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

// What skills/bean/ should hold: path relative to it -> content.
function shortcuts() {
  const out = new Map();
  for (const shortcut of built) {
    for (const [path, content] of folder(join(repo, shortcut.source))) {
      if (path === "SKILL.md" || path.startsWith("agents")) continue;
      out.set(join(shortcut.name, path), content);
    }
    out.set(join(shortcut.name, "SKILL.md"), Buffer.from(builtSkill(shortcut)));
  }
  for (const { name, source } of copied) {
    for (const [path, content] of folder(join(repo, source))) {
      out.set(join(name, path), content);
    }
  }
  return out;
}

function pluginManifest() {
  const plugin = JSON.parse(read(".claude-plugin/plugin.json"));
  plugin.name = name;
  plugin.skills = [
    ...shortcutPaths,
    ...plugin.skills.filter((path) => !shortcutPaths.includes(path)),
  ];
  return plugin;
}

function marketplaceManifest() {
  const marketplace = JSON.parse(read(".claude-plugin/marketplace.json"));
  if (marketplace.plugins?.length !== 1) {
    throw new Error("marketplace.json: expected exactly one plugin");
  }
  marketplace.name = name;
  marketplace.plugins[0].name = name;
  return marketplace;
}

const start = "<!-- bean:start -->";
const end = "<!-- bean:end -->";

function readme() {
  let rest = read("README.md");
  const from = rest.indexOf(start);
  const to = rest.indexOf(end);
  if (from !== -1 && to !== -1) {
    rest = rest.slice(0, from) + rest.slice(to + end.length).replace(/^\n+/, "");
  }
  return `${start}\n\n${read("bean/README-top.md").trim()}\n\n---\n\n${end}\n\n${rest}`;
}

const json = (value) => `${JSON.stringify(value, null, 2)}\n`;
const plugin = pluginManifest();
const wantedShortcuts = shortcuts();

for (const path of plugin.skills) {
  const there = shortcutPaths.includes(path)
    ? wantedShortcuts.has(join(path.slice("./skills/bean/".length), "SKILL.md"))
    : existsSync(join(repo, path, "SKILL.md"));
  if (!there) throw new Error(`plugin.json lists ${path}, which has no SKILL.md`);
}

const check = process.argv.includes("--check");
const stale = [];

for (const [path, content] of [
  [".claude-plugin/plugin.json", json(plugin)],
  [".claude-plugin/marketplace.json", json(marketplaceManifest())],
  ["README.md", readme()],
]) {
  if (read(path) === content) continue;
  stale.push(path);
  if (!check) writeFileSync(join(repo, path), content);
}

const shortcutsDir = join(repo, "skills", "bean");
const heldShortcuts = folder(shortcutsDir);
const sameShortcuts =
  wantedShortcuts.size === heldShortcuts.size &&
  [...wantedShortcuts].every(([path, content]) => heldShortcuts.get(path)?.equals(content));
if (!sameShortcuts) {
  stale.push("skills/bean/");
  if (!check) {
    rmSync(shortcutsDir, { recursive: true, force: true });
    for (const [path, content] of wantedShortcuts) {
      mkdirSync(dirname(join(shortcutsDir, path)), { recursive: true });
      writeFileSync(join(shortcutsDir, path), content);
    }
  }
}

if (stale.length === 0) {
  console.log("Everything is up to date.");
} else if (check) {
  console.error(`Out of date: ${stale.join(", ")}. Run \`node ${self}\`.`);
  process.exit(1);
} else {
  console.log(`Built: ${stale.join(", ")}.`);
}
