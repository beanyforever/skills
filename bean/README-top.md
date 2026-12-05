# bean: a fork of mattpocock/skills

This fork ships [mattpocock/skills](https://github.com/mattpocock/skills) as a Claude Code plugin named `bean`, with four shortcut commands added. Every skill below is typed as `/bean:<name>`. The rest of this page, from the banner down, is upstream's README unchanged.

| Command | What it does |
| --- | --- |
| `/bean:utriage <n>` | Runs `triage` on issue `#<n>` |
| `/bean:uspec <n>` | Runs `to-spec` on issue `#<n>` and posts the spec as a comment on that issue |
| `/bean:uimp <n>` | Runs `implement` on issue `#<n>`, then refreshes the munch indexes |
| `/bean:anything` | Lists what is left to do before the session is cleared |

## Install

If upstream's plugin is installed, remove it first, so that no skill appears twice. `claude plugin list` shows which copy is installed: `mattpocock-skills@mattpocock` or `mattpocock-skills@claude-plugins-official`.

```
claude plugin uninstall mattpocock-skills@mattpocock
claude plugin marketplace remove mattpocock
```

Then add this fork as a marketplace and install the plugin from it:

```
claude plugin marketplace add beanyforever/skills
claude plugin install bean@bean
```

Start a new session to pick the commands up.

## Update

An update has two halves: the fork takes upstream's new release, then each computer takes the fork's new version.

**The fork updates itself.** Once a day the `Bean sync` workflow runs `bean/sync.sh`, which looks for a newer release tag upstream. When there is one, it makes one commit that holds upstream's files as that release has them, with this fork's own files kept and `bean/build.mjs` applied, and pushes it if the checks pass. `bean/upstream` names the release the fork holds.

If the workflow fails, GitHub sends an email and the fork stays as it was. The usual cause is that upstream renamed or removed `triage`, `to-spec` or `implement`, which the shortcuts are built from: correct the `source` paths in `bean/build.mjs`. To run the same update by hand, in a clone of the fork:

```
bean/sync.sh
git push
```

**Each computer updates when the version number moves**, which every upstream release does. To have Claude Code do it by itself, run `/plugin` in a session, open the Marketplaces tab, select `bean` and turn auto-update on. To do it by hand:

```
claude plugin marketplace update bean
claude plugin update bean@bean
```

Start a new session afterwards.

## Change the fork

Everything that differs from upstream is in `bean/` and is applied by one script. Do not edit `skills/bean/`, the two manifests in `.claude-plugin/` or this section of `README.md` directly: the next update would overwrite the edit.

| To change | Edit |
| --- | --- |
| What a shortcut adds to the upstream skill | `bean/build.mjs` |
| `/bean:anything` | `bean/anything/SKILL.md` |
| This section | `bean/README-top.md` |

Then build, commit and push:

```
node bean/build.mjs
```

A change made here does not move the version number, so `claude plugin update` reports nothing new. Uninstall and install again to pick it up:

```
claude plugin uninstall bean@bean
claude plugin install bean@bean
```

`node bean/build.mjs --check` reports, without changing anything, whether the built files match their sources.
