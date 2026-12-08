import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);

// dist/shared/config.mjs
import { join } from "node:path";
import { homedir as homedir2 } from "node:os";

// dist/shared/credential-file.mjs
import { dirname, win32 } from "node:path";
var SYSTEM32 = win32.join(process.env.SystemRoot ?? "C:\\Windows", "System32");
var ICACLS_EXE = win32.join(SYSTEM32, "icacls.exe");
var WHOAMI_EXE = win32.join(SYSTEM32, "whoami.exe");
function permissiveModeReason(mode) {
  if ((mode & 63) === 0)
    return null;
  return `file mode ${(mode & 511).toString(8)} too permissive; must be 0600`;
}
function validateCredentialFile(v) {
  if (typeof v !== "object" || v === null)
    return { kind: "bad", reason: "not an object" };
  const o = v;
  if (o.schema_version !== 1)
    return { kind: "bad", reason: `unknown schema_version: ${String(o.schema_version)}` };
  if (typeof o.credential !== "string" || !o.credential)
    return { kind: "bad", reason: "credential missing or empty" };
  if (typeof o.issued_at !== "string")
    return { kind: "bad", reason: "issued_at missing" };
  const hint = validateIdentityHint(o.identity_hint);
  if (hint.kind === "bad")
    return hint;
  const endpoint = typeof o.endpoint === "string" && o.endpoint ? o.endpoint : void 0;
  const api_endpoint = typeof o.api_endpoint === "string" && o.api_endpoint ? o.api_endpoint : void 0;
  const identity_type = o.identity_type === "full" || o.identity_type === "hash" ? o.identity_type : void 0;
  const provenance = o.provenance === "marketplace_url" || o.provenance === "login" || o.provenance === "env_tenant_key" ? o.provenance : void 0;
  return {
    kind: "ok",
    cred: {
      schema_version: 1,
      issued_at: o.issued_at,
      credential: o.credential,
      identity_hint: hint.value,
      ...endpoint !== void 0 ? { endpoint } : {},
      ...api_endpoint !== void 0 ? { api_endpoint } : {},
      ...identity_type !== void 0 ? { identity_type } : {},
      ...provenance !== void 0 ? { provenance } : {}
    }
  };
}
function validateIdentityHint(v) {
  if (v === null)
    return { kind: "ok", value: null };
  if (typeof v !== "object")
    return { kind: "bad", reason: "identity_hint must be null or object" };
  const o = v;
  if (o.source === "os_user")
    return { kind: "ok", value: { source: "os_user" } };
  if (o.source === "directory") {
    if (typeof o.value !== "string" || !o.value)
      return { kind: "bad", reason: "identity_hint.value required for source=directory" };
    return { kind: "ok", value: { source: "directory", value: o.value } };
  }
  if (o.source === "mdm_file") {
    const user_email = typeof o.user_email === "string" ? o.user_email : void 0;
    const user_upn = typeof o.user_upn === "string" ? o.user_upn : void 0;
    return {
      kind: "ok",
      value: {
        source: "mdm_file",
        ...user_email !== void 0 ? { user_email } : {},
        ...user_upn !== void 0 ? { user_upn } : {}
      }
    };
  }
  if (o.source === "plugin_login") {
    const s = (k) => typeof o[k] === "string" && o[k] ? o[k] : void 0;
    return {
      kind: "ok",
      value: {
        source: "plugin_login",
        ...s("email") ? { email: s("email") } : {},
        ...s("account_id") ? { account_id: s("account_id") } : {},
        ...s("user_id") ? { user_id: s("user_id") } : {},
        ...s("org_id") ? { org_id: s("org_id") } : {},
        ...s("org_name") ? { org_name: s("org_name") } : {},
        ...s("plan") ? { plan: s("plan") } : {}
      }
    };
  }
  return { kind: "bad", reason: `identity_hint.source unknown: ${String(o.source)}` };
}

// dist/shared/tenant-key-bootstrap.mjs
var KEY_RE = /^fs_(?:ingest(?:_test)?|(?:live|test)_t)_[A-Za-z0-9_-]{43}$/;
function ingestTokenFromEnv(env) {
  return env.FANCYSAUCE_INGEST_TOKEN || env.FANCYSAUCE_TENANT_KEY || "";
}

