// Drone DB — core model (Betaflight 4.0 to 2026.12; per-version data in versions/*.json)
// Values are stored in firmware/CLI units; the UI converts for display.

const F = Math.fround;

const BASE_LOOKUPS = {
  simplified_pids_mode: ["OFF", "RP", "RPY"],
  iterm_relax: ["OFF", "RP", "RPY", "RP_INC", "RPY_INC"],
  iterm_relax_type: ["GYRO", "SETPOINT"],
  feedforward_averaging: ["OFF", "2_POINT", "3_POINT", "4_POINT"],
  tpa_mode: ["PD", "D"],
  iterm_rotation: ["OFF", "ON"],
  simplified_dterm_filter: ["OFF", "ON"],
  simplified_gyro_filter: ["OFF", "ON"],
  gyro_lpf1_type: ["PT1", "BIQUAD", "PT2", "PT3"],
  gyro_lpf2_type: ["PT1", "BIQUAD", "PT2", "PT3"],
  dterm_lpf1_type: ["PT1", "BIQUAD", "PT2", "PT3"],
  dterm_lpf2_type: ["PT1", "BIQUAD", "PT2", "PT3"],
  rates_type: ["BETAFLIGHT", "RACEFLIGHT", "KISS", "ACTUAL", "QUICK"],
  throttle_limit_type: ["OFF", "SCALE", "CLIP"],
};
const LOOKUPS = Object.assign({}, BASE_LOOKUPS);

// Which CLI context each key lives in
const PID_PROFILE_KEYS = [
  "simplified_pids_mode", "simplified_master_multiplier", "simplified_i_gain", "simplified_d_gain",
  "simplified_pi_gain", "simplified_d_max_gain", "simplified_feedforward_gain", "simplified_pitch_d_gain",
  "simplified_pitch_pi_gain",
  "p_roll", "i_roll", "d_roll", "f_roll", "p_pitch", "i_pitch", "d_pitch", "f_pitch",
  "p_yaw", "i_yaw", "d_yaw", "f_yaw", "d_max_roll", "d_max_pitch", "d_max_yaw",
  "angle_p_gain", "horizon_level_strength", "horizon_limit_sticks", "angle_limit",
  "feedforward_jitter_factor", "feedforward_smooth_factor", "feedforward_averaging", "feedforward_boost",
  "feedforward_max_rate_limit", "feedforward_transition",
  "tpa_mode", "tpa_rate", "tpa_breakpoint",
  "iterm_relax", "iterm_relax_type", "iterm_relax_cutoff", "anti_gravity_gain", "iterm_rotation",
  "d_max_gain", "d_max_advance",
  "throttle_boost", "motor_output_limit", "dyn_idle_min_rpm", "vbat_sag_compensation", "thrust_linear",
  "simplified_dterm_filter", "simplified_dterm_filter_multiplier",
  "dterm_lpf1_type", "dterm_lpf1_static_hz", "dterm_lpf1_dyn_min_hz", "dterm_lpf1_dyn_max_hz", "dterm_lpf1_dyn_expo",
  "dterm_lpf2_type", "dterm_lpf2_static_hz", "dterm_notch_hz", "dterm_notch_cutoff", "yaw_lowpass_hz",
];
const MASTER_KEYS = [
  "simplified_gyro_filter", "simplified_gyro_filter_multiplier",
  "gyro_lpf1_type", "gyro_lpf1_static_hz", "gyro_lpf1_dyn_min_hz", "gyro_lpf1_dyn_max_hz",
  "gyro_lpf2_type", "gyro_lpf2_static_hz",
  "gyro_notch1_hz", "gyro_notch1_cutoff", "gyro_notch2_hz", "gyro_notch2_cutoff",
  "dyn_notch_count", "dyn_notch_q", "dyn_notch_min_hz", "dyn_notch_max_hz",
  "rpm_filter_harmonics", "rpm_filter_min_hz", "rpm_filter_q", "rpm_filter_fade_range_hz", "rpm_filter_weights",
];
const RATE_PROFILE_KEYS = [
  "rates_type", "roll_rc_rate", "pitch_rc_rate", "yaw_rc_rate", "roll_srate", "pitch_srate", "yaw_srate",
  "roll_expo", "pitch_expo", "yaw_expo", "thr_mid", "thr_expo", "throttle_limit_type", "throttle_limit_percent",
];

