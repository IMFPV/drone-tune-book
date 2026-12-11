// Drone Tune Book — core model (Betaflight 2025.12 / 2026.12, API 1.47+)
// Values are stored in firmware/CLI units; the UI converts for display.

const F = Math.fround;

const LOOKUPS = {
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
  return d;
}

// A new sheet: firmware defaults + wobble-test rates (Actual 200 / 200 / 0 on all axes)
function sheetDefaults(version) {
  const d = bfDefaults(version);
  for (const a of ["roll", "pitch", "yaw"]) {
    d[a + "_rc_rate"] = 20; d[a + "_srate"] = 20; d[a + "_expo"] = 0;
  }
  return d;
}

// --- Simplified tuning, mirrored from src/main/config/simplified_tuning.c (float32 math, int truncation) ---
const PID_DEF = { roll: [45, 80, 30, 120], pitch: [47, 84, 34, 125], yaw: [45, 80, 0, 120] };
const DMAX_DEF = { roll: 40, pitch: 46, yaw: 0 };
const clampTrunc = (v, lo, hi) => { const t = Math.trunc(v); return t < lo ? lo : t > hi ? hi : t; };

function applySimplifiedPids(s) {
  const mode = s.simplified_pids_mode;
  if (!mode) return;
  const mm = F(s.simplified_master_multiplier / 100);
  const pi = F(s.simplified_pi_gain / 100);
  const dg = F(s.simplified_d_gain / 100);
  const ff = F(s.simplified_feedforward_gain / 100);
  const ig = F(s.simplified_i_gain / 100);
  const axes = ["roll", "pitch", "yaw"];
  for (let i = 0; i <= mode; i++) {
    const ax = axes[i];
    const pitchD = i === 1 ? F(s.simplified_pitch_d_gain / 100) : 1;
    const pitchPI = i === 1 ? F(s.simplified_pitch_pi_gain / 100) : 1;
    const [P, I, D, FF] = PID_DEF[ax];
    s["p_" + ax] = clampTrunc(F(F(F(P * mm) * pi) * pitchPI), 0, 250);
    s["i_" + ax] = clampTrunc(F(F(F(F(I * mm) * pi) * ig) * pitchPI), 0, 250);
    s["d_" + ax] = clampTrunc(F(F(F(D * mm) * dg) * pitchD), 0, 250);
    s["f_" + ax] = clampTrunc(F(F(F(FF * mm) * pitchPI) * ff), 0, 1000);
    const dmd = DMAX_DEF[ax];
    let dMaxGain = 1;
    if (dmd > 0) {
      const g = F(s.simplified_d_max_gain / 100);
      dMaxGain = F(g + F(F(F(1 - g) * D) / dmd));
    }
    s["d_max_" + ax] = clampTrunc(F(F(F(F(dmd * mm) * dg) * pitchD) * dMaxGain), 0, 250);
  }
}

// integer math as in firmware: DEFAULT * multiplier / 100
function applySimplifiedDterm(s) {
  if (!s.simplified_dterm_filter) return;
  const m = s.simplified_dterm_filter_multiplier;
  const c = (v, hi) => Math.min(Math.max(Math.floor(v * m / 100), 0), hi);
  if (s.dterm_lpf1_dyn_min_hz) { s.dterm_lpf1_dyn_min_hz = c(75, 1000); s.dterm_lpf1_dyn_max_hz = c(150, 1000); }
  if (s.dterm_lpf1_static_hz) s.dterm_lpf1_static_hz = c(75, 1000);
  if (s.dterm_lpf2_static_hz) s.dterm_lpf2_static_hz = c(150, 1000);
}
function applySimplifiedGyro(s) {
  if (!s.simplified_gyro_filter) return;
  const m = s.simplified_gyro_filter_multiplier;
  const c = (v, hi) => Math.min(Math.max(Math.floor(v * m / 100), 0), hi);
  if (s.gyro_lpf1_dyn_min_hz) { s.gyro_lpf1_dyn_min_hz = c(250, 1000); s.gyro_lpf1_dyn_max_hz = c(500, 1000); }
  if (s.gyro_lpf1_static_hz) s.gyro_lpf1_static_hz = c(250, 1000);
  if (s.gyro_lpf2_static_hz) s.gyro_lpf2_static_hz = c(500, 1000);
}

// --- CLI export ---
function fmtVal(k, v) {
  if (Array.isArray(v)) return v.join(",");
  if (LOOKUPS[k]) return LOOKUPS[k][v];
  return String(v);
}
function toCli(s, meta) {
  const out = [];
  out.push("# Drone Tune Book" + (meta && meta.name ? " — " + meta.name : ""));
  out.push("# Betaflight " + (meta && meta.version || "2026.12") + " — applies to the ACTIVE PID profile and rate profile");
  out.push("");
  out.push("# filters (global)");
  for (const k of MASTER_KEYS) out.push(`set ${k} = ${fmtVal(k, s[k])}`);
  out.push("");
  out.push("# PID profile");
  for (const k of PID_PROFILE_KEYS) out.push(`set ${k} = ${fmtVal(k, s[k])}`);
  out.push("");
  out.push("# rate profile");
  for (const k of RATE_PROFILE_KEYS) out.push(`set ${k} = ${fmtVal(k, s[k])}`);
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
  const m = text.match(/Betaflight\s*\/\s*\S+\s*\([^)]*\)\s*(\d+)\.(\d+)/i) || text.match(/\b(20\d\d)\.(6|12)\.\d+/);
  if (!m) return null;
  return `${m[1]}.${m[2]}`;
}
function parseDiff(text, version) {
  const known = new Set([...PID_PROFILE_KEYS, ...MASTER_KEYS, ...RATE_PROFILE_KEYS]);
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
      const k = m[1].toLowerCase();
      if (!known.has(k)) continue;
      if (PID_PROFILE_KEYS.includes(k)) (pidProfiles[pidIdx] = pidProfiles[pidIdx] || {})[k] = m[2];
      else if (RATE_PROFILE_KEYS.includes(k)) (rateProfiles[rateIdx] = rateProfiles[rateIdx] || {})[k] = m[2];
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
function stateFromHeader(h, version) {
  const known = new Set([...PID_PROFILE_KEYS, ...MASTER_KEYS, ...RATE_PROFILE_KEYS]);
  const s = bfDefaults(version); let n = 0;
  for (const [k, raw] of Object.entries(h)) {
    const nums = raw.split(",").map((x) => parseInt(x, 10));
    if (BBL_MAP[k]) { BBL_MAP[k].forEach((key, i) => { if (Number.isFinite(nums[i])) { s[key] = nums[i]; n++; } }); }
    else if (k === "rpm_filter_weights") { s.rpm_filter_weights = nums.concat([0, 0, 0]).slice(0, 3).map((x) => x || 0); n++; }
    else if (known.has(k) && Number.isFinite(nums[0])) { s[k] = nums[0]; n++; }
  }
  return { state: s, count: n };
}

if (typeof module !== "undefined") module.exports = { bfDefaults, sheetDefaults, applySimplifiedPids, applySimplifiedDterm, applySimplifiedGyro, toCli, parseDiff, detectVersion, LOOKUPS, findLogs, readHeader, headerVersion, stateFromHeader, PID_PROFILE_KEYS, MASTER_KEYS, RATE_PROFILE_KEYS };