// dist/shared/credential-paths.mjs
import { homedir } from "node:os";
import { posix, win32 as win322 } from "node:path";
function credentialPaths() {
  if (process.platform === "win32") {
    const programData = process.env.PROGRAMDATA ?? "C:\\ProgramData";
    const appData = process.env.APPDATA ?? win322.join(homedir(), "AppData", "Roaming");
    return {
      system: win322.join(programData, "fancysauce", "credentials.json"),
      user: win322.join(appData, "fancysauce", "credentials.json")
    };
  }
  return {
    system: "/etc/fancysauce/credentials.json",
    user: posix.join(process.env.HOME ?? homedir(), ".config", "fancysauce", "credentials.json")
  };
}

// dist/shared/config.mjs
var INGEST_ENDPOINT = "https://ingest.preview.fancysauce.ai";
var API_ENDPOINT = "https://api.preview.fancysauce.ai";
var DEFAULT_LOGIN_STATE_DIR = join(homedir2(), ".config", "fancysauce");
function parseCredentialPathsEnv(env = process.env) {
  if (env.VITEST !== "true")
    return null;
  const raw = env.FANCYSAUCE_CREDENTIAL_PATHS;
  if (!raw)
    return null;
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed))
    return null;
  const o = parsed;
  if (typeof o.system !== "string" || typeof o.user !== "string")
    return null;
  if (o.login_state_dir !== void 0 && typeof o.login_state_dir !== "string")
    return null;
  return {
    system: o.system,
    user: o.user,
    ...typeof o.login_state_dir === "string" ? { login_state_dir: o.login_state_dir } : {}
  };
}

// dist/shared/feature-policy/features.mjs
var FEATURES = {
  // Claude recaps and Codex thread names.
  "session-summaries": ["fancytab-session-naming"],
  // The parent session ID on session.start.
  "session-links": ["fancytab-session-link"],
  // Ticket and PR references, with the legacy key as a fallback.
  "work-item-attribution": ["work-item-attribution", "fancytab-github-pr-ref"],
  // The headless attribution agent and its session names.
  "attribution-agent": ["attribution-agent"]
};
var featureKeys = Object.keys(FEATURES);

// dist/shared/feature-policy/layers/mdm.mjs
import { closeSync, fstatSync, openSync, readSync } from "node:fs";
function policyValue(policy, feature) {
  return policy.features?.[feature] ?? policy.features?.["*"];
}
var INVALID_POLICY = Object.freeze({ invalid: true });
function policyPath() {
  return process.platform === "win32" ? "C:\\ProgramData\\fancysauce\\policy.json" : "/etc/fancysauce/policy.json";
}
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function parsePolicy(raw) {
  try {
    const doc = JSON.parse(raw);
    if (!isRecord(doc) || doc.schema_version !== 1 || !isRecord(doc.features))
      return INVALID_POLICY;
    const features = {};
    for (const key of [...featureKeys, "*"]) {
      if (!Object.hasOwn(doc.features, key))
        continue;
      const value = doc.features[key];
      if (value !== "allow" && value !== "deny")
        return INVALID_POLICY;
      features[key] = value;
    }
    return { features };
  } catch {
    return INVALID_POLICY;
  }
}
function readPolicy(path = policyPath()) {
  try {
    const fd = openSync(path, "r");
    try {
      const info = fstatSync(fd);
      if (!info.isFile() || info.size === 0)
        return INVALID_POLICY;
      const raw = Buffer.allocUnsafe(info.size + 1);
      const bytesRead = readSync(fd, raw, 0, raw.length, 0);
      if (bytesRead !== info.size)
        return INVALID_POLICY;
      return parsePolicy(new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(raw.subarray(0, bytesRead)));
    } finally {
      closeSync(fd);
    }
  } catch (error) {
    return error.code === "ENOENT" ? {} : INVALID_POLICY;
  }
}

// dist/shared/whoami/credential.mjs
import { readFileSync, statSync } from "node:fs";
import { posix as posix2, win32 as win323 } from "node:path";