// ---------- Betaflight versions ----------
// Each version: { id, label, alias: {canonicalKey: cliName}, extras: [[cliName, tab]], settings: {cliName: {v, min, max, values, scope}} }
// Canonical keys are the 2026.12 names. "d_max_<axis>" is the 4th D column: D Max (2025.12+) or D Min (4.0–4.5).
const VERSIONS = {};
const VER_ORDER = ["2026.12", "2026.6", "2025.12", "4.5", "4.4", "4.3", "4.2", "4.1", "4.0"];
const LATEST = "2026.12";
let CUR = LATEST;
function registerVersion(d) {
  const rev = {}; for (const k in d.alias) rev[d.alias[k]] = k;
  const lk = {};
  for (const k in d.alias) { const s = d.settings[d.alias[k]]; if (s && s.values) lk[k] = s.values; }
  for (const [c] of d.extras || []) { const s = d.settings[c]; if (s && s.values) lk[c] = s.values; }
  const n = VER_ORDER.indexOf(d.id);
  d.rev = rev; d.lookups = lk;
  d.simp = d.alias.simplified_pids_mode ? (d.alias.d_max_roll === "d_min_roll" ? "dmin" : "dmax") : null;
  d.dsem = d.alias.d_max_roll === "d_min_roll" || !d.alias.d_max_roll ? "dmin" : "dmax";
  d.rank = n < 0 ? 0 : VER_ORDER.length - n;
  VERSIONS[d.id] = d;
}
const vdata = (v) => VERSIONS[v] || VERSIONS[LATEST] || null;
const knownVersion = (v) => !!VERSIONS[v];
function useVersion(v) {
  CUR = VERSIONS[v] ? v : (VERSIONS[LATEST] ? LATEST : v);
  for (const k of Object.keys(LOOKUPS)) delete LOOKUPS[k];
  Object.assign(LOOKUPS, BASE_LOOKUPS, (vdata(CUR) || {}).lookups || {});
  return CUR;
}
const has = (k, v = CUR) => { const d = vdata(v); if (!d) return true; return k in d.alias || (d.extras || []).some((e) => e[0] === k); };
const cliName = (k, v = CUR) => { const d = vdata(v); return d && d.alias[k] ? d.alias[k] : k; };
const extrasOf = (v = CUR, tab) => ((vdata(v) || {}).extras || []).filter((e) => !tab || e[1] === tab).map((e) => e[0]);
const settingOf = (k, v = CUR) => { const d = vdata(v); return d ? d.settings[cliName(k, v)] : null; };
function versionList() { return VER_ORDER.filter((v) => VERSIONS[v]).map((v) => ({ id: v, label: VERSIONS[v].label })); }
function parseDefault(s) {
  if (!s) return undefined;
  const raw = String(s.v);
  if (s.values) { const i = s.values.indexOf(raw.toUpperCase()); return i >= 0 ? i : 0; }
  if (s.array || raw.includes(",")) return raw.split(",").map((x) => parseInt(x, 10) || 0);
  const n = parseFloat(raw); return Number.isFinite(n) ? Math.round(n) : undefined;
}

