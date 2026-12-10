# Changelog

All public releases of `fancysauce-savings`. Most recent first.

## v0.25.0 — 2026-12-09

### Features

- **Sessions report their backend.** In the Go collector, `session.start` now carries `harness_backend` and `harness_has_transcript`. The backend is one of `ccr_v2`, `tool_server`, `cloud_unknown`, `local_vm`, or `local`. Only the label and the boolean are sent, never env values or paths. The Node collector does not send these keys. (#336)
- **Cloud Cowork marks unmetered transcript rows.** When the backend is not `local`, an assistant record with no `requestId` and no usage gets `usage_source=pre_vm` on `api.request`, and one with all-zero usage gets `usage_source=replayed`. Metered and synthetic rows are unchanged. Go collector only. (#336)
- **Per-request overage in cloud and VM sessions.** When the backend is not `local`, the Go collector reads Claude Code's own `cache-break-state-<session>.json` and sets `is_using_overage` on the `api.request` rows of the newest matching response. When the file is missing, ambiguous, or the tail did not reach the end of every transcript, it sets nothing. (#336)

### Changes

- **Wire version 1.3.0.** The four new keys are on the keep-lists, the encoders, and the data contract in both runtimes. The schema version goes from 1.2.2 to 1.3.0. Plain local sessions differ only by the two new `session.start` keys. (#336)

## v0.24.6 — 2026-12-08

### Features

- **Device policy can turn features off.** An administrator can put a policy file at `/etc/fancysauce/policy.json` (Windows: `C:\ProgramData\fancysauce\policy.json`). The file is `{"schema_version":1,"features":{...}}`, with each feature set to `allow` or `deny`, and `*` for all features. A `deny` turns the feature off as if the tenant's server flag were off, and no server flag can turn it back on. An `allow` takes effect only when the server flag is on. An invalid or unreadable file turns every feature off. The policy controls session summaries, work-item attribution, and the attribution agent in both runtimes, and session links in the Node collector only. The new `policy-status` command prints the policy file path and the reason for each feature decision. The MDM templates have examples for Jamf, Kandji, and Intune. (#324)
- **A Claude artifact or Claude Doc ref carries its title.** With the `work-item-attribution` flag on, a `claude/artifact` ref now carries the title of the artifact, so the dashboard can show the title in place of a short id. Only two writes give a title: an Artifact publish or republish, and the birth of a Claude Doc. A read, an edit, or a rename gives no title. The title is cut at 200 characters. The wire version goes from 1.2.1 to 1.2.2. This applies to both runtimes. (FAN-2858, #311)

### Fixes

- **The Intune script replaces an existing settings file on Windows PowerShell 5.1.** Before, the script threw `The path is not of a legal form.` when `50-fancysauce.json` existed and the settings changed, and the PC kept the old settings. (FAN-2953, #329)

## v0.24.5 — 2026-12-03

### Fixes

- **The attribution agent sends only vocabulary value ids.** Sometimes the Claude attribution worker wrote a match as `<category key>:<value id>`, and the server dropped that match. Now the answer filter keeps a value id that is in the vocabulary of the fire. It removes a `<category key>:` prefix only when the key is that value's own category. It drops every other entry, and the run's `last_run` records the count as `dropped_values`. The Claude prompt has one new rule that stops the prefix. A re-fire prompt shows the previous matches only after the same filter. `prompt_version` goes from 1 to 2 on `session.attribution` and `session.name` events. This applies to both runtimes. (FAN-2865, #325)

## v0.24.4 — 2026-11-30

### Fixes

- **Task-notification turns are marked on `prompt.submit`.** Claude Code submits a turn itself when a background task or agent finishes. The plugin sent that turn as an ordinary `prompt.submit`. Now that event carries `prompt_origin=task_notification`, in both runtimes. The event keeps its name. A human prompt, a Codex turn, and any turn that the plugin cannot identify carry no `prompt_origin`. The attribute holds only this one value, and never prompt text. (#306)

### Changes

- **One base ZIP for claude.ai and ChatGPT.** The release now publishes `fancysauce-savings-universal-base.zip` in place of `fancysauce-savings-cowork-base.zip`. The ZIP holds no key. It loads in claude.ai organization plugins and in a ChatGPT workspace. (#309)

## v0.24.3 — 2026-11-17

### Changes

- **Work-item capture covers more connector writes.** With the `work-item-attribution` flag on, ref capture on `tool_call.complete` now gives a work-item ref for three more kinds of MCP connector write, in both runtimes. A Claude Docs write (`create`, `update`, `batch`, or `delete`) that the server allows gives a `claude/artifact` ref with the doc id. A Google Sheets, Docs, or Slides write gives a `google_drive/file` ref with the file id, read from the `spreadsheetId`, `documentId`, or `presentationId` field. A Slack message, draft, scheduled message, or new channel gives a `slack/channel` ref with the channel id. Reads, refused calls, errors, Slack direct messages, and canvases give no ref. The ref holds only the id, never the text that was written. (FAN-2649, FAN-2651, FAN-2653, #301)

## v0.24.2 — 2026-11-10

### Fixes

- **The Go collector starts about 3 ms faster.** The Go collector now uses `modernc.org/sqlite` v1.61.1 and `modernc.org/libc` v1.79.0. The old libc parsed a built-in services list at each start, which cost about 3.9 ms on every hook event. The `go.mod` language line rises from 1.23 to 1.26, so the binary uses the Go 1.26 runtime defaults. For example, the TLS client offers post-quantum key exchange and refuses SHA-1 signatures in TLS 1.2. (FAN-2631, #289)
- **A skipped attribution flush is logged.** When the Go attribution runner does not send its flush, it now writes one line to `collect-error.log` with the reason. The reasons are a failed identity lookup, a flush error, no credential, and a budget that ran out before the POST. A flush that sends writes no line. (FAN-2255, #302)

## v0.24.1 — 2026-11-06

### Fixes

- **The whoami cache is kept per endpoint.** The whoami cache file is now keyed by the credential fingerprint and the API endpoint, in both runtimes. So a 401 from one endpoint no longer overwrites or hides the cached flags of another endpoint that uses the same credential. (FAN-2338, #257)
- **The attribution worker records the model that answered.** The Claude attribution worker reads the model from the `modelUsage` block of the Claude CLI output, in both runtimes. When the output gives no model, the worker records no model and sends no `model` attribute on its `api.request` event. Before this release, it sent the pinned model `claude-haiku-5-5`, which was not always the model that answered. The Codex worker still sends its pinned model. (FAN-2337, #283; FAN-2574, #287)
- **The MCP proxy decides "logged out" from whoami.** The MCP proxy reads the cached `/v1/whoami` answer for its credential to decide that the developer is logged out. It uses the key-prefix check only when the cache has no answer. So a tenant-scoped key with any prefix gets the login hint, and the proxy sends no request to `/mcp`. (FAN-2349, #284)
- **Ref capture reads the `work-item-attribution` flag.** Ref capture on `tool_call.complete` reads the tenant's `work-item-attribution` flag. When that flag is absent, it reads the old `fancytab-github-pr-ref` flag. This applies to Claude Code and Codex, in both runtimes. (FAN-2587, #285)

## v0.24.0 — 2026-11-03

### Features

- **Context size and trigger at compaction.** For each Claude Code compaction, `compaction.before` now carries `trigger` (`auto` or `manual`) from the PreCompact hook. `compaction.after` now comes from the transcript's `compact_boundary` record and carries `pre_tokens` (the context size before the compaction) and `trigger`. The plugin no longer sends a bare `compaction.after` from the PostCompact hook, because Claude Code writes the boundary record only after that hook returns. So `compaction.after` arrives on the next hook that reads the transcript. Each event has a stable id from the session and the boundary, so a reread sends no duplicate. The plugin sends only these two fields. It never sends the compaction instructions, the summary, or message text. A backfill also sends `compaction.after` for older boundaries. Both runtimes ship the change. (FAN-2494, #279)

### Fixes

- **Usage readings from a synced plugin install.** A plugin that the org plugin library installs (`plugins/synced/`), as in a cloud Cowork session, now writes its rate-limit readings. So these installs send `usage_limit.snapshot` events, as a marketplace install does. (#276)
- **Sign-in rejections show in the terminal.** When the dashboard rejects a sign-in, the Go login and the Node login now print the reason at once and exit non-zero. Before, they waited for the timeout and printed it. The browser shows "Sign-in did not complete", and no credential is written. (FAN-2524, #274, #277)

## v0.23.1 — 2026-11-03

### Fixes

- **Session naming uses about 95% less CPU.** With the `fancytab-session-naming` tenant flag on, the session-metadata worker kept about one CPU core busy all day under a heavy subagent workload. Now only main-thread Stop, UserPromptSubmit and SessionEnd hooks start metadata work, and one worker per installation does it at low priority. An idle session costs one `stat`, and the worker reads only the bytes that a transcript added. On a 450-session load test, worker CPU falls from 13.65 to 0.75 CPU-s/min (Claude Code, TypeScript) and from 6.06 to 0.38 CPU-s/min (Claude Code, Go). (FAN-2474, #272)
- **Recaps on large transcripts publish.** The worker read about 24 MB per run, so on a transcript of several hundred MB the cursor never reached the end, and later recaps never published. The worker now checks raw bytes for a recap before it decodes a line, and catches up old cursors in 256 MiB passes. On the load test, all 48 recaps publish, against 14 before. A recap now publishes about 30 s after Claude Code writes it, and at most about 70 s. (FAN-2474, #272)
- **No re-read loops.** A full outbox keeps the cursor and retries when there is room, and an unchanged transcript tail without a final newline is not read again. (FAN-2474, #272)

## v0.23.0 — 2026-10-30

### Highlights

- **Cowork base ZIP on each release.** A release now attaches `fancysauce-savings-cowork-base.zip` to its GitHub release on `FancysauceAI/fancy`. The ZIP has the Go collector for all five platforms, and a placeholder in place of the tenant key. A manual Release workflow in fancytab publishes both dist repos and the ZIP. The dashboard download that adds the tenant key is FAN-2442. (FAN-2441, #269)
- **Identity in a Cowork VM.** When `~/.claude.json` has no account, the Go collector reads the account from `CLAUDE_CODE_USER_EMAIL`, `CLAUDE_CODE_ACCOUNT_UUID` and `CLAUDE_CODE_ORGANIZATION_UUID` before it runs `claude auth status`. Claude Code sets these variables for hooks in a Cowork VM. An identity from these variables has no plan name and no org name. (#267)

### Features

- **Linux arm64 collector.** The `fancy` tree ships a `linux-arm64` Go collector, so the plugin runs in a Cowork VM on Apple Silicon. (#267)
- **Jamf Pro and Intune plugin-arm templates.** `mdm/jamf/plugin-deploy.sh` and `mdm/intune/plugin-deploy.ps1` install the Claude Code plugin on a Jamf Pro or Intune fleet. (FAN-2419, #268)
- **MDM scripts can float on the newest release.** The Kandji deploy script and the managed-hook wrapper float a tool on the newest release when its tag is `latest` and its sha is empty. Pinned values work as before. (FAN-2380, #266)

## v0.22.0 — 2026-10-27

### Highlights

- **Headless attribution agent.** With the `attribution-agent` tenant flag on, a Claude Code or Codex session that passes 20,000 input and output tokens gets a title and attribution matches. A worker with no tools writes them, on the developer's own login. The flag is off by default, so nothing changes until a tenant turns it on. (FAN-2227, #253)
- **Session links.** With the `fancytab-session-link` tenant flag on, `session.start` names the agent session that started it through a shell. For example, a Codex session that a Claude Code session started records the Claude session id as `parent_session_id`. (FAN-1603, #247; FAN-2192, #250)

### Features

- **Live rate-limit readings in Go builds.** Go-runtime Claude Code builds ship a hooks module that writes a live session's rate-limit reading to the plugin data dir. The Go usage probe sends those readings, so limit use arrives without anyone running `/usage`. (#219)

### Fixes

- **A sandboxed session reports that it is not captured.** A Claude Code session that Codex starts in its `workspace-write` sandbox cannot be captured, because the sandbox denies writes under `~/.claude`. The collector now stops at once and reports that the session is not captured, instead of "Hook cancelled". The README states the limit. (FAN-2190, #251)
- **Claude worker cost is correct.** The Claude attribution worker writes its prompt cache at the 5-minute tier, which is the tier that the server prices. Before this release, the session drawer under-priced Claude worker runs. (FAN-2289, #254)
- **Go login shows its result page.** The Go `login` command waits up to one second for the browser to get its response before it closes the loopback server. Before this release, the browser could show a connection error, although the CLI printed the correct result. (FAN-2372, #263)

## v0.21.0 — 2026-10-20

### Highlights

- **Native identity stays native.** The collector keeps the native Claude Code or Codex identity at the top level. It sends a login or MDM email only as an `asserted_identity` hint. The server does not use an asserted email as an identity anchor or to link a sign-up (fancysauce #1964). The Node and Go collectors both send it. (FAN-2053, #236)
- **`CLAUDE_CONFIG_DIR` works.** Both collectors read every Claude Code path through `CLAUDE_CONFIG_DIR` when it is set. Before this release, a developer who set the variable sent no transcript events, no subagent history, and no native identity. (FAN-591, #209)
- **Smaller savings install.** The `fancysauce-savings` dist repo no longer ships the Go binaries in `claude-code/bin/`. The Node plugin does not use them. The plugin folder is now small enough for Claude Desktop (Cowork) to add the marketplace. (FAN-2135, #240)

### Features

- **Google Drive and artifact refs.** The collector records a work-item ref when a Drive MCP tool creates or edits a Google Doc, Sheet, or Slides file, and when a Claude artifact is published. It sends the file id only. The `fancytab-github-pr-ref` tenant flag controls the capture. (FAN-2044, #234)
- **Claude Code version on `api.request`.** Claude Code `api.request` events carry `cli_version` when the transcript has a version. (FAN-1986, #231)
- **Build version from backfills.** Backfill batches report the build version of their runner, as the live flush does. (FAN-1559, #235)

### Fixes

- **Recap and name events are marked as replay.** `session.recap` and `session.name` events from a replay carry `fancysauce.replay`. (FAN-2059, #239)
- **The history scan creates its watch stamp.** Before this release, the replay history scan read the stamp but never wrote it. (FAN-2060, #238)
- **Transcripts are read again after the pre-recap hook.** Both collectors re-read the Claude Code transcript for a short time after the pre-recap hook, so the recap sees the last turn. (FAN-1902, #217; FAN-1903, #218)
- **A replay fails on a collect error.** A replay fails when a fire writes `collect-error.log`, and it prints the slow fires. (FAN-1906, #216)
- **Node and Go parse session metadata the same way.** Edge cases in session-metadata parsing now match between the two collectors. (FAN-1608, #215)
- **The session-naming worker logs why it exits.** The worker records the reason when it exits without a capture. (FAN-1752, #214)

## v0.20.2 — 2026-10-08

### Fixes

- **Codex sessions capture PR and MR refs.** When a Codex Bash command creates or changes a GitHub PR or a GitLab MR, the event now carries the work-item ref, as Claude Code events already do. Before this release, Codex sessions sent no refs, so work-item attribution missed every PR and MR that a Codex session made. The `fancytab-github-pr-ref` tenant flag controls the capture. The Node and Go collectors both capture the refs. (FAN-1754, #212)

## v0.20.1 — 2026-10-07

### Fixes

- **Recaps start after an upgrade.** The plugin treats a cached account lookup that has no grant binding as out of date and refreshes it. Before this release, a cache that an older plugin wrote stopped the session-naming worker for up to 6 hours, so no recap was sent. The Node and Go collectors both refresh it. (#210)

## v0.20.0 — 2026-10-07

### Highlights

- **Session names and recaps.** The plugin sends session metadata, Claude Code recaps, and Codex session names to fancysauce. The Node and Go collectors both send them. Tenant flags and grants control each send, so nothing goes out until the tenant turns it on. (FAN-1520..FAN-1525, #207)
- **Grant changes are not lost.** Each grant change writes its own marker file. Before this release, a disable that a hook wrote during a fold was lost. The Node worker also reads the grant again at each capture, as the Go worker does. (#207)
- **Replaced transcripts read in full.** The Node Claude Code reader confirms that the path still names the file that it opened. Before this release, a transcript that was replaced during a read lost its first records. (#207)

### Features

- feat: session naming V0 plugin, stack F combined (FAN-1520..FAN-1525) (#207)

## v0.19.0 — 2026-10-06

### Features

- feat(publish,go): url-flow variant for hooks-only fancy, unprefixed Go commands (login→setup), fancysauce.plugin (#206)
- feat: GitLab MR capture and the PID guard fix, combined (FAN-1593, FAN-1601) (#205)
- feat(claude-code): send a list of PR references per event in both runtimes (FAN-1035) (#157)
- feat(claude-code): widen the GitHub PR reference URL forms in both runtimes (FAN-1036) (#156)

### Fixes

- fix(claude-code): review follow-ups for the PR reference list, both runtimes (FAN-1035) (#191)
- fix(hooks): unset the local git environment before the pre-push tests (#155)
- fix: record a PR reference only for a command that acts on the PR (FAN-1139) (#190)

## v0.18.2 — 2026-09-24

### Highlights

- **Slash commands without Node.js.** The Go collector now implements `login`, `upload-history` and `reset` itself, byte-for-byte with the Node commands (golden fixtures captured from the Node binaries, re-checked in CI). Channels whose hooks run from the Go binary ship the command files rendered against the launcher, so `/…:login` works on a machine with no Node.js at all, from the Bash tool or from PowerShell. The `fancy` preview channel now ships the commands by default while staying hooks-only. (FAN-1307, #188, #189)
- **Safer publishes.** A hooks-only publish that ships commands is refused unless the linked collector answers `upload-history --status` correctly and reports the baked dashboard origin, so a build can never advertise a command or a sign-in target it does not carry. (#189)
- **Historical scan respected on demand.** `upload-history --scan` refuses on a build published with the historical scan disabled, closing the replay path FAN-1178 guards against. (#188)

### Features

- feat(go): login, upload-history and reset subcommands so the Go channels need no Node (FAN-1307) (#188)
- feat(publish): hooks-only Go builds ship the slash commands rendered against the launcher (FAN-1307) (#189)

### Fixes

- test(package): expect the release zip named after the current package version

## v0.18.1 — 2026-09-23

### Highlights

- **No more phantom Claude Code sessions.** The plugin no longer runs Claude Code headlessly to refresh usage; it reads Claude Code's own cached usage instead. Every Claude Code process registers in the live-session list while it runs, so the old refresh showed up in the desktop app as a short session named after the plugin's data directory. Usage snapshots now arrive when Claude Code refreshes its cache (for example after `/usage`). (FAN-1234, #185)
- **Windows credential files are protected from Codex's sandbox.** Codex's Windows sandbox grants its sandbox group an inheritable read ACE across the user profile. The Go collector now repairs a user credential file that inherited such an ACE (owner-only, read-only foreign grants) instead of silently refusing to upload, and the Node plugin protects the file's DACL before writing it. (FAN-1202 #178, FAN-1203 #179)
- **Go collector.** The hook path is available as a single static binary per platform (macOS, Linux, Windows) with byte-for-byte parity against the Node collector, shipped in `bin/` and used by the internal and preview channels. (FAN-997 series, #148–#169)
- **Customer preview channel.** A hooks-only build can be published to a separate marketplace, either gated behind a per-tenant flag or explicitly ungated for tenants that have agreed to report. (FAN-1187 #173, FAN-1188 #172, FAN-1222 #182)
- **Tests can no longer reach production.** Package-level guards in the Go test suites close every credential tier before any test runs. (FAN-1235, #184)

### Features

- feat(publish): explicitly ungated hooks-only preview build (FAN-1222) (#182)
- feat(publish): hooks-only Go build for the customer preview channel `fancy` (FAN-1187) (#173)
- feat(go): tenant-flag upload gate and historical-scan switch for preview channels (FAN-1188) (#172)
- feat(publish): the Codex bundle ships the Go collector and its hooks point at the launcher (FAN-1180) (#169)
- feat(publish): --plugin-name publishes the internal channel under its own plugin name (FAN-1177) (#167)
- feat(go): Codex adapter and the MCP proxy subcommand (FAN-1005) (#162)
- feat(publish): --hooks-runtime go renders the Claude Code hooks to the launcher for the internal channel (FAN-1159) (#166)
- feat(wire): stamp the collector runtime and host.arch on the OTLP resource (FAN-1157) (#165)
- feat(publish): internal-channel alias and endpoint passthrough for publish-dist (#163)
- feat(dist): cross-compile the Go collector into the plugin artifact, launcher, checksums and signing hooks (FAN-1004) (#161)
- feat(go): whoami refresh, backfill, usage probe subcommands and the replay harness (FAN-1003) (#153)
- feat(go): subagent tails, local sinks, account posture and usage-config watermark (FAN-1002) (#152)
- feat(go): OTLP wire path, flush, backoff and secure envelope (FAN-1001) (#151)
- feat(go): identity resolver, native account readers and identity tiers (FAN-1000) (#150)
- feat(go): config, data-dir resolution, credential file and bootstrap (FAN-999) (#149)
- feat(go): land the Go collector foundation, adapter layout, e2e seam and CI (FAN-998) (#148)
- feat(ingest-token): position the workspace key as a write-only ingest token (#147)
- feat(mdm): Jamf managed-hooks arm for Claude Code (#142)
- feat(posture): capture the person's own rate-limit tier (user_rate_limit_tier) (#146)

### Fixes

- fix(usage): read Claude Code's cached usage instead of spawning a headless /usage run (FAN-1234) (#185)
- fix(credential): protect the Windows credential DACL from the Node writer (FAN-1203) (#179)
- fix(credential): repair a Windows credential file that inherits a foreign ACE (FAN-1202) (#178)
- fix(go): reconcile the collector with the ingest-token key shape and the posture oracle (#164)
- test(go): close the credential tiers in every collector test so go test cannot reach production (FAN-1235) (#184)

### Documentation

- docs: allow the unsigned Windows collector to run (FAN-1006) (#171)
- docs(plan): ingest token — position the workspace key as a write-only analytics token (#144)

## v0.18.0 — 2026-09-09

### Features

- feat(claude-code): usage probe — Team-seat allowance windows and reported spend without a statusline (#138)
- feat(codex): forward the rate-limit family as limit_id (#131)

### Fixes

- fix(release): repeat the server-key flags in the variant rerun hint (#139)

## v0.17.0 — 2026-09-08

### Features

- The plugin captures the GitHub pull-request reference from Bash tool output.
  When a Claude Code `Bash` call prints exactly one
  `https://github.com/<owner>/<repo>/pull/<number>` URL, `tool_call.complete`
  carries five flat attributes: `ref_system`, `ref_kind`, `ref_id`,
  `ref_scope`, and `ref_source`. A response that names two different pull
  requests yields no attributes. The extractor reads the response only, never
  the command. (#133)

- The capture is gated by a per-tenant feature flag. `GET /v1/whoami` now
  publishes a `plugin_flags` map, the whoami cache stores it with its own
  `plugin_flags_fetched_at` stamp, and every hook fire reads it from disk. The
  flag `fancytab-github-pr-ref` is off for every tenant until an admin turns it
  on. A stale grant survives transport, 429, and 5xx failures for at most 24
  hours and clears on 401. The Codex adapter does not read the cache. (#135)

- `api.request` carries turn-failure detail: `api_error`, `api_error_kind`, and
  `api_error_status`, taken from Claude Code's own error fields. A failed turn
  is now distinguishable from a healthy one in the data. (#93)

### Fixes

- A Codex subagent turn now reaches `otlp.llm_calls` with a `model` attribute.
  On `SubagentStart` the tail writes the parent's model into the subagent's
  cursor file, so subagent turns price at their real Codex rate instead of the
  fallback rate. (#112)

## v0.16.2 — 2026-08-28

### Fixes

- Windows installs can sign in and report again. Four defects blocked an end
  user on Windows. First, `/login` opened a truncated URL, because cmd.exe
  reads the `&` in that URL as a command separator; the handoff now runs
  through PowerShell `Start-Process`, and login also prints the URL as a
  fallback. Second, the handoff was detached, so an AppX browser such as Store
  Firefox reported a clean exit and opened no tab; win32 now keeps the
  interpreter attached until the browser starts. Third, a Codex cache install
  resolved two different data dirs, because the path match assumed `/`
  separators; hooks and slash commands now read one store. Fourth, the tenant
  bootstrap hook for a URL install used shell form, which PowerShell cannot
  parse, so the tenant credential was never written; that hook is exec form
  now. (#128)

### Notes

- The tenant key moves from the wrapper shell's command line to the argv of
  `bootstrap-credential`, for about 40 ms once per session. That is wider for
  `ps` sampling and for node crash dumps. The key is tenant-scoped and
  write-only, so the exposure is accepted here. Full closure needs a key file
  and a reader across the plugin and the dashboard renderer, and stays
  deferred.
- Managed deployments pin a release. Re-pin the shipped templates to v0.16.2
  to get these fixes on a managed fleet.

## v0.16.1 — 2026-08-25

### Fixes

- Codex no longer re-bills rewritten session history. The event id keyed on the
  rollout line's timestamp. Codex writes session history back into the rollout
  file with each payload unchanged, but it restamps every line with the write
  time. Each rewrite therefore minted a new id for the whole session history,
  server-side dedup could not see the collision, and the same tokens were
  counted again. Affected tenants read materially high, and the size depends on
  how often Codex rewrote the file. The id now keys on the turn itself — the
  session, the scope, the cumulative total, and the input, output, and
  cache-read deltas — and a rewrite changes none of those. Claude Code was
  never affected, because it dedups on vendor ids that survive a rewrite.
  (FAN-670)
- The publish suites now bake a server key, so the guard that refuses an
  unbaked release is itself covered by a test. (#129)

### Notes

- Every Codex event id changes from this release forward. If anything you run
  reconciles against historical Codex event ids, update it before you upgrade.
- This release stops new over-counting. It does not correct rows already
  stored, so earlier phantom tokens stay in reporting until a separate
  correction lands.
- Managed deployments pin a release, and the Codex pin in the shipped templates
  still names v0.13.0. Re-pin to v0.16.1 to get this fix on a managed fleet.

## v0.16.0 — 2026-08-20

### Features

- feat(mdm): start a cut-over Mac from now when a plugin install already reported its history (FAN-656) (#123)
- feat(mdm): one wrapper for Codex and Claude Code, plus the Claude Code managed-hooks arm (FAN-644) (#115)
- feat(identity): emit the secure envelope on personal keys (FAN-461) (#98)

### Fixes

- fix(publish): refuse to publish bundles the server key was never baked into (#120)
- fix(windows): make the collector run at all on Windows and through symlinks (#124)
- fix(mdm): stop reporting an absent assigned-user email as an illegal one (FAN-613) (#111)
- fix(identity): old-git fallback for the git tier; drop the per-cwd git_config cache (#101)
- fix(mdm): stop root traversing the user's home, and make $EMAIL inert (FAN-558) (#107)
- fix(mcp): stop re-sending a request the remote already refused (#104)
- fix(test): isolate reset.test.mts from the real credential path (FAN-401) (#96)

### Documentation

- docs(mdm): plan the dual-tool wrapper and the Claude Code managed-hooks arm (FAN-644) (#114)
- docs: plan the removal of the tenant-key envelope gate (FAN-461) (#97)

## v0.15.0 — 2026-08-10

### Features

- The plugin now registers a fancysauce MCP server, so an agent can read your
  own usage and set attributions without leaving Claude Code. Once you run
  `/fancysauce-savings:login` the tools appear: list and inspect your sessions
  with their tokens and estimated cost, read your workspace's attribution
  vocabulary, add a category or a value, attribute a session or name it, and
  read cost grouped by attribution value. Registration is a local stdio proxy
  rather than a remote server declaration, because Claude Code expands only
  environment variables into a remote server's headers and the credential
  lives in a file. Logged out, the server is quiet rather than broken: it
  answers with an empty tool list and a message telling you to log in, then
  announces the tools the moment a login lands — no restart. Which tools you
  see depends on your workspace's configuration, so a workspace with
  attribution switched off serves fewer of them.
- The statusline now tells you who fancysauce thinks you are. It greets you by
  name when the credential is yours, warns when the key names somebody else,
  and says so plainly when it names nobody. The answer is cached per
  credential and refreshed in the background, so the line never blocks on the
  network. A one-time notice at session start names the key type, its scope,
  and the person your telemetry lands on, so a misattributed seat is visible
  rather than silent.
- Fancy, a two-row mascot, leads the statusline. The face smiles by default,
  turns worried at 80% of your five-hour usage, and turns angry at 100%. It
  changes only when usage crosses a threshold, never on its own, because a
  face that animated repainted the line about once a second.
- The model segment shows the name alone. `Opus 5 (1M context)` renders as
  `Opus 5` — the trailing clause was the longest part of the name and the
  context segment beside it already answers that question.

### Notes

- An MDM deployment can now point the API at a dedicated host with a new
  `api_endpoint` field in the credential file. It is separate from `endpoint`,
  which names the ingest host: ingest and the API run on different hostnames.
  It routes both the login identity the statusline shows and the MCP tools.
  Write it to the per-user file if you need MCP, because a system-path
  credential blocks the login the tools require.
- The MCP tools need the fancysauce API to be running a build that serves
  them. A plugin from this release talks to whatever the API currently
  exposes, so the tool list reflects the deployed API rather than the plugin
  version.

## v0.14.0 — 2026-08-06

### Features
- Codex: workspace limit/overage taxonomy capture — windowless `usage_limit.exceeded` reason one-shots (`limit_source: "reached_type"`, e.g. workspace credit depletion), latched depletion posture (`last_reached_type`), and flattened `spend_control_*` fields
- Codex: per-request limit-state trail on `api.request` — `plan_type`, `credits_has`/`credits_unlimited`, `reached_type`, `spend_control_*` (verbatim vendor values)
- Codex: requested and observed service tier — `service_tier_requested` (config/catalog resolution) and `service_tier_observed` (thread settings) on `api.request`; speed posture facts (`fast_available`, `fast_default`, `config_service_tier`)
- Codex: `cli_version` as a hashed posture fact (fleet version census)
- Claude Code: served `speed` on `api.request` (fast-mode attribution)

### Performance
- Codex: speed-posture catalog read cached on file stamps (removes a ~317KB JSON parse per hook fire)

## v0.13.1 — 2026-07-31

No plugin code changed in this release: the published Claude Code and Codex
artifacts are byte-identical to v0.13.0. This release corrects the MDM
deployment templates.

### Fixes

- The MDM deployment templates now pin v0.13.0 rather than v0.12.0. On an
  MDM-managed machine the enforced managed hook is authoritative and a
  plugin-marketplace install does not upgrade it, so fleets deployed from
  the v0.13.0 templates would have kept running the previous release and
  received none of the Codex subscription-usage capture. Re-deploy the
  templates to pick it up.

## v0.13.0 — 2026-07-31

### Features

- Codex subscription usage is now visible. Codex writes a rate-limit gauge
  into its session files on every turn — how much of your 5-hour and weekly
  windows you have consumed, when they reset, your plan, and whether credits
  are available — and the plugin previously discarded it. It is now captured
  three ways: the gauge rides each `api.request`, so consumption and the
  window position it was consumed at land together; a `usage_limit.snapshot`
  carries readings from turns that report no tokens; and a
  `usage_limit.exceeded` fires when a window saturates. Plan and credit
  posture is reported separately as it changes. Together these make
  subscription overage measurable for Codex seats, where the vendor exposes
  no per-seat spend reporting of its own.
- Claude Code compaction is now recorded on the `PostCompact` hook, so
  `compaction.after` is emitted reliably instead of being inferred.
- Historical subagent transcripts are backfilled by the scan, so work that
  ran before the plugin was installed is no longer missing from session
  history.

### Fixes

- Codex `gpt-5.6` models are priced, so those turns carry a cost estimate
  instead of none. Turns on the current model lineup were previously
  reported with tokens but no cost.
- Claude Code now recognises the "you've hit your org's monthly spend limit"
  message as an org spend cap rather than an unknown limit, so a capped
  organisation is distinguishable from an exhausted individual seat.
- A Codex cursor lock is released when a telemetry flush fails, instead of
  being held until it goes stale. A failed flush could previously cause the
  next run to silently skip that session's new activity.
- The Codex floating install ref no longer advances past the last resolved
  commit, so a floating pin resolves deterministically.

### Notes

- This release bakes the production identity key, which activates the
  encrypted identity envelope. Seat identity is encrypted to that key and is
  readable only by the fancysauce backend.

## v0.12.2 — 2026-07-29

### Fixes

- fix(codex): stop the rollout tail replaying its window on derived-sink failure (#76)

## v0.12.1 — 2026-07-29

No plugin code changed in this release: the published Claude Code and Codex
artifacts are byte-identical to v0.12.0. This release ships the MDM deployment
templates publicly and corrects a Codex interoperability failure in them.

### Fixes

- Codex managed hooks no longer set `hooks.managed_dir`. Codex composes every
  requirements layer that is present rather than letting the highest-precedence
  one win, so when another tool deployed its own layer with a different
  `managed_dir`, Codex failed to load any config and would not start at all. The
  field is optional and gained us nothing — managed hooks are auto-trusted by
  virtue of their source layer, not their directory, and our hook commands are
  already absolute paths. Unset, our layer composes with any other tool's. (#70)
- The MDM templates and guides are now published to this repo as `mdm/` by the
  release process instead of being copied in by hand, so they track the tested
  source and can no longer be silently dropped by a later publish. (#71)

### Features

- Codex zero-step telemetry via an enforced `requirements.toml` managed hook,
  plus a single Kandji script that deploys both tools. Deployment templates
  only — no change to the plugin runtime. (#64)

## v0.12.0 — 2026-07-10

### Features

- Headless / CI authentication: export a tenant-scoped `FANCYSAUCE_TENANT_KEY`
  before launching Claude Code or Codex and the plugin durably writes the 0600
  credential on the first hook fire — no browser, no hand-authored
  credentials.json. Also available as an explicit step via
  `/fancysauce-savings:login`. Each graduated-key writer owns its own
  provenance, so the ambient path never clobbers a URL-flow or interactive
  login credential. (#65)
- Native identity in a secure envelope: adopt the native Claude Code / Codex
  account identity, carried in an encryption-gated secure envelope aligned with
  the server contract. (#60)

## v0.11.0 — 2026-07-01

### Features

- Subscription usage-limit / overage telemetry: the Claude Code collect agent
  now captures account posture and usage-limit / overage signals (new
  account-posture / usage-config / usage-limit modules). (#46)

### Fixes

- Codex marketplace now lists its plugin: the published marketplace manifest was
  missing the `source: "local"` discriminator, so Codex silently dropped the
  entry (marketplace registered, but zero plugins listed). (#58)

### Changes

- Codex marketplace/plugin renamed to match Claude Code — marketplace
  `fancysauce` and plugin `fancysauce-savings` (were `fancysauce-codex` /
  `fancysauce-savings-codex`). (#58)
- Normalize GitHub org casing `FancySauceAI` -> `FancysauceAI` across manifests,
  release templates, and install commands to match GitHub's canonical login
  (previously resolved only via case-insensitive redirect). (#58)

## v0.10.0 — 2026-06-24

### Features
- Tenant URL install: revive the per-tenant marketplace-URL install for managed
  tenants — a per-tenant marketplace.json delivers an ingest-only tenant key once
  via a SessionStart bootstrap hook that graduates it into a 0600 credential file;
  telemetry hooks stay key-less. (#55)
- URL-flow variant publishing: publish-dist publishes a manifest-less plugin
  variant to a url-flow branch + v{VERSION}-url tag (or a separate repo via
  --url-repo), with a full repo+ref+sha handoff pin. (#56)

## v0.9.1 — 2026-06-19

### Features

- feat(smoke): local Codex install harness + telemetry inspector
- feat(publish): --tool codex publishes to a separate dist repo
- feat(release): lockstep-bump the Codex manifest + marketplace
- feat(codex): login skill + stage skills/ in the codex package
- feat(codex): marketplace catalogue + install README template
- feat: fancysauce.agent resource attribute (claude-code | codex-cli)
- feat(codex): rollout tailer → api.request with client-side cost + tokens_reasoning
- feat(codex): rollout parser (last_token_usage → api.request, stateful model)
- feat(codex): pricing table + client-side cost
- feat(codex): --tool codex packaging + e2e
- feat(codex): adapter, hook entry, hooks.json, manifest
- feat(codex): hook-event mapper (verified rust-v0.136.0 shapes)
- feat(types): add PostCompact to HookEventName (Codex), inert CC mapping

### Fixes

- fix(codex): root hook commands at ${CLAUDE_PLUGIN_ROOT}; repath CC commands; dedup subagent uuids
- fix(sinks): refresh session-index on stop so Codex sessions show live cost
- fix(codex): deterministic api.request event_uuid for idempotent replay
- fix: repath url-consistency test import + data-dir comment after relocation

### Documentation

- docs(codex): release runbook (dual-tool cutover)
- docs: Codex Phase 5 (release wiring) plan
- docs: point v1 contract at the dual-tool v1.1 addendum + change-rule for new agent source
- docs: Phase 4 plan + backend contract v1.1 (dual-tool)
- docs: Codex Phase 3 (rollout tailer → api.request) implementation plan
- docs: Codex pricing research for client-side cost (draft, pending validation)
- docs: Codex Phase 2 (hooks-only) implementation plan
- docs: verified Codex hook+rollout shapes from openai/codex rust-v0.136.0
- docs: rewrite relocation plan for the real origin/main inventory
- docs: flag shared tail-engine extraction as a Phase-3 watch-item (§5.2a, §9)
- docs: re-ground dual-tool design against origin/main (#41 credential model, sinks, backfill)
- docs: Phase 1 implementation plan (behavior-preserving refactor)
- docs: design for dual-tool telemetry (Claude Code + Codex)

## v0.9.0 — 2026-06-05

### Features
- **`/enterprise-cost`**: estimate whether moving a team from a flat seat-based
  plan to Enterprise usage-based pricing (USD 20/seat + API rates) would cost more
  or less, projected from your real Claude Code usage via a seeded log-normal
  Monte-Carlo. (#45)
- **Tenant-wide install with per-user identity**: env-var fallback,
  hashed-by-default identity, and MDM (Jamf/Intune) reference templates. (#41)

### Fixes
- **Pricing**: add Claude Opus 4.8 rates — recent usage previously priced at $0. (#45)
- Cost reports now omit zero-token `<synthetic>` placeholder turns from the
  unknown-models footer. (#45)

## v0.8.0 — 2026-05-22

### Fixes

- fix(skill): add Enterprise as own Q1 family; drop show-all from Q2

## v0.7.2 — 2026-05-21

### Fixes

- Plan-selection funnel: Enterprise is now its own Q1 entry (was conflated with "Show all tiers" in v0.7.1). Q1 options are now Pro / Max / Team / Enterprise — exactly 4 to match AskUserQuestion's cap. Q2 sub-questions reach all 7 tiers cleanly:
    - Max → 5x / 20x
    - Team → Standard / Premium
    - Enterprise → Usage-based / Premium seat
- "Show all tiers" is no longer an in-funnel option. Users who want the multi-tier comparison can invoke the slash command or bin directly without `--plan`.

No code or pricing changes — SKILL.md and the slash-command markdown are the only files updated.

## v0.7.1 — 2026-05-21

### Fixes

- Skill prompt now uses a two-question funnel for plan selection. The v0.7.0 SKILL.md listed all 8 plan choices (Pro, Max 5x, Max 20x, Team Standard, Team Premium, Enterprise usage-based, Enterprise Premium seat, Skip) in a single AskUserQuestion call. AskUserQuestion caps at 4 options, so Team plans were silently dropped from the user-visible picker. Q1 now asks plan family (Pro / Max / Team / Enterprise-or-show-all) and Q2 asks the sub-tier only for Max or Team.
- No code or pricing changes; SKILL.md and the slash-command markdown are the only files updated.

## v0.7.0 — 2026-05-21

### Breaking changes

- Skill / slash command renamed: **`price-hike-estimator` → `bill-check`**.
    - Skill: `fancysauce-savings:price-hike-estimator` → `fancysauce-savings:bill-check`
    - Slash command: `/fancysauce-savings:price-hike-estimator` → `/fancysauce-savings:bill-check`

### Features

- **Yearly amortization.** The usage-by-entrypoint table gains an `Est./yr` column (12× monthly). The Plan Impact section now shows both monthly and yearly figures for credit, burn, headroom, and bottom-line verdicts.
- **Single-tier focused output.** When the user invokes with `--plan <tier>`, the multi-tier comparison table collapses to a focused four-line block (Plan / Credit / Your burn / Headroom). The bottom-line verdict is phrased only about the selected tier, no extra noise from the six tiers the user didn't pick.
- **Interactive flow.** The skill (and slash command) now lead with `AskUserQuestion` to learn which Claude plan the user is on, then run `bill-check.mjs --plan <id>` automatically. The user can pick "Skip / show all tiers" to get the full multi-tier comparison.
- **Terminology.** The combined `sdk-cli` + `sdk-py` + `sdk-ts` bucket is now called **"programmatic usage"** consistently in user-facing output. Section header is now "Programmatic usage impact" (was "Agent SDK billing impact").

### Fixes

- Verdict-classification bug under `--plan` filtering: when the tier list was narrowed to one entry, the multi-tier branching incorrectly matched "Pro / Team-Standard won't cut it" for any well-under-cap selection. Fix introduces a dedicated single-tier verdict path that speaks only about the selected tier.

## v0.6.1 — 2026-05-21

### Breaking changes (slash commands)

- Slash commands moved from `commands/fancysauce/<name>.md` to `commands/<name>.md`. The middle `fancysauce` segment was a leftover from when the plugin itself was named `fancysauce`, and now just duplicated the brand. New invocation form:
    - `/fancysauce-savings:login`              (was `:fancysauce:login`)
    - `/fancysauce-savings:upload-history`     (was `:fancysauce:upload-history`)
    - `/fancysauce-savings:reset`              (was `:fancysauce:reset`)
    - `/fancysauce-savings:price-hike-estimator` (was `:fancysauce:price-hike-estimator`)
- Skill name is unchanged: `fancysauce-savings:price-hike-estimator`.

### Documentation

- README slash-command list now matches the new path shape and includes a `price-hike-estimator` entry (was missing).

## v0.6.0 — 2026-05-21

### Features

- New `price-hike-estimator` skill, slash command, and bin: walks the user's local Claude Code transcripts, breaks usage down by invocation entrypoint (Interactive / Headless / Agent SDK / VSCode), estimates per-month cost from bundled pricing, and computes per-tier headroom against Anthropic's 2026-06-15 Agent SDK billing change. The skill leads the model with a categorical verdict (`Non-event`, `Free runway`, `Watch the cheaper tiers`, `Plan for overage`, etc.) framed as problem or opportunity for the user's specific pattern (#39).
- CLI flags: `--since YYYY-MM-DD` (date filter), `--plan <tier>` (narrows the impact section to one plan tier: pro / max-5x / max-20x / team-std / team-prem / ent-usage / ent-seat), `--json` (structured output), `--projects-dir` (override default `~/.claude/projects`).
- Bundled pricing covers Claude 4.x flagship models (Opus 4.7 / 4.6 / 4.5 / 4.1 / 4, Sonnet 4.6 / 4.5 / 4, Haiku 4.5) plus retired Haiku 3.5 — sufficient for the trailing ~6 months of historical transcripts.
- Subagent transcripts (under `<sid>/subagents/*.jsonl`) now roll up into the parent session's totals so heavy Task-tool usage isn't undercounted (~26% input / 33% cache-read uplift on heavy-subagent histories).

### Fixes

- `isDirectInvocation` in the bin realpaths both sides of the comparison so a symlinked install path (e.g. macOS `/tmp` → `/private/tmp`) doesn't silently bypass `main()`.
- SKILL.md narrative-context dollar amounts are spelled out as USD literals so they survive CC's skill-injection variable expansion into the model context.

### Documentation

- README + CHANGELOG follow-on tweaks from the v0.5.0 release work.

## v0.5.0 — 2026-05-18

v0.5.0 reshapes the install flow around local-first capture and a long-lived bearer credential.

### Features

- **Local-first capture.** Events are queued on disk on every fresh install. No network traffic to `ingest.preview.fancysauce.ai` until the user signs in. Statusline, end-of-session receipt, and cross-session session-index all work without any backend interaction.
- **`/fancysauce:login` — browser-based sign-in.** A single command opens the browser to `https://preview.fancysauce.ai/cli/install` to authenticate, and a long-lived `fs_live_*` credential is exchanged and stored at `~/.config/fancysauce/credentials.json`.
- **`/fancysauce:upload-history` — opt-in backfill.** After sign in, users can run this command to upload their local history to Fancysauce.
- **`/fancysauce:reset` — local data wipe.** Interactive (`wipe` confirmation) wipe of queue, cursors, session index, and `install_id`. `--all` extends to the user-local credential file. `--queue-only` retains state. A managed system credential at `/etc/fancysauce/credentials.json` is never touched.
- **MDM support.** System credentials at `/etc/fancysauce/credentials.json` take precedence over user-local credentials at resolve time. `/fancysauce:login` refuses (exit code `2`) when a managed credential is in effect; `/fancysauce:reset --all` warns and leaves the system credential intact. Lets fleets push tenant-scoped credentials without per-machine intervention.
- **Plugin-scoped data directory.** Local data lives at `~/.claude/plugins/data/<plugin>-<marketplace-alias>/`.
- **Per-session transcript tailing.** A per-session cursor under `state/sessions/<session_id>/transcript_cursor.json` tracks the last byte read from CC's transcript file, so resumed sessions don't re-emit historical events.

## v0.4.4 — 2026-05-10

### Security

- **API key removed from `node` argv** (F-02 narrowed). The rendered hook command now passes the key via an environment-variable prefix (`FANCYSAUCE_API_KEY=… node …`) rather than `--api-key …`. The shell process that interprets the rendered command still has the key in its own `argv` for the hook's lifetime; full closure (key written to a file at install time, read by the hook) is tracked as a follow-up.

### Privacy

- **Git email no longer collected** (F-03). Identity is `install_id`-only. Existing tenants will see a one-time identity rotation; `repo_url_hash` continues to scope events to a project. Schema bumped to `1.0.5` (covers the `FANCYSAUCE_TEAM`/`FANCYSAUCE_DISCLOSURE_NOTIFICATION` removal, the new `stop_reason` attribute, and the `tool_call.complete` field corrections below).

### Features

- **`api.request` carries `stop_reason`.** When a turn finalizes (`end_turn`, `tool_use`, `max_tokens`, `refusal`, `stop_sequence`), the assistant message's `stop_reason` is forwarded as a string attribute on `api.request`. Per-message; absent when not set. Lets the server distinguish finalized rows via `WHERE stop_reason IS NOT NULL` instead of denormalized heuristics.

### Fixes

- **`tool_call.complete` `success` and `duration_ms` are now correct.** Through 0.4.3, every `tool_call.complete` shipped `success=false` and `duration_ms=0` because the event-mapper never extracted these fields and the content-filter silently defaulted them. The mapper now stamps `success=true` for `PostToolUse` (failures route to `PostToolUseFailure → tool_call.failed`, which never carried these fields). `duration_ms` is dropped from the wire — CC's `PostToolUse` payload doesn't carry it, and the server can derive it more accurately from the `(tool_call.start.timestamp_ns, tool_call.complete.timestamp_ns)` pair joined on `correlation_id`.

### Breaking

- **Removed runtime env-var knobs.** `FANCYSAUCE_SHIP_REPO_URL`, `FANCYSAUCE_IMPORT_HISTORY`, `FANCYSAUCE_IMPORT_HISTORY_SINCE`, `FANCYSAUCE_ENDPOINT`, `FANCYSAUCE_TEAM`, and `FANCYSAUCE_DISCLOSURE_NOTIFICATION` are no longer honored. The only env var the hook reads is `FANCYSAUCE_API_KEY`. Build-time `--endpoint <url>` (passed to `package-plugin.mjs`) is the supported path for non-default ingest URLs. Tenants who set any of the removed env vars will see no warning — they are silently ignored under the closed-schema policy.

### Build

- **Production ingest endpoint is `https://ingest.preview.fancysauce.ai`.** A short-lived intermediate commit on `feat/v0.4.4-audit-response` shipped `https://ingest.fancysauce.ai`; the final v0.4.4 artifact ships the preview URL. Cross-file consistency tests now guard against future drift between `config.mts`, `package-plugin.mjs`, and `publish-dist.mjs`.

### Backend coordination required

- The rendered marketplace.json's plugin `source` block now requires both `ref` (human-readable tag) and `sha` (40-hex cryptographic pin). CC validates the SHA against the cloned ref at install — a force-moved tag is detected.

## v0.4.3 — 2026-05-05

### Fixes

- fix(team): backoff invalidation on config change. Previously, when the backend changed the rendered marketplace's `--endpoint` or `--api-key`, an existing accumulated backoff (e.g., `transientAttempts: 20` → next retry hours away) would keep applying to the new config. Events queued against the old endpoint stayed stranded for hours after the fix was deployed. The forwarder now stamps the (api_key, endpoint) fingerprint on `backoff.json` and on each flush:
  - **API key change** → drop queued events (different tenant) + reset backoff.
  - **Endpoint change only** → retain queued events (same tenant, new ingest URL) + reset backoff so retries re-engage immediately against the new endpoint.
  - **No change** → no-op.

## v0.4.2 — 2026-04-30

### Fixes

- fix(release): drop `dist/team/hooks/hooks.json` from the published artifact. It was a build-time copy not used by the runtime (the bundled `collect.mjs` is what fires; the JSON next to it isn't read), but Claude Code's plugin display picked it up and rendered it as a stray `[object Object]` entry alongside the marketplace's hook events.

## v0.4.1 — 2026-04-30

### Fixes

- fix(release): drop `.claude-plugin/plugin.json` from the published artifact. v0.4.0 shipped a metadata-only plugin.json which Claude Code rejects under `strict: false` with "conflicting manifests: both plugin.json and marketplace entry specify components" — even though the plugin.json declared zero components. Empirically verified against Claude Code 2.1.123. The marketplace entry's `name` and `version` carry plugin identity now.

## v0.4.0 — 2026-04-30

### Features

- feat(team): per-tenant URL marketplace install flow — eliminates the managed-settings `env` block by serving a per-tenant `marketplace.json` from the dashboard backend with the API key + endpoint inlined into the hook command args. See [`docs/plans/2026-04-29-per-tenant-url-marketplace-design.md`](https://github.com/FancysauceAI/fancytab/blob/main/docs/plans/2026-04-29-per-tenant-url-marketplace-design.md).
- feat(team): `loadConfig` reads `--api-key` / `--endpoint` from argv (env vars remain as a fallback for backward compatibility).

### Build

- build(release): drop `hooks/hooks.json` and `.claude-plugin/marketplace.json` from the published artifact; the URL marketplace declares hooks inline with `strict: false`.

### Documentation

- docs(release): rewrite README install instructions for the URL-marketplace flow.

## v0.3.0 — 2026-04-28

### Features

- feat(team): v1 implementation + release tooling for v0.3.0 publish (#17)
- feat: automate marketplace branch publishing
- feat: point marketplace source at release branch
- feat: add marketplace.json and extend plugin.json metadata
- feat: forwarder gains jitter, Retry-After, and opt-in gzip
- feat: width-aware statusline with countdown rate limits
- feat: per-file monotonic seq in RawOtlpWriter
- feat: leader/follower roles in server bootstrap
- feat: leader election via atomic lockfile with stale-PID recovery
- feat: config file-watcher wakes forward worker on destination change
- feat: wire forward worker into server; remove standalone otlp-forwarder
- feat: forward worker lifecycle with wake coalescing and safety timer
- feat: forward worker sweep with watermark + backoff
- feat: forward-state with per-destination × per-stream watermarks
- feat: retention eviction for raw-OTLP (30-day default)
- feat: gzip raw-OTLP files on day rotation and startup recovery
- feat: durable-ack on OTLP inbound via raw-OTLP writer
- feat: raw-OTLP writer with UTC day rotation
- feat: raw-OTLP capture line format
- feat: protobuf OTLP inbound via content-type dispatch
- feat: OTLP protobuf decode adapter via bufbuild/protobuf
- feat: countdown clock, usage label, and per-session status tracking
- feat: register Node.js status line in plugin settings, remove bash script
- feat: add main status line entry point
- feat: add layout engine to assemble status line segments
- feat: add status line segment functions
- feat: add segment functions for statusline display units
- feat: add velocity cache for rate tracking across invocations
- feat: add statusline types, ANSI color utility, and config loader
- feat: add cost apportioner sink
- feat: retro skill dispatches Haiku subagent with summary data
- feat: add context tracker stateful transform
- feat: register file activity transform in session-manager and dispatcher
- feat: add cache expiry stateful transform
- feat: add file activity stateless transform
- feat: add StatefulTransformDefinition type and runStatefulPipeline
- feat: wire OTLP forwarder into HTTP listener
- feat: add OTLP forwarder for downstream destinations
- feat: add config loader for otel.forward destinations
- feat: register MCP server in plugin manifest
- feat: MCP server entry point wires all channels
- feat: session manager coordinates in-memory event processing
- feat: OTLP JSON mapper converts logs to api.request events
- feat: HTTP listener for OTLP JSON reception
- feat: Unix socket listener for hook event reception
- feat: MCP stdio handler for zero-tool server
- feat: hook dispatcher tries MCP bridge before fallback
- feat: bridge client for hook-to-MCP-server forwarding
- feat: build verification and plugin structure complete
- feat: skills and status line script
- feat: hook dispatcher wires event mapper, pipeline, and sinks
- feat: session index updater maintains cross-session index
- feat: summary updater sink with gap detection and self-healing
- feat: collector manages session state and JSONL event log
- feat: context transform tracks files entering context window
- feat: cache transform extracts cache efficiency snapshots
- feat: cost transform annotates API requests with derived metrics
- feat: model transform tracks model observations
- feat: git transform detects commits, pushes, branches, PRs
- feat: transform pipeline with middleware chain and sequence numbering
- feat: event mapper converts hook input to FancysauceEvent
- feat: type definitions and test fixtures
- feat: project scaffolding with TypeScript, Vitest, and plugin manifest

### Fixes

- fix(test): build before vitest run so e2e dist artifact exists
- fix: replace fs.watch with fs.watchFile polling for rename resilience
- fix: bootId + /health probe defeats PID-reuse in leader election
- fix: serialize ForwardState.persist to avoid tmp-file races
- fix: compound (ts, seq) watermark prevents same-ms data loss
- fix: use single stdout write for multi-line status line
- fix: add process error handlers and crash log to MCP server
- fix: deduplicate ForwardDestination type, extract bodyText variable
- fix: resolve existing ESLint violations
- fix: status line shows clock time for cache expiry, I/O tokens
- fix: status line cache countdown and hit rate display
- fix: cache hit rate formula, status line data dir discovery
- fix: cache hit rate uses total input as denominator
- fix: handle stringValue for numeric OTLP attributes
- fix: OTLP attribute names match Claude Code's actual format
- fix: single-source sequencing for OTel events, version bump to 0.2.0
- fix: guard BigInt conversion, explicit callback error handling
- fix: replace setTimeout with listen callback in bridge test
- fix: bridge review — clear timeout on success, remove fake timeout test
- fix: plugin hook registration — auto-discover, valid event names, node prefix
- fix: add shebang and node prefix so hook scripts execute correctly
- fix: dispatcher review — fileURLToPath guard, error-safe state
- fix: typecheck errors, unused import, gap detection comment
- fix: context transform deep-copies largest_file in coalesce
- fix: git transform review — add derived_from, git switch detection, extra tests
- fix: event mapper review — remove dead branch, forward hook fields, add tests

### Documentation

- docs: mark PR2 as no-op — PR1 already deletes pre-team-v1 code
- docs: team v1 release implementation plan
- docs: team v1 release design — distribution and iteration
- docs: team v1 Phase 3 implementation plan (M5 transcript-tail + M6 orchestrator)
- docs: team v1 Phase 2 implementation plan (M2 capture + M3 persistence + M4 identity)
- docs: team v1 Phase 1 implementation plan (M0 spike + M1 scaffold)
- docs: team v1 Milestone B design + OTLP ingest contract
- docs: team-deployment vision and architecture for v1
- docs: statusline width-aware rendering and countdown design
- docs: phase A.0 review fixes plan
- docs: update backlog and design with A.0 outcomes
- docs: split Task 4 into 4a/4b/4c using @bufbuild/protobuf
- docs: multi-session spike findings — leader election required
- docs: phase A.0 foundation implementation plan
- docs: phase A marketplace onboarding design
- docs: add OTLP forwarding implementation plan
- docs: add pre-commit hooks implementation plan