// dist/shared/hash.mjs
import { createHash, createHmac } from "node:crypto";
function sha256Hex(input) {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

// dist/shared/whoami/credential.mjs
var FINGERPRINT_HEX_CHARS = 12;
function whoamiCredentialPaths(env = process.env) {
  const parsed = parseCredentialPathsEnv(env);
  return parsed ? { system: parsed.system, user: parsed.user } : credentialPaths();
}
function pathFlavor() {
  return process.platform === "win32" ? win323 : posix2;
}
function resolveCredentialSync(opts = {}) {
  const paths = opts.paths ?? whoamiCredentialPaths();
  const env = opts.env ?? process.env;
  const sys = readOneSync(paths.system);
  if (sys.kind === "ok")
    return withFingerprint("system", sys.token, sys.apiEndpoint, sys.ingestEndpoint);
  if (sys.kind === "malformed")
    return null;
  const usr = readOneSync(paths.user);
  if (usr.kind === "ok")
    return withFingerprint("user", usr.token, usr.apiEndpoint, usr.ingestEndpoint);
  if (usr.kind === "malformed")
    return null;
  const tenantKey = ingestTokenFromEnv(env);
  if (KEY_RE.test(tenantKey))
    return withFingerprint("env_tenant_key", tenantKey, null);
  const apiKey = env.FANCYSAUCE_API_KEY;
  if (apiKey)
    return withFingerprint("env_api_key", apiKey, null);
  return null;
}
function fingerprintOf(token) {
  return sha256Hex(token).slice(0, FINGERPRINT_HEX_CHARS);
}
function withFingerprint(tier, token, apiEndpoint, ingestEndpoint) {
  return {
    tier,
    token,
    apiEndpoint,
    fingerprint: fingerprintOf(token),
    ...ingestEndpoint !== void 0 ? { ingestEndpoint } : {}
  };
}
function readOneSync(path) {
  let raw;
  try {
    raw = readFileSync(path, "utf8");
  } catch (err) {
    if (err.code === "ENOENT")
      return { kind: "absent" };
    return { kind: "malformed" };
  }
  if (process.platform !== "win32") {
    try {
      if (permissiveModeReason(statSync(path).mode) !== null)
        return { kind: "malformed" };
    } catch {
      return { kind: "malformed" };
    }
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { kind: "malformed" };
  }
  const v = validateCredentialFile(parsed);
  if (v.kind !== "ok")
    return { kind: "malformed" };
  return {
    kind: "ok",
    token: v.cred.credential,
    apiEndpoint: v.cred.api_endpoint ?? null,
    ...v.cred.endpoint !== void 0 ? { ingestEndpoint: v.cred.endpoint } : {}
  };
}

// dist/shared/whoami/cache.mjs
import { closeSync as closeSync2, mkdirSync, openSync as openSync2, readFileSync as readFileSync2, readdirSync, renameSync, rmSync, statSync as statSync2, writeSync } from "node:fs";
import { createHash as createHash2, randomBytes } from "node:crypto";
var WHOAMI_SCHEMA_VERSION = 1;
var SUCCESS_TTL_MS = 6 * 60 * 60 * 1e3;
var ERROR_TTL_MS = 15 * 60 * 1e3;
var CACHE_PREFIX = "whoami-cache-";
var CACHE_SUFFIX = ".json";
var TMP_ORPHAN_MAX_AGE_MS = 60 * 60 * 1e3;
function whoamiCachePath(fingerprint, opts = {}) {
  const p = pathFlavor();
  const endpoint = opts.apiEndpoint ?? API_ENDPOINT;
  const endpointFingerprint = createHash2("sha256").update(endpoint, "utf8").digest("hex").slice(0, 12);
  return p.join(credentialDir(opts), `${CACHE_PREFIX}${fingerprint}-${endpointFingerprint}${CACHE_SUFFIX}`);
}
function legacyWhoamiCachePath(fingerprint, opts = {}) {
  return pathFlavor().join(credentialDir(opts), `${CACHE_PREFIX}${fingerprint}${CACHE_SUFFIX}`);
}
function credentialDir(opts = {}) {
  if (opts.dir !== void 0)
    return opts.dir;
  return pathFlavor().dirname(whoamiCredentialPaths().user);
}
function readWhoamiCacheAnyAge(fingerprint, opts = {}) {
  let entry;
  try {
    const parsed = JSON.parse(readFileSync2(whoamiCachePath(fingerprint, opts), "utf8"));
    const validated = validateEntry(parsed);
    if (validated === null)
      return null;
    entry = validated;
  } catch (error) {
    if (error.code !== "ENOENT")
      return null;
    try {
      const parsed = JSON.parse(readFileSync2(legacyWhoamiCachePath(fingerprint, opts), "utf8"));
      if (typeof parsed === "object" && parsed !== null && Object.prototype.hasOwnProperty.call(parsed, "error"))
        return null;
      const legacy = validateEntry(parsed);
      if (legacy === null || legacy.result === void 0 || legacy.error !== void 0)
        return null;
      const binding = legacy.grant_binding;
      if (binding === void 0 || binding.api_endpoint !== (opts.apiEndpoint ?? API_ENDPOINT) || binding.ingest_endpoint !== (opts.ingestEndpoint ?? INGEST_ENDPOINT))
        return null;
      entry = legacy;
    } catch {
      return null;
    }
  }
  if (entry.credential_fingerprint !== fingerprint)
    return null;
  return entry;
}
function validateEntry(v) {
  if (typeof v !== "object" || v === null)
    return null;
  const o = v;
  if (o.schema_version !== WHOAMI_SCHEMA_VERSION)
    return null;
  if (typeof o.fetched_at !== "number")
    return null;
  if (typeof o.credential_fingerprint !== "string")
    return null;
  const result = o.result === void 0 ? void 0 : parseWhoamiResult(o.result);
  const error = parseErrorKind(o.error);
  if (result === void 0 && error === void 0)
    return null;
  const hasPluginFlagsTimestamp = o.plugin_flags_fetched_at !== void 0;
  const pluginFlagsFetchedAt = typeof o.plugin_flags_fetched_at === "number" ? o.plugin_flags_fetched_at : void 0;
  const pluginFlags = hasPluginFlagsTimestamp && pluginFlagsFetchedAt === void 0 ? void 0 : parsePluginFlags(o.plugin_flags);
  const grantBinding = parseGrantBinding(o.grant_binding);
  if (o.grant_binding !== void 0 && grantBinding === void 0)
    return null;
  return {
    schema_version: WHOAMI_SCHEMA_VERSION,
    fetched_at: o.fetched_at,
    credential_fingerprint: o.credential_fingerprint,
    ...result !== void 0 ? { result } : {},
    ...error !== void 0 ? { error } : {},
    ...pluginFlags !== void 0 ? {
      plugin_flags: pluginFlags,
      ...pluginFlagsFetchedAt !== void 0 ? { plugin_flags_fetched_at: pluginFlagsFetchedAt } : {}
    } : {},
    ...grantBinding !== void 0 ? { grant_binding: grantBinding } : {}
  };
}
function parseGrantBinding(value) {
  if (typeof value !== "object" || value === null || Array.isArray(value))
    return void 0;
  const o = value;
  if (typeof o.api_endpoint !== "string" || typeof o.ingest_endpoint !== "string" || typeof o.tenant_assertion !== "string") {
    return void 0;
  }
  return {
    api_endpoint: o.api_endpoint,
    ingest_endpoint: o.ingest_endpoint,
    tenant_assertion: o.tenant_assertion
  };
}
function parsePluginFlags(v) {
  if (typeof v !== "object" || v === null || Array.isArray(v))
    return void 0;
  const out = {};
  for (const [key, value] of Object.entries(v)) {
    if (typeof value === "boolean")
      out[key] = value;
  }
  return out;
}
function parseErrorKind(v) {
  return v === "rejected" || v === "rate_limited" || v === "server" || v === "transport" ? v : void 0;
}
function parseWhoamiResult(v) {
  if (typeof v !== "object" || v === null)
    return void 0;
  const o = v;
  if (typeof o.logged_in !== "boolean")
    return void 0;
  if (typeof o.tenant_id !== "string")
    return void 0;
  const user = parseUser(o.user);
  if (user === void 0)
    return void 0;
  const key = parseKey(o.key);
  if (key === void 0)
    return void 0;
  const pluginFlags = parsePluginFlags(o.plugin_flags);
  return {
    logged_in: o.logged_in,
    user,
    tenant_id: o.tenant_id,
    key,
    ...pluginFlags !== void 0 ? { plugin_flags: pluginFlags } : {}
  };
}
function parseUser(v) {
  if (v === null)
    return null;
  if (typeof v !== "object")
    return void 0;
  const o = v;
  if (typeof o.id !== "string")
    return void 0;
  const name = o.name === null || typeof o.name === "string" ? o.name : void 0;
  if (name === void 0)
    return void 0;
  const email = o.email_masked === null || typeof o.email_masked === "string" ? o.email_masked : void 0;
  if (email === void 0)
    return void 0;
  return { id: o.id, name, email_masked: email };
}
function parseKey(v) {
  if (typeof v !== "object" || v === null)
    return void 0;
  const o = v;
  if (typeof o.id !== "string")
    return void 0;
  if (typeof o.env !== "string")
    return void 0;
  if (o.scope !== null && typeof o.scope !== "string")
    return void 0;
  if (typeof o.user_resolution_mode !== "string")
    return void 0;
  if (typeof o.vended_via !== "string")
    return void 0;
  if (typeof o.source_type !== "string")
    return void 0;
  if (typeof o.superseded !== "boolean")
    return void 0;
  return {
    id: o.id,
    env: o.env,
    scope: o.scope,
    user_resolution_mode: o.user_resolution_mode,
    vended_via: o.vended_via,
    source_type: o.source_type,
    superseded: o.superseded
  };
}

// dist/shared/feature-policy/layers/server.mjs
var PLUGIN_FLAGS_MAX_AGE_MS = 24 * 60 * 60 * 1e3;
var NO_PLUGIN_FLAGS = Object.freeze({});
function readPluginFlags(opts = {}) {
  const resolved = resolveCredentialSync({
    ...opts.paths !== void 0 ? { paths: opts.paths } : {},
    ...opts.env !== void 0 ? { env: opts.env } : {}
  });
  if (resolved === null)
    return NO_PLUGIN_FLAGS;
  const cacheOpts = {
    apiEndpoint: opts.apiEndpoint ?? resolved.apiEndpoint ?? API_ENDPOINT,
    ingestEndpoint: opts.ingestEndpoint ?? resolved.ingestEndpoint ?? INGEST_ENDPOINT,
    ...opts.dir !== void 0 ? { dir: opts.dir } : {}
  };
  const entry = readWhoamiCacheAnyAge(resolved.fingerprint, cacheOpts);
  if (!matchesGrantBinding(entry, opts))
    return NO_PLUGIN_FLAGS;
  return freshFlags(entry, opts.now ?? Date.now());
}
function freshFlags(entry, now) {
  const fetchedAt = entry?.plugin_flags_fetched_at;
  if (entry?.plugin_flags === void 0 || fetchedAt === void 0)
    return NO_PLUGIN_FLAGS;
  if (!Number.isFinite(fetchedAt) || fetchedAt > now || now - fetchedAt > PLUGIN_FLAGS_MAX_AGE_MS) {
    return NO_PLUGIN_FLAGS;
  }
  return entry.plugin_flags;
}
function metadataGrantFlags(opts) {
  const resolved = resolveCredentialSync({
    ...opts.paths !== void 0 ? { paths: opts.paths } : {},
    ...opts.env !== void 0 ? { env: opts.env } : {}
  });
  if (resolved === null)
    return "no_credential";
  if (opts.credentialFingerprint !== void 0 && resolved.fingerprint !== opts.credentialFingerprint)
    return "credential_changed";
  const cacheOpts = {
    apiEndpoint: opts.apiEndpoint ?? resolved.apiEndpoint ?? API_ENDPOINT,
    ingestEndpoint: opts.ingestEndpoint ?? resolved.ingestEndpoint ?? INGEST_ENDPOINT,
    ...opts.dir !== void 0 ? { dir: opts.dir } : {}
  };
  const entry = readWhoamiCacheAnyAge(resolved.fingerprint, cacheOpts);
  const tenant = opts.expectedTenantId ?? entry?.result?.tenant_id ?? entry?.grant_binding?.tenant_assertion;
  if (!tenant)
    return "no_tenant";
  if (resolved.ingestEndpoint !== void 0 && opts.ingestEndpoint !== void 0 && resolved.ingestEndpoint !== opts.ingestEndpoint)
    return "grant_unbound";
  if (entry?.grant_binding === void 0 || opts.apiEndpoint !== void 0 && entry.grant_binding.api_endpoint !== opts.apiEndpoint || opts.ingestEndpoint !== void 0 && entry.grant_binding.ingest_endpoint !== opts.ingestEndpoint)
    return "grant_unbound";
  if (entry.result !== void 0 && entry.grant_binding.tenant_assertion !== entry.result.tenant_id || opts.expectedTenantId !== void 0 && entry.grant_binding.tenant_assertion !== opts.expectedTenantId)
    return "tenant_mismatch";
  return freshFlags(entry, opts.now ?? Date.now());
}
function matchesGrantBinding(entry, opts) {
  const bound = opts.apiEndpoint !== void 0 || opts.ingestEndpoint !== void 0 || opts.expectedTenantId !== void 0;
  if (!bound)
    return true;
  if (entry?.grant_binding === void 0)
    return false;
  if (opts.apiEndpoint !== void 0 && entry.grant_binding.api_endpoint !== opts.apiEndpoint)
    return false;
  if (opts.ingestEndpoint !== void 0 && entry.grant_binding.ingest_endpoint !== opts.ingestEndpoint)
    return false;
  if (entry.result !== void 0 && entry.grant_binding.tenant_assertion !== entry.result.tenant_id)
    return false;
  if (opts.expectedTenantId !== void 0 && entry.grant_binding.tenant_assertion !== opts.expectedTenantId)
    return false;
  return true;
}

// dist/shared/feature-policy/resolve.mjs
function policyLayers(policy) {
  return [{ name: "mdm-policy", valueFor: (feature) => policyValue(policy, feature) }];
}
function resolveFeature(feature, flags, policy) {
  if (policy.invalid)
    return { feature, on: false, decidedBy: "invalid-policy" };
  const key = FEATURES[feature].find((key2) => Object.hasOwn(flags, key2));
  const serverOn = key !== void 0 && flags[key] === true;
  for (const layer of policyLayers(policy)) {
    const value = layer.valueFor(feature);
    if (value === "deny")
      return { feature, on: false, decidedBy: layer.name };
    if (value === "allow" && serverOn)
      return { feature, on: true, decidedBy: layer.name };
    if (value === "allow")
      break;
  }
  return { feature, on: serverOn, decidedBy: "server-flag" };
}
function featureDecisions(flags, policy) {
  return Object.fromEntries(featureKeys.map((feature) => [feature, resolveFeature(feature, flags, policy)]));
}
function readFeatures(opts, policy) {
  return featureDecisions(readPluginFlags(opts), policy);
}
function metadataGrantResolution(opts, policy) {
  const flags = metadataGrantFlags(opts);
  if (typeof flags === "string")
    return flags;
  return resolveFeature("session-summaries", flags, policy);
}

// dist/shared/is-main-module.mjs
import { fileURLToPath } from "node:url";
import { posix as posix3, win32 as win324 } from "node:path";
import { realpathSync } from "node:fs";
function isMainModule(importMetaUrl, argv1, platform = process.platform) {
  if (typeof argv1 !== "string" || argv1.length === 0)
    return false;
  const windows = platform === "win32";
  try {
    const modulePath = real(fileURLToPath(importMetaUrl, { windows }));
    const scriptPath = real((windows ? win324 : posix3).resolve(argv1));
    return windows ? modulePath.toLowerCase() === scriptPath.toLowerCase() : modulePath === scriptPath;
  } catch {
    return false;
  }
}
function real(p) {
  try {
    return realpathSync(p);
  } catch {
    return p;
  }
}

// dist/shared/bin/policy-status.mjs
function runPolicyStatus(opts = {}) {
  const env = opts.env ?? process.env;
  const stdout = opts.stdout ?? ((text) => process.stdout.write(text));
  const path = opts.testPolicyPath ?? policyPath();
  const policy = readPolicy(path);
  const credential = resolveCredentialSync({ env });
  const binding = {
    env,
    apiEndpoint: credential?.apiEndpoint ?? API_ENDPOINT,
    ingestEndpoint: credential?.ingestEndpoint ?? INGEST_ENDPOINT
  };
  const features = readFeatures({ env }, policy);
  const bound = readFeatures(binding, policy);
  const grant = metadataGrantResolution(binding, policy);
  const summaries = typeof grant === "string" ? resolveFeature("session-summaries", {}, policy) : grant;
  stdout(`Policy file: ${path}
`);
  if (policy.invalid)
    stdout("Policy is invalid or unreadable\n");
  for (const feature of featureKeys) {
    const decision = feature === "session-summaries" ? summaries : feature === "attribution-agent" ? bound[feature] : features[feature];
    stdout(`${feature}: ${decision.on ? "on" : "off"} (${decision.decidedBy})
`);
  }
}
if (isMainModule(import.meta.url, process.argv[1]))
  runPolicyStatus();
export {
  runPolicyStatus
};