// Firmware defaults (identical between 2025.12 and 2026.12 except where noted)
function bfDefaults(version) {
  const d = {
    simplified_pids_mode: 2, simplified_master_multiplier: 100, simplified_i_gain: 100, simplified_d_gain: 100,
    simplified_pi_gain: 100, simplified_d_max_gain: 100, simplified_feedforward_gain: 100,
    simplified_pitch_d_gain: 100, simplified_pitch_pi_gain: 100,
    p_roll: 45, i_roll: 80, d_roll: 30, f_roll: 120,
    p_pitch: 47, i_pitch: 84, d_pitch: 34, f_pitch: 125,
    p_yaw: 45, i_yaw: 80, d_yaw: 0, f_yaw: 120,
    d_max_roll: 40, d_max_pitch: 46, d_max_yaw: 0,
    angle_p_gain: 50, horizon_level_strength: 75, horizon_limit_sticks: 75, angle_limit: 60,
    feedforward_jitter_factor: 7, feedforward_smooth_factor: 65, feedforward_averaging: 1, feedforward_boost: 15,
    feedforward_max_rate_limit: 90, feedforward_transition: 0,
    tpa_mode: 1, tpa_rate: 65, tpa_breakpoint: 1350,
    iterm_relax: 1, iterm_relax_type: 1, iterm_relax_cutoff: 15, anti_gravity_gain: 80, iterm_rotation: 0,
    d_max_gain: version === "2025.12" ? 37 : 0, d_max_advance: version === "2025.12" ? 20 : 35,
    throttle_boost: 5, motor_output_limit: 100, dyn_idle_min_rpm: 0, vbat_sag_compensation: 0, thrust_linear: 0,
    simplified_dterm_filter: 1, simplified_dterm_filter_multiplier: 100,
    dterm_lpf1_type: 0, dterm_lpf1_static_hz: 75, dterm_lpf1_dyn_min_hz: 75, dterm_lpf1_dyn_max_hz: 150,
    dterm_lpf1_dyn_expo: 5, dterm_lpf2_type: 0, dterm_lpf2_static_hz: 150, dterm_notch_hz: 0, dterm_notch_cutoff: 0,
    yaw_lowpass_hz: 100,
    simplified_gyro_filter: 1, simplified_gyro_filter_multiplier: 100,
    gyro_lpf1_type: 0, gyro_lpf1_static_hz: 250, gyro_lpf1_dyn_min_hz: 250, gyro_lpf1_dyn_max_hz: 500,
    gyro_lpf2_type: 0, gyro_lpf2_static_hz: 500,
    gyro_notch1_hz: 0, gyro_notch1_cutoff: 0, gyro_notch2_hz: 0, gyro_notch2_cutoff: 0,
    dyn_notch_count: 3, dyn_notch_q: 300, dyn_notch_min_hz: 100, dyn_notch_max_hz: 600,
    rpm_filter_harmonics: 3, rpm_filter_min_hz: 100, rpm_filter_q: 500, rpm_filter_fade_range_hz: 50,
    rpm_filter_weights: [100, 100, 100],
    rates_type: 3, roll_rc_rate: 7, pitch_rc_rate: 7, yaw_rc_rate: 7, roll_srate: 67, pitch_srate: 67, yaw_srate: 67,
    roll_expo: 0, pitch_expo: 0, yaw_expo: 0, thr_mid: 50, thr_expo: 0, throttle_limit_type: 0,
    throttle_limit_percent: 100,
  };
  const vd = VERSIONS[version];
  if (vd) {
    for (const k in vd.alias) { const v = parseDefault(vd.settings[vd.alias[k]]); if (v !== undefined) d[k] = k === "rpm_filter_weights" ? v.concat([0, 0, 0]).slice(0, 3) : v; }
    for (const [c] of vd.extras || []) { const v = parseDefault(vd.settings[c]); if (v !== undefined) d[c] = v; }
  }
  return d;
}

// A new sheet: firmware defaults + wobble-test rates (Actual 200 / 200 / 0 on all axes)
function sheetDefaults(version) {
  const d = bfDefaults(version);
  const rt = (VERSIONS[version] && VERSIONS[version].lookups.rates_type) || BASE_LOOKUPS.rates_type;
  if (rt.indexOf("ACTUAL") < 0) return d;
  d.rates_type = rt.indexOf("ACTUAL");
  for (const a of ["roll", "pitch", "yaw"]) {
    d[a + "_rc_rate"] = 20; d[a + "_srate"] = 20; d[a + "_expo"] = 0;
  }
  return d;
}

// --- Simplified tuning, mirrored from src/main/config/simplified_tuning.c (float32 math, int truncation) ---
const clampTrunc = (v, lo, hi) => { const t = Math.trunc(v); return t < lo ? lo : t > hi ? hi : t; };
function applySimplifiedPids(s, version = CUR) {
  const vd = VERSIONS[version];
  if (vd && !vd.simp) return;
  const mode = s.simplified_pids_mode;
  if (!mode) return;
  const D0 = bfDefaults(version);
  // firmware is built with -ffast-math: x / 100.0f becomes x * 0.01f and the per-axis-invariant gains are multiplied first
  const pc = (v) => F(v * F(0.01));
  const mm = pc(s.simplified_master_multiplier), pi = pc(s.simplified_pi_gain), dg = pc(s.simplified_d_gain);
  const ff = pc(s.simplified_feedforward_gain), ig = pc(s.simplified_i_gain), dm = pc(s.simplified_d_max_gain);
  const dminForm = vd && vd.simp === "dmin";
  const axes = ["roll", "pitch", "yaw"];
  for (let i = 0; i <= mode; i++) {
    const ax = axes[i];
    const pd = i === 1 ? pc(s.simplified_pitch_d_gain) : 1;
    const ppi = i === 1 ? pc(s.simplified_pitch_pi_gain) : 1;
    const P = D0["p_" + ax], I = D0["i_" + ax], D = D0["d_" + ax], FF = D0["f_" + ax], d4 = D0["d_max_" + ax];
    s["p_" + ax] = clampTrunc(F(P * F(mm * F(pi * ppi))), 0, 250);
    s["i_" + ax] = clampTrunc(F(I * F(mm * F(pi * F(ig * ppi)))), 0, 250);
    s["f_" + ax] = clampTrunc(F(FF * F(mm * F(ppi * ff))), 0, 1000);
    if (dminForm) {
      // 4.3–4.5: D (max) from the D Min default and the "dmin ratio" slider; D Min = scaled default
      const R = d4 > 0 ? F(1 + F(F(F(D - d4) / d4) * dm)) : 1;
      s["d_" + ax] = clampTrunc(F(d4 * F(mm * F(dg * F(pd * R)))), 0, 250);
      s["d_max_" + ax] = clampTrunc(F(d4 * F(mm * F(dg * pd))), 0, 250);
    } else {
      s["d_" + ax] = clampTrunc(F(D * F(mm * F(dg * pd))), 0, 250);
      const G = d4 > 0 ? F(dm + F(F(F(1 - dm) * D) / d4)) : 1;
      s["d_max_" + ax] = clampTrunc(F(d4 * F(mm * F(dg * F(pd * G)))), 0, 250);
    }
  }
}

// integer math as in firmware: DEFAULT * multiplier / 100
function applySimplifiedDterm(s, version = CUR) {
  const vd = VERSIONS[version]; if (vd && !vd.alias.simplified_dterm_filter) return;
  if (!s.simplified_dterm_filter) return;
  const m = s.simplified_dterm_filter_multiplier, D0 = bfDefaults(version);
  const c = (v, hi) => Math.min(Math.max(Math.floor(v * m / 100), 0), hi);
  if (s.dterm_lpf1_dyn_min_hz) { s.dterm_lpf1_dyn_min_hz = c(D0.dterm_lpf1_dyn_min_hz, 1000); s.dterm_lpf1_dyn_max_hz = c(D0.dterm_lpf1_dyn_max_hz, 1000); }
  if (s.dterm_lpf1_static_hz) s.dterm_lpf1_static_hz = c(D0.dterm_lpf1_dyn_min_hz, 1000);
  if (s.dterm_lpf2_static_hz) s.dterm_lpf2_static_hz = c(D0.dterm_lpf2_static_hz, 1000);
}
function applySimplifiedGyro(s, version = CUR) {
  const vd = VERSIONS[version]; if (vd && !vd.alias.simplified_gyro_filter) return;
  if (!s.simplified_gyro_filter) return;
  const m = s.simplified_gyro_filter_multiplier, D0 = bfDefaults(version);
  const c = (v, hi) => Math.min(Math.max(Math.floor(v * m / 100), 0), hi);
  if (s.gyro_lpf1_dyn_min_hz) { s.gyro_lpf1_dyn_min_hz = c(D0.gyro_lpf1_dyn_min_hz, 1000); s.gyro_lpf1_dyn_max_hz = c(D0.gyro_lpf1_dyn_max_hz, 1000); }
  if (s.gyro_lpf1_static_hz) s.gyro_lpf1_static_hz = c(D0.gyro_lpf1_dyn_min_hz, 1000);
  if (s.gyro_lpf2_static_hz) s.gyro_lpf2_static_hz = c(D0.gyro_lpf2_static_hz, 1000);
}

// Move a state from one firmware version to another: same settings keep their value (lookups by name),
// the D / D Min / D Max columns follow their meaning, settings the target lacks get its defaults.
function convertState(s, from, to) {
  if (from === to) return Object.assign({}, s);
  const out = bfDefaults(to), A = VERSIONS[from], Bv = VERSIONS[to];
  const lkA = (A && A.lookups) || BASE_LOOKUPS, lkB = (Bv && Bv.lookups) || BASE_LOOKUPS;
  for (const k of Object.keys(s)) {
    if (!(k in out) || (Bv && !has(k, to)) || (A && !has(k, from))) continue;
    if (lkA[k] && lkB[k]) { const name = lkA[k][s[k]]; const j = lkB[k].indexOf(name); if (j >= 0) out[k] = j; continue; }
    let val = Array.isArray(s[k]) ? s[k].slice() : s[k];
    const sa = A && A.settings[cliName(k, from)], sb = Bv && Bv.settings[cliName(k, to)];
    if (k === "anti_gravity_gain" && sa && sb && sa.max !== undefined && sb.max !== undefined) {
      if (sa.max <= 1000 && sb.max > 1000) val = val * 100; else if (sa.max > 1000 && sb.max <= 1000) val = Math.round(val / 100);
    }
    if (sb && sb.min !== undefined && typeof val === "number" && (val < sb.min || val > sb.max)) continue; // out of range there: keep its default
    out[k] = val;
  }
  const semA = A ? A.dsem : "dmax", semB = Bv ? Bv.dsem : "dmax";
  if (semA !== semB) for (const ax of ["roll", "pitch", "yaw"]) {
    const d = s["d_" + ax], d4 = s["d_max_" + ax];
    if (d4 > 0) { out["d_" + ax] = d4; out["d_max_" + ax] = d; } // swap: the low value moves to D (2025.12+) or to D Min (≤4.5)
  }
  return out;
}

// --- full CLI backups (diff all / dump): every line, so two backups can be compared ---
const ONE_ARG = new Set(["name", "mixer", "map", "board_name", "manufacturer_id"]);
const KEY_ARGS = { resource: 3, vtxtable: 3, mode_color: 3, dma: 3 };
function backupLines(text) {
  const out = new Map(); let sec = "master", restoring = false;
  for (const raw of String(text || "").split(/\r?\n/)) {
    const line = raw.trim(); if (!line) continue;
    if (/^#\s*restore original/i.test(line)) { restoring = true; continue; }
    if (line.startsWith("#")) continue;
    const t = line.split(/\s+/), c = t[0].toLowerCase();
    if (c === "profile" || c === "rateprofile") {
      if (restoring) out.set("active " + c, { sec: "master", key: c === "profile" ? "active PID profile" : "active rate profile", val: t[1] || "0", line });
      else sec = c + " " + (t[1] || "0");
      restoring = false; continue;
    }
    if (["batch", "defaults", "save", "diff", "dump", "exit", "mcu_id", "signature", "status", "version"].includes(c)) continue;
    let key, val;
    if (c === "set") { const m = line.match(/^set\s+(\S+)\s*=\s*(.*)$/i); if (!m) continue; key = m[1].toLowerCase(); val = m[2].trim(); }
    else if (c === "feature" || c === "beacon") { const f = t[1] || ""; key = c + " " + f.replace(/^-/, ""); val = f.startsWith("-") ? "off" : "on"; }
    else if (ONE_ARG.has(c)) { key = c; val = t.slice(1).join(" "); }
    else { const n = KEY_ARGS[c] || 2; key = t.slice(0, n).join(" "); val = t.slice(n).join(" ") || "on"; }
    out.set(sec + "|" + key, { sec, key, val, line });
  }
  return out;
}
function compareBackups(a, b) {
  const A = backupLines(a), B = backupLines(b), rows = [];
  for (const [k, x] of B) { const y = A.get(k); if (!y) rows.push({ sec: x.sec, key: x.key, a: null, b: x.val }); else if (y.val !== x.val) rows.push({ sec: x.sec, key: x.key, a: y.val, b: x.val }); }
  for (const [k, y] of A) if (!B.has(k)) rows.push({ sec: y.sec, key: y.key, a: y.val, b: null });
  const so = (s) => (s === "master" ? 0 : s.startsWith("profile") ? 1 : 2);
  return rows.sort((p, q) => so(p.sec) - so(q.sec) || p.sec.localeCompare(q.sec));
}
function backupInfo(text) {
  const t = String(text || ""), v = detectVersion(t);
  const bm = t.match(/^board_name\s+(\S+)/m) || t.match(/board_name:\s*(\S+)/i) || t.match(/Betaflight\s*\/\s*(\S+)/i);
  const cm = t.match(/^set\s+craft_name\s*=\s*(.+)$/m) || t.match(/^name\s+(.+)$/m);
  const kind = /^#\s*dump/im.test(t) ? "dump" : /^#\s*diff\s+all/im.test(t) ? "diff all" : /^#\s*diff/im.test(t) ? "diff" : "CLI";
  return { version: v, board: bm ? bm[1].replace(/,$/, "") : "", craft: cm ? cm[1].trim() : "", kind, lines: backupLines(t).size };
}

// --- moving a tune to another Betaflight version: what is renamed, dropped, new or reset ---
const fmtIn = (k, val, v) => { const d = vdata(v), lk = (d && d.lookups && d.lookups[k]) || (!d && BASE_LOOKUPS[k]); if (Array.isArray(val)) return val.join(","); return lk && lk[val] !== undefined ? lk[val] : String(val); };
const keysOf = (v) => { const d = vdata(v); return d ? Object.keys(d.alias).concat(extrasOf(v)) : Object.keys(bfDefaults(v)); };
function migrateReport(s, from, to) {
  const out = convertState(s, from, to), dA = bfDefaults(from), dB = bfDefaults(to);
  const A = new Set(keysOf(from)), Bk = new Set(keysOf(to));
  const semA = (vdata(from) || {}).dsem || "dmax", semB = (vdata(to) || {}).dsem || "dmax";
  const r = { state: out, from, to, renamed: [], dropped: [], added: [], reset: [], moved: [], dswap: semA !== semB, agScale: 0 };
  const sa = settingOf("anti_gravity_gain", from), sb = settingOf("anti_gravity_gain", to);
  if (sa && sb && sa.max !== undefined && sb.max !== undefined) r.agScale = sa.max <= 1000 && sb.max > 1000 ? 100 : sa.max > 1000 && sb.max <= 1000 ? 0.01 : 0;
  // settings never changed from the old default take the new version's default
  const atDef = new Set([...A].filter((k) => k in s && Bk.has(k) && k in dB && fmtIn(k, s[k], from) === fmtIn(k, dA[k], from)));
  const dk = (ax) => ["d_" + ax, "d_max_" + ax];
  if (r.dswap) for (const ax of ["roll", "pitch", "yaw"]) { const [a1, a2] = dk(ax); if (!(atDef.has(a1) && atDef.has(a2))) { atDef.delete(a1); atDef.delete(a2); } }
  atDef.forEach((k) => { out[k] = Array.isArray(dB[k]) ? dB[k].slice() : dB[k]; });
  r.newDefaults = atDef.size;
  for (const k of new Set([...A, ...Bk])) {
    if (!(k in s) && !(k in dB)) continue;
    if (atDef.has(k)) { if (cliName(k, from) !== cliName(k, to)) r.renamed.push({ k, a: cliName(k, from), b: cliName(k, to) }); continue; }
    const inA = A.has(k), inB = Bk.has(k);
    if (inA && inB) {
      if (cliName(k, from) !== cliName(k, to)) r.renamed.push({ k, a: cliName(k, from), b: cliName(k, to) });
      const va = fmtIn(k, s[k], from), vb = fmtIn(k, out[k], to);
      if (va === vb) continue;
      if (r.dswap && /^d(_max)?_(roll|pitch|yaw)$/.test(k)) { r.moved.push({ k, a: va, b: vb }); continue; }
      if (k === "anti_gravity_gain" && r.agScale) { r.moved.push({ k, a: va, b: vb, why: "scale" }); continue; }
      r.reset.push({ k, cli: cliName(k, to), a: va, b: vb });
    } else if (inA) { if (fmtIn(k, s[k], from) !== fmtIn(k, dA[k], from)) r.dropped.push({ k, cli: cliName(k, from), a: fmtIn(k, s[k], from) }); }
    else if (k in dB) r.added.push({ k, cli: cliName(k, to), b: fmtIn(k, dB[k], to) });
  }
  return r;
}

// --- CLI export ---
function fmtVal(k, v) {
  if (Array.isArray(v)) return v.join(",");
  if (LOOKUPS[k]) return LOOKUPS[k][v];
  return String(v);
}
const scopeKeys = (scope, v = CUR) => {
  const base = scope === "master" ? MASTER_KEYS : scope === "profile" ? PID_PROFILE_KEYS : RATE_PROFILE_KEYS;
  const d = vdata(v); if (!d) return base.slice();
  const ks = Object.keys(d.alias).concat(extrasOf(v)).filter((k) => { const st = d.settings[cliName(k, v)]; const sc = st && st.scope ? st.scope : (MASTER_KEYS.includes(k) ? "master" : PID_PROFILE_KEYS.includes(k) ? "profile" : RATE_PROFILE_KEYS.includes(k) ? "rateprofile" : "master"); return sc === scope; });
  return ks;
};
function toCli(s, meta) {
  const out = [];
  out.push("# Drone DB" + (meta && meta.name ? " — " + meta.name : ""));
  out.push("# Betaflight " + (meta && meta.version || LATEST) + " — applies to the ACTIVE PID profile and rate profile");
  out.push("");
  out.push("# filters (global)");
  for (const k of scopeKeys("master")) out.push(`set ${cliName(k)} = ${fmtVal(k, s[k])}`);
  out.push("");
  out.push("# PID profile");
  for (const k of scopeKeys("profile")) out.push(`set ${cliName(k)} = ${fmtVal(k, s[k])}`);
  out.push("");
  out.push("# rate profile");
  for (const k of scopeKeys("rateprofile")) out.push(`set ${cliName(k)} = ${fmtVal(k, s[k])}`);
  out.push("");
  out.push("save");
  return out.join("\n");
}

// --- diff / diff all import ---
function parseValue(k, raw, ref) {
  raw = raw.trim();
  if (k === "rpm_filter_weights") return raw.split(",").map((x) => parseInt(x, 10) || 0).concat([0, 0, 0]).slice(0, 3);
  if (LOOKUPS[k]) {
    const idx = LOOKUPS[k].indexOf(raw.toUpperCase());
    return idx >= 0 ? idx : ref;
  }
  const n = parseInt(raw, 10);
  return Number.isFinite(n) ? n : ref;
}
function detectVersion(text) {
  const m = text.match(/Betaflight\s*\/\s*\S+\s*\([^)]*\)\s*(\d+)\.(\d+)/i) || text.match(/\b(20\d\d)\.(\d+)\.\d+/) || text.match(/Betaflight[^\n]*?\b(4)\.(\d)\.\d+/i);
  if (!m) return null;
  return `${m[1]}.${m[2]}`;
}
function parseDiff(text, version) {
  const vd = VERSIONS[version];
  const known = new Set(vd ? Object.keys(vd.alias).concat(extrasOf(version)) : [...PID_PROFILE_KEYS, ...MASTER_KEYS, ...RATE_PROFILE_KEYS]);
  const canon = (c) => (vd && vd.rev[c]) || c;
  const scopeOf = (k) => { const st = vd && vd.settings[cliName(k, version)]; if (st && st.scope) return st.scope; return PID_PROFILE_KEYS.includes(k) ? "profile" : RATE_PROFILE_KEYS.includes(k) ? "rateprofile" : "master"; };
  const master = {}, pidProfiles = {}, rateProfiles = {};
  let ctx = "master", pidIdx = 0, rateIdx = 0, activePid = null, activeRate = null, restoring = false;
  const lines = text.split(/\r?\n/);
  for (let line of lines) {
    line = line.trim();
    if (!line) continue;
    if (/^#\s*restore original profile selection/i.test(line)) { restoring = "pid"; continue; }
    if (/^#\s*restore original rateprofile selection/i.test(line)) { restoring = "rate"; continue; }
    let m;
    if ((m = line.match(/^profile\s+(\d+)/i))) {
      pidIdx = +m[1];
      if (restoring === "pid") activePid = pidIdx; else ctx = "pid";
      restoring = false; continue;
    }
    if ((m = line.match(/^rateprofile\s+(\d+)/i))) {
      rateIdx = +m[1];
      if (restoring === "rate") activeRate = rateIdx; else ctx = "rate";
      restoring = false; continue;
    }
    if ((m = line.match(/^#\s*profile\s+(\d+)/i))) { pidIdx = +m[1]; ctx = "pid"; continue; }
    if ((m = line.match(/^#\s*rateprofile\s+(\d+)/i))) { rateIdx = +m[1]; ctx = "rate"; continue; }
    if ((m = line.match(/^set\s+([a-z0-9_]+)\s*=\s*(.*)$/i))) {
      const k = canon(m[1].toLowerCase());
      if (!known.has(k)) continue;
      const sc = scopeOf(k);
      if (sc === "profile") (pidProfiles[pidIdx] = pidProfiles[pidIdx] || {})[k] = m[2];
      else if (sc === "rateprofile") (rateProfiles[rateIdx] = rateProfiles[rateIdx] || {})[k] = m[2];
      else master[k] = m[2];
    }
  }
  const pidSel = activePid ?? (Object.keys(pidProfiles).length ? +Object.keys(pidProfiles)[0] : 0);
  const rateSel = activeRate ?? (Object.keys(rateProfiles).length ? +Object.keys(rateProfiles)[0] : 0);
  const s = bfDefaults(version);
  const apply = (obj) => { for (const k in obj) s[k] = parseValue(k, obj[k], s[k]); };
  apply(master); apply(pidProfiles[pidSel] || {}); apply(rateProfiles[rateSel] || {});
  const count = Object.keys(master).length + Object.keys(pidProfiles[pidSel] || {}).length + Object.keys(rateProfiles[rateSel] || {}).length;
  return { state: s, pidProfile: pidSel, rateProfile: rateSel, count };
}


// --- blackbox log header import (BF 2025.12 / 2026.12 header names) ---
const BBL_MAP = {
  rollPID: ["p_roll", "i_roll", "d_roll"], pitchPID: ["p_pitch", "i_pitch", "d_pitch"], yawPID: ["p_yaw", "i_yaw", "d_yaw"],
  levelPID: ["angle_p_gain", "horizon_level_strength", "horizon_limit_sticks"],
  d_max: ["d_max_roll", "d_max_pitch", "d_max_yaw"], ff_weight: ["f_roll", "f_pitch", "f_yaw"],
  rc_rates: ["roll_rc_rate", "pitch_rc_rate", "yaw_rc_rate"], rc_expo: ["roll_expo", "pitch_expo", "yaw_expo"], rates: ["roll_srate", "pitch_srate", "yaw_srate"],
  dterm_lpf1_dyn_hz: ["dterm_lpf1_dyn_min_hz", "dterm_lpf1_dyn_max_hz"], gyro_lpf1_dyn_hz: ["gyro_lpf1_dyn_min_hz", "gyro_lpf1_dyn_max_hz"],
  gyro_notch_hz: ["gyro_notch1_hz", "gyro_notch2_hz"], gyro_notch_cutoff: ["gyro_notch1_cutoff", "gyro_notch2_cutoff"],
};
// offsets of every log start ("H Product:") in a .bbl/.bfl file
function findLogs(bytes) {
  const pat = [72, 32, 80, 114, 111, 100, 117, 99, 116, 58], out = [];
  outer: for (let i = 0; i <= bytes.length - pat.length; i++) {
    if (bytes[i] !== 72) continue;
    for (let j = 1; j < pat.length; j++) if (bytes[i + j] !== pat[j]) continue outer;
    if (i === 0 || bytes[i - 1] === 10 || bytes[i - 1] === 13 || out.length === 0 || true) out.push(i);
  }
  return out;
}
function readHeader(bytes, off) {
  const txt = new TextDecoder("latin1").decode(bytes.subarray(off, Math.min(bytes.length, off + 40000)));
  const h = {};
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^H ([^:]+):(.*)$/);
    if (!m) { if (Object.keys(h).length) break; else continue; }
    h[m[1].trim()] = m[2].trim();
  }
  return h;
}
function headerVersion(h) {
  const m = (h["Firmware revision"] || "").match(/Betaflight\s+(\d+)\.(\d+)/i);
  return m ? `${m[1]}.${m[2]}` : null;
}
// header names used by 4.0–4.2 (and 4.3–4.5 for D Min) that differ from the CLI names
const BBL_OLD = {
  d_min: ["d_max_roll", "d_max_pitch", "d_max_yaw"], feedforward_weight: ["f_roll", "f_pitch", "f_yaw"],
  gyro_lowpass_dyn_hz: ["gyro_lpf1_dyn_min_hz", "gyro_lpf1_dyn_max_hz"], dterm_lowpass_dyn_hz: ["dterm_lpf1_dyn_min_hz", "dterm_lpf1_dyn_max_hz"],
  dterm_filter_type: ["dterm_lpf1_type"], dterm_filter2_type: ["dterm_lpf2_type"], d_min_gain: ["d_max_gain"], d_min_advance: ["d_max_advance"],
};
function stateFromHeader(h, version) {
  const vd = VERSIONS[version];
  const known = new Set(vd ? Object.keys(vd.alias).concat(extrasOf(version)) : [...PID_PROFILE_KEYS, ...MASTER_KEYS, ...RATE_PROFILE_KEYS]);
  const s = bfDefaults(version); let n = 0;
  const lvl = vd && !vd.alias.horizon_limit_sticks ? ["angle_p_gain", "horizon_level_strength", "horizon_transition"] : BBL_MAP.levelPID;
  for (const [k0, raw] of Object.entries(h)) {
    const nums = raw.split(",").map((x) => parseInt(x, 10));
    const k = vd && vd.rev[k0] && !BBL_MAP[k0] ? vd.rev[k0] : k0;
    const comp = k0 === "levelPID" ? lvl : BBL_MAP[k0] || BBL_OLD[k0];
    if (comp) { comp.forEach((key, i) => { if (Number.isFinite(nums[i]) && known.has(key)) { s[key] = nums[i]; n++; } }); }
    else if (k === "rpm_filter_weights") { s.rpm_filter_weights = nums.concat([0, 0, 0]).slice(0, 3).map((x) => x || 0); n++; }
    else if (k0 === "rpm_notch_lpf" || k0 === "dterm_rpm_notch_harmonics" || k0 === "dterm_rpm_notch_q" || k0 === "dterm_rpm_notch_min") { if (known.has(k0) && Number.isFinite(nums[0])) { s[k0] = nums[0]; n++; } }
    else if (known.has(k) && Number.isFinite(nums[0])) { s[k] = nums[0]; n++; }
  }
  return { state: s, count: n };
}

if (typeof module !== "undefined") module.exports = { VERSIONS, VER_ORDER, LATEST, registerVersion, useVersion, has, cliName, extrasOf, settingOf, versionList, convertState, scopeKeys, backupLines, compareBackups, backupInfo, migrateReport, fmtIn, bfDefaults, sheetDefaults, applySimplifiedPids, applySimplifiedDterm, applySimplifiedGyro, toCli, parseDiff, detectVersion, LOOKUPS, findLogs, readHeader, headerVersion, stateFromHeader, PID_PROFILE_KEYS, MASTER_KEYS, RATE_PROFILE_KEYS };
