// ---------- screenshot card (canvas) ----------
const C = { was: "#5cb3ff", bg: "#141414", panel: "#1f1f1f", cell: "#2a2a2a", line: "#343434", ink: "#ececec", dim: "#9b9b9b", y: "#ffbb00", chg: "rgba(255,187,0,.16)", roll: "#e24761", pitch: "#49c747", yaw: "#477ac7" };
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const CW = 820, X0 = 32, IW = CW - 64;
let HL = true;
const ch = (...ks) => HL && ks.some((k) => changed(k));
const mctx = document.createElement("canvas").getContext("2d");
const fnt = (c, size, weight = 400, it = false) => (c.font = `${it ? "italic " : ""}${weight} ${size}px ${FONT}`);
function tx(c, s, x, y, size = 13, color = C.ink, weight = 400, align = "left", it = false) { fnt(c, size, weight, it); c.fillStyle = color; c.textAlign = align; c.textBaseline = "alphabetic"; c.fillText(s, x, y); }
function fit(c, s, w, size, weight) { fnt(c, size, weight); if (c.measureText(s).width <= w) return s; while (s.length > 1 && c.measureText(s + "…").width > w) s = s.slice(0, -1); return s + "…"; }
function wrapLines(s, w, size, weight = 400) { fnt(mctx, size, weight); const out = []; let line = ""; for (const word of s.split(" ")) { const t2 = line ? line + " " + word : word; if (mctx.measureText(t2).width > w && line) { out.push(line); line = word; } else line = t2; } if (line) out.push(line); return out; }
function rr(c, x, y, w, h, r, fill, stroke) { c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); } }
const noHz = (k) => plain(t(k)).replace(/\s*\[.*?\]\s*/g, "").trim();

// blocks: {h, d(c, y)}. Values are functions of a state, so "before" (B) and "after" (S) come from the same code.
let BA = true; // show before → after
const ba = (...ks) => BA && ch(...ks);
const bGroup = (s) => ({ h: 28, d: (c, y) => { tx(c, s, X0, y + 18, 12.5, C.dim, 600); c.fillStyle = C.line; c.fillRect(X0, y + 24, IW, 1); } });
const bNote = (s) => ({ h: 22, d: (c, y) => tx(c, s, X0, y + 15, 11.5, C.dim, 400, "left", true) });
const SLX = X0 + 300;
function bLegend(a, b, cc) { return { h: 18, d: (c, y) => { const x1 = SLX, x2 = X0 + IW - 8; tx(c, a, x1, y + 12, 10.5, C.dim); tx(c, b, (x1 + x2) / 2, y + 12, 10.5, C.dim, 400, "center"); tx(c, cc, x2, y + 12, 10.5, C.dim, 400, "right"); } }; }
// draws "old → new" right-aligned or centered; returns nothing
function pair(c, ov, v, x, y, size, align, chg, showOld) {
  const nv = String(v), o = String(ov);
  if (!showOld) { tx(c, nv, x, y, size, chg ? C.y : C.ink, 700, align); return; }
  fnt(c, size, 700); const wn = c.measureText(nv).width; fnt(c, size * 0.82, 500); const wo = c.measureText(o).width; fnt(c, size * 0.82, 500); const wa = c.measureText("  →  ").width;
  const W = wo + wa + wn; let x0 = align === "center" ? x - W / 2 : align === "right" ? x - W : x;
  tx(c, o, x0, y, size * 0.82, C.was, 600);
  tx(c, "  →  ", x0 + wo, y, size * 0.82, C.dim, 500); tx(c, nv, x0 + wo + wa, y, size, C.y, 700);
}
function bSlider(k, main, sub, dis) {
  const showOld = ba(k), H = showOld ? 46 : 38;
  return { h: H, d: (c, y) => {
    const chg = ch(k); if (chg) rr(c, X0 - 8, y + 1, IW + 16, H - 2, 8, C.chg);
    c.globalAlpha = dis ? 0.4 : 1;
    tx(c, fit(c, main, 185, 13, 600), X0, y + (sub ? 16 : 23), 13, C.ink, 600);
    if (sub) tx(c, fit(c, sub, 185, 11, 400), X0, y + 31, 11, C.dim, 400, "left", true);
    const v = getRaw(k, S) / 100, ov = getRaw(k, B) / 100;
    pair(c, ov.toFixed(2), v.toFixed(2), X0 + 243, y + 24, 15, "center", chg, showOld);
    const x1 = SLX, x2 = X0 + IW - 8, w = x2 - x1, cy = y + 19, f = Math.min(1, Math.max(0, v / 2)), fo = Math.min(1, Math.max(0, ov / 2));
    rr(c, x1, cy - 3, w, 6, 3, "#3a3a3a"); rr(c, x1, cy - 3, w * f, 6, 3, C.y);
    c.fillStyle = "rgba(255,255,255,.45)"; c.fillRect(x1 + w / 2 - 0.5, cy - 8, 1, 16);
    if (showOld) {
      const oy = cy + 17;
      c.globalAlpha = (dis ? 0.4 : 1) * 0.3; rr(c, x1, oy - 1.5, w, 3, 1.5, C.was); c.globalAlpha = dis ? 0.4 : 1;
      rr(c, x1, oy - 1.5, w * fo, 3, 1.5, C.was);
      c.beginPath(); c.arc(x1 + w * fo, oy, 5, 0, Math.PI * 2); c.fillStyle = C.was; c.fill();
    }
    c.beginPath(); c.arc(x1 + w * f, cy, 7, 0, Math.PI * 2); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = C.y; c.lineWidth = 2; c.stroke();
    c.globalAlpha = 1;
  } };
}
// rows: [{label,color,cells:[{k, f(st), lock}]}]
function bTable(heads, rows, firstW = 70) {
  const cw = (IW - firstW) / heads.length;
  return { h: 26 + rows.length * 34, d: (c, y) => {
    heads.forEach((hd, i) => tx(c, fit(c, hd, cw - 6, 11, 600), X0 + firstW + cw * i + cw / 2, y + 16, 11, C.dim, 600, "center"));
    rows.forEach((r, j) => {
      const ry = y + 26 + j * 34;
      rr(c, X0, ry + 3, firstW - 10, 24, 6, r.color); tx(c, r.label, X0 + (firstW - 10) / 2, ry + 19.5, 11.5, "#fff", 700, "center");
      r.cells.forEach((cl, i) => {
        const cx = X0 + firstW + cw * i, chg = !!cl.k && ch(...[].concat(cl.k)), showOld = !!cl.k && ba(...[].concat(cl.k));
        rr(c, cx + 3, ry + 2, cw - 6, 26, 6, chg ? C.chg : C.cell, chg ? C.y : null);
        if (chg || showOld) pair(c, cl.f(B), cl.f(S), cx + cw / 2, ry + 20, 14.5, "center", chg, showOld);
        else tx(c, String(cl.f(S)), cx + cw / 2, ry + 20, 14.5, cl.lock ? "#cfcfcf" : C.ink, 700, "center");
      });
    });
  } };
}
// items: [{l, f(st), k, off(st)}]
function bKV(items, cols = 3) {
  const rows = Math.ceil(items.length / cols), cw = IW / cols;
  return { h: rows * 50, d: (c, y) => items.forEach((it, i) => {
    const x = X0 + (i % cols) * cw, yy = y + Math.floor(i / cols) * 50, ks = [].concat(it.k), chg = ch(...ks), showOld = ba(...ks);
    if (chg) rr(c, x - 6, yy + 2, cw - 6, 44, 8, C.chg);
    tx(c, fit(c, it.l, cw - 16, 11, 400), x, yy + 18, 11, C.dim);
    if (chg) pair(c, it.f(B), it.f(S), x, yy + 38, 16, "left", true, showOld);
    else tx(c, fit(c, String(it.f(S)), cw - 16, 16, 700), x, yy + 38, 16, it.off && it.off(S) ? C.dim : C.ink, 700);
  }) };
}
// on(st) bool, parts(st) array
function bFilter(name, on, parts, keys) {
  const dw = IW - 250, txtOf = (st) => (on(st) ? parts(st).join("  ·  ") : "OFF");
  const lines = on(S) ? wrapLines(parts(S).join("  ·  "), dw, 12.5) : [];
  const showOld = ba(...keys), before = showOld ? wrapLines((meta.lang === "it" ? "prima: " : "before: ") + txtOf(B), dw, 11.5) : [];
  const h = Math.max(32, lines.length * 18 + before.length * 16 + 14);
  return { h, d: (c, y) => {
    const chg = ch(...keys); if (chg) rr(c, X0 - 8, y + 1, IW + 16, h - 2, 8, C.chg);
    tx(c, fit(c, name, 190, 13, 600), X0, y + 21, 13, C.ink, 600);
    const o = on(S); rr(c, X0 + 198, y + 7, 40, 19, 9.5, o ? C.y : null, o ? null : "#5a5a5a"); tx(c, o ? "ON" : "OFF", X0 + 218, y + 21, 10.5, o ? "#141414" : C.dim, 800, "center");
    lines.forEach((l, i) => tx(c, l, X0 + 250, y + 21 + i * 18, 12.5, chg ? C.y : C.ink, 500));
    const by = y + 21 + Math.max(lines.length, o ? 1 : 0) * 18 - (o ? 0 : 0);
    before.forEach((l, i) => tx(c, l, X0 + 250, (lines.length ? by : y + 21) + i * 16, 11.5, C.was, 500, "left", true));
  } };
}
function section(title, right, blocks) {
  const h = 46 + blocks.reduce((a, b) => a + b.h, 0) + 12;
  return { h: h + 12, d: (c, y) => {
    rr(c, 16, y, CW - 32, h, 12, C.panel, C.line);
    tx(c, title, X0, y + 28, 14.5, C.y, 700); if (right) tx(c, right, CW - 32, y + 28, 12.5, C.ink, 600, "right");
    let yy = y + 40; for (const b of blocks) { b.d(c, yy); yy += b.h; }
  } };
}
const tabBand = (s) => ({ h: 40, d: (c, y) => { tx(c, s, 18, y + 28, 17, C.ink, 800); } });

const onOff = (v) => (v ? "ON" : "OFF");
const kv = (l, k, f, off) => ({ l, k, f: f || ((st) => st[k]), off });
const kvs = (list) => list.filter((e) => has(Array.isArray(e.k) ? e.k[0] : e.k));
const xval = (c) => (st) => (LOOKUPS[c] ? LOOKUPS[c][st[c]] : st[c]);
function extrasSection(tab) {
  const ks = extrasOf(meta.version, tab); if (!ks.length) return null;
  return section((meta.lang === "it" ? "Altre impostazioni Betaflight " : "Other Betaflight settings ") + (vdata(meta.version) || {}).label, "", [bKV(ks.map((c) => kv(human(c), c, xval(c))), 3)]);
}
function cardPid() {
  const L = [];
  const m = S.simplified_pids_mode, modeLbl = plain(t("pidTuningSliderPidsMode")).replace(":", "");
  const modes = ["OFF", "RP", "RPY"];
  const modeTxt = modeLbl + ": " + (ba("simplified_pids_mode") ? modes[B.simplified_pids_mode] + " → " : "") + modes[m];
  const sl = [["simplified_d_gain", "pidTuningDGainSlider"], ["simplified_pi_gain", "pidTuningPIGainSlider"], ["simplified_feedforward_gain", "pidTuningResponseSlider"], ["simplified_d_max_gain", "pidTuningDMaxGainSlider"], ["simplified_i_gain", "pidTuningIGainSlider"], ["simplified_pitch_d_gain", "pidTuningRollPitchRatioSlider"], ["simplified_pitch_pi_gain", "pidTuningPitchPIGainSlider"], ["simplified_master_multiplier", "pidTuningMasterSlider"]];
  if (has("simplified_pids_mode")) L.push(section(t("pidTuningSliders"), modeTxt, m ? [bLegend(t("pidTuningSliderLow"), t("pidTuningSliderDefault"), t("pidTuningSliderHigh")), ...sl.map(([k, lk]) => { const [a, b] = split2(lk); return bSlider(k, a, b, false); })] : [bNote(meta.lang === "it" ? "Slider spenti: PID impostati a mano" : "Sliders OFF: PIDs set manually")]));
  const ax = [["roll", "ROLL", C.roll], ["pitch", "PITCH", C.pitch], ["yaw", "YAW", C.yaw]];
  const sl0 = has("simplified_pids_mode");
  const heads = ["pidTuningProportional", "pidTuningIntegral", "pidTuningDerivative", "pidTuningDMax", "pidTuningFeedforward"].map((k, i) => (i === 3 ? dLab() : plain(t(k))));
  const rows = ax.map(([a, n, col]) => ({ label: n, color: col, cells: ["p_", "i_", "d_", "d_max_", "f_"].map((p) => ({ k: p + a, f: (st) => st[p + a], lock: sl0 && (a === "yaw" ? m === 2 : m > 0) })) }));
  L.push(section("PID", sl0 && m ? (meta.lang === "it" ? "calcolati dagli slider" : "set by sliders") : "", [bTable(heads, rows), bGroup(t("pidTuningAngle") + " / " + t("pidTuningHorizon")), bKV(kvs([
    kv(t("pidTuningAngle") + " – " + t("pidTuningStrength"), "angle_p_gain"), kv(t("pidTuningLevelAngleLimit"), "angle_limit"),
    kv(t("pidTuningHorizon") + " – " + t("pidTuningStrength"), "horizon_level_strength"), kv(t("pidTuningHorizon") + " – " + t("pidTuningTransition"), "horizon_limit_sticks")]), 4)]));
  const ffa = [t("pidTuningOptionOff"), t("pidTuningFeedforwardAveragingOption2Point"), t("pidTuningFeedforwardAveragingOption3Point"), t("pidTuningFeedforwardAveragingOption4Point")];
  const ira = ["OFF", "RP", "RPY", t("pidTuningItermRelaxAxesOptionRPInc"), t("pidTuningItermRelaxAxesOptionRPYInc")];
  const irOff = (st) => !st.iterm_relax;
  L.push(section(t("pidTuningPidSettings"), "", [
    bGroup(t("pidTuningFeedforwardGroup")),
    bKV(kvs([kv(t("pidTuningFeedforwardJitter"), "feedforward_jitter_factor"), kv(t("pidTuningFeedforwardSmoothFactor"), "feedforward_smooth_factor"), kv(t("pidTuningFeedforwardAveraging"), "feedforward_averaging", (st) => ffa[st.feedforward_averaging]), kv(t("pidTuningFeedforwardBoost"), "feedforward_boost"), kv(t("pidTuningFeedforwardMaxRateLimit"), "feedforward_max_rate_limit"), kv(t("pidTuningFeedforwardTransition"), "feedforward_transition", (st) => (st.feedforward_transition / 100).toFixed(2))])),
    bGroup(t("pidTuningTpaGroup")),
    bKV(kvs([kv(t("pidTuningTPAMode"), "tpa_mode", (st) => ["PD", "D"][st.tpa_mode]), kv(t("pidTuningTPARate"), "tpa_rate"), kv(t("pidTuningTPABreakPoint"), "tpa_breakpoint")])),
    bGroup(t("pidTuningItermRelax") + " · " + t("pidTuningAntiGravity") + " · " + t("pidTuningItermRotation")),
    bKV(kvs([kv(t("pidTuningItermRelax") + " – " + t("pidTuningItermRelaxAxes"), "iterm_relax", (st) => ira[st.iterm_relax], irOff), kv(t("pidTuningItermRelaxType"), ["iterm_relax_type", "iterm_relax"], (st) => (st.iterm_relax ? ["Gyro", "Setpoint"][st.iterm_relax_type] : "–"), irOff), kv(t("pidTuningItermRelaxCutoff"), ["iterm_relax_cutoff", "iterm_relax"], (st) => (st.iterm_relax ? st.iterm_relax_cutoff : "–"), irOff)])),
    bKV(kvs([kv(t("pidTuningAntiGravity") + " – " + t("pidTuningAntiGravityGain"), "anti_gravity_gain", (st) => (st.anti_gravity_gain ? (st.anti_gravity_gain / SPEC.anti_gravity_gain[3]).toFixed(1) : "OFF"), (st) => !st.anti_gravity_gain), kv(t("pidTuningItermRotation"), "iterm_rotation", (st) => onOff(st.iterm_rotation), (st) => !st.iterm_rotation)])),
    bGroup(dLab() === "D Min" ? "D Min" : t("pidTuningDMaxSettingTitle")),
    bKV(kvs([kv(t("pidTuningDMaxGain"), "d_max_gain"), kv(t("pidTuningDMaxAdvance"), "d_max_advance")])),
  ]));
  L.push(section(t("pidTuningMotorSettings"), "", [bKV(kvs([
    kv(t("pidTuningThrottleBoost"), "throttle_boost"), kv(t("pidTuningMotorOutputLimit"), "motor_output_limit"), kv(t("pidTuningIdleMinRpm"), "dyn_idle_min_rpm", (st) => st.dyn_idle_min_rpm || "0 (OFF)", (st) => !st.dyn_idle_min_rpm),
    kv(t("pidTuningVbatSagCompensation"), "vbat_sag_compensation", (st) => st.vbat_sag_compensation || "OFF", (st) => !st.vbat_sag_compensation), kv(t("pidTuningThrustLinearization"), "thrust_linear", (st) => st.thrust_linear || "OFF", (st) => !st.thrust_linear)]))]));
  const xs = extrasSection("pid"); if (xs) L.push(xs);
  return L;
}
function cardRates() {
  const ax = [["roll", "ROLL", C.roll], ["pitch", "PITCH", C.pitch], ["yaw", "YAW", C.yaw]];
  const rows = ax.map(([a, n, col]) => ({ label: n, color: col, cells: [{ k: a + "_rc_rate", f: (st) => shown(a + "_rc_rate", st) }, { k: a + "_srate", f: (st) => shown(a + "_srate", st) }, { k: a + "_expo", f: (st) => shown(a + "_expo", st) }, { k: [a + "_rc_rate", a + "_srate"], f: (st) => maxRate(a, st) }] }));
  const rh = RATE_HEAD[S.rates_type] || RATE_HEAD[3];
  return [section(t("pidTuningRateSetup"), t("pidTuningRatesType") + ": " + ((LOOKUPS.rates_type || [])[S.rates_type] || ""), [bTable([rh[0][0], rh[1][0], rh[2][0], t("pidTuningMaxVel")], rows),
    bGroup(t("pidTuningThrottleLimitType")),
    bKV([kv(t("receiverThrottleMid"), "thr_mid", (st) => (st.thr_mid / 100).toFixed(2)), kv(t("receiverThrottleExpo"), "thr_expo", (st) => (st.thr_expo / 100).toFixed(2)), kv(t("pidTuningThrottleLimitType"), ["throttle_limit_type", "throttle_limit_percent"], (st) => ["OFF", "SCALE", "CLIP"][st.throttle_limit_type] + (st.throttle_limit_type ? " " + st.throttle_limit_percent + "%" : ""), (st) => !st.throttle_limit_type)])])];
}
function cardFilters() {
  const typ = LOOKUPS.gyro_lpf1_type || ["PT1", "BIQUAD", "PT2", "PT3"], ST = t("pidTuningLowpassStatic"), DY = t("pidTuningLowpassDynamic");
  const cf = noHz("pidTuningCenterFrequency"), co = noHz("pidTuningCutoffFrequency");
  const lp1 = (p) => (st) => { const dyn = st[p + "_lpf1_dyn_min_hz"]; const a = dyn ? [DY, `Min ${dyn} Hz`, `Max ${st[p + "_lpf1_dyn_max_hz"]} Hz`] : [ST, `${st[p + "_lpf1_static_hz"]} Hz`]; if (dyn && p === "dterm" && has("dterm_lpf1_dyn_expo")) a.push(`Expo ${st.dterm_lpf1_dyn_expo}`); a.push(typ[st[p + "_lpf1_type"]]); return a; };
  const on1 = (p) => (st) => !!(st[p + "_lpf1_static_hz"] || st[p + "_lpf1_dyn_min_hz"]);
  const nz = (k) => (st) => !!st[k];
  const fsl = (k, sw, lk) => { const [a] = split2(lk); const on = !!S[sw]; const sub = (ba(sw) ? onOff(B[sw]) + " → " : "") + onOff(on); return bSlider(k, a, sub, !on); };
  const L = [];
  if (has("simplified_gyro_filter")) L.push(section(meta.lang === "it" ? "Slider filtri" : "Filter sliders", "", [bLegend(t("pidTuningSliderHighFiltering"), t("pidTuningSliderDefaultFiltering"), t("pidTuningSliderLowFiltering")), fsl("simplified_gyro_filter_multiplier", "simplified_gyro_filter", "pidTuningGyroFilterSlider"), fsl("simplified_dterm_filter_multiplier", "simplified_dterm_filter", "pidTuningDTermFilterSlider")]));
  L.push(section(t("pidTuningNonProfileFilterSettings"), "", [
    bGroup(t("pidTuningGyroLowpassFiltersGroup")),
    bFilter(t("pidTuningGyroLowpass"), on1("gyro"), lp1("gyro"), ["gyro_lpf1_static_hz", "gyro_lpf1_dyn_min_hz", "gyro_lpf1_dyn_max_hz", "gyro_lpf1_type"]),
    bFilter(t("pidTuningGyroLowpass2"), nz("gyro_lpf2_static_hz"), (st) => [`${st.gyro_lpf2_static_hz} Hz`, typ[st.gyro_lpf2_type]], ["gyro_lpf2_static_hz", "gyro_lpf2_type"]),
    bGroup(t("pidTuningGyroNotchFiltersGroup")),
    bFilter(t("pidTuningGyroNotchFilter"), nz("gyro_notch1_hz"), (st) => [`${cf} ${st.gyro_notch1_hz} Hz`, `${co} ${st.gyro_notch1_cutoff} Hz`], ["gyro_notch1_hz", "gyro_notch1_cutoff"]),
    bFilter(t("pidTuningGyroNotchFilter2"), nz("gyro_notch2_hz"), (st) => [`${cf} ${st.gyro_notch2_hz} Hz`, `${co} ${st.gyro_notch2_cutoff} Hz`], ["gyro_notch2_hz", "gyro_notch2_cutoff"]),
    bGroup(t("pidTuningRpmFilterGroup") + " · " + t("pidTuningDynamicNotchFilterGroup")),
    bFilter(t("pidTuningRpmFilterGroup"), nz("rpm_filter_harmonics"), (st) => [`${t("pidTuningRpmHarmonics")} ${st.rpm_filter_harmonics}`, `Min ${st.rpm_filter_min_hz} Hz`, `Q ${st.rpm_filter_q}`].concat(has("rpm_filter_weights") ? [`${t("pidTuningRpmWeight").replace(/\s*\{\{index\}\}/, "")} ${st.rpm_filter_weights.slice(0, st.rpm_filter_harmonics).join("/")}`] : [], has("rpm_filter_fade_range_hz") ? [`${noHz("pidTuningRpmFadeRangeHz")} ${st.rpm_filter_fade_range_hz} Hz`] : []), ["rpm_filter_harmonics", "rpm_filter_min_hz", "rpm_filter_q", "rpm_filter_weights", "rpm_filter_fade_range_hz"]),
    bFilter(t("pidTuningDynamicNotchFilterGroup"), (st) => (has("dyn_notch_count") ? !!st.dyn_notch_count : true), (st) => (has("dyn_notch_count") ? [`${t("pidTuningDynamicNotchCount")} ${st.dyn_notch_count}`] : []).concat([`Q ${st.dyn_notch_q}`, `Min ${st.dyn_notch_min_hz} Hz`], has("dyn_notch_max_hz") ? [`Max ${st.dyn_notch_max_hz} Hz`] : []), ["dyn_notch_count", "dyn_notch_q", "dyn_notch_min_hz", "dyn_notch_max_hz"]),
  ]));
  L.push(section(t("pidTuningFilterSettings"), "", [
    bGroup(t("pidTuningDTermLowpassFiltersGroup")),
    bFilter(t("pidTuningDTermLowpass"), on1("dterm"), lp1("dterm"), ["dterm_lpf1_static_hz", "dterm_lpf1_dyn_min_hz", "dterm_lpf1_dyn_max_hz", "dterm_lpf1_dyn_expo", "dterm_lpf1_type"]),
    bFilter(t("pidTuningDTermLowpass2"), nz("dterm_lpf2_static_hz"), (st) => [`${st.dterm_lpf2_static_hz} Hz`, typ[st.dterm_lpf2_type]], ["dterm_lpf2_static_hz", "dterm_lpf2_type"]),
    bGroup(t("pidTuningDTermNotchFiltersGroup") + " · " + t("pidTuningYawLowpassFiltersGroup")),
    bFilter(t("pidTuningDTermNotchFiltersGroup"), nz("dterm_notch_hz"), (st) => [`${cf} ${st.dterm_notch_hz} Hz`, `${co} ${st.dterm_notch_cutoff} Hz`], ["dterm_notch_hz", "dterm_notch_cutoff"]),
    bFilter(t("pidTuningYawLowpassFiltersGroup"), nz("yaw_lowpass_hz"), (st) => [`${st.yaw_lowpass_hz} Hz`], ["yaw_lowpass_hz"]),
  ]));
  const xs = extrasSection("filter"); if (xs) L.push(xs);
  return L;
}
const CARDS = { pid: cardPid, rates: cardRates, filter: cardFilters };

const APP_VER = "2.0";
// small logo: the IMFPV logo, rounded
const LOGO_IMG = new Image(); LOGO_IMG.src = document.getElementById("logoImg").src;
const logoReady = LOGO_IMG.decode ? LOGO_IMG.decode().catch(() => {}) : Promise.resolve();
function drawMark(c, x, y, s) {
  c.save(); c.beginPath(); c.roundRect(x, y, s, s, s * 0.22); c.clip();
  if (LOGO_IMG.complete && LOGO_IMG.naturalWidth) c.drawImage(LOGO_IMG, x, y, s, s); else { c.fillStyle = "#1c1c1c"; c.fillRect(x, y, s, s); }
  c.restore();
}
// drone card: photo on the left, fields on the right
function bDrone() {
  const items = DRONE.filter(([k]) => droneVal(k) && k !== "notes");
  const hasPh = !!(meta.drone.photo && DRONE_IMG.complete && DRONE_IMG.naturalWidth);
  const px = hasPh ? 250 : 0, cols = hasPh ? 2 : 3, cw = (IW - px) / cols, rows = Math.ceil(items.length / cols);
  const h = Math.max(hasPh ? 186 : 0, rows * 50);
  return { h, d: (c, y) => {
    if (hasPh) {
      const W = 230, H = 172, iw = DRONE_IMG.naturalWidth, ih = DRONE_IMG.naturalHeight, s = Math.max(W / iw, H / ih), sw = W / s, sh = H / s;
      c.save(); c.beginPath(); c.roundRect(X0, y + 4, W, H, 10); c.clip();
      c.drawImage(DRONE_IMG, (iw - sw) / 2, (ih - sh) / 2, sw, sh, X0, y + 4, W, H); c.restore();
      rr(c, X0, y + 4, W, H, 10, null, C.line);
    }
    items.forEach(([k, l], i) => {
      const x = X0 + px + (i % cols) * cw, yy = y + Math.floor(i / cols) * 50;
      tx(c, l, x, yy + 18, 11, C.dim); tx(c, fit(c, droneVal(k), cw - 16, 16, 700), x, yy + 38, 16, C.ink, 700);
    });
  } };
}
function bTimeline(steps) {
  const rows = steps.map((s) => ({ s, lines: s.note ? wrapLines(s.note, IW - 330, 12.5) : [] }));
  const h = rows.reduce((a, r) => a + 34 + r.lines.length * 17, 0);
  return { h, d: (c, y) => {
    let yy = y;
    for (const { s, lines } of rows) {
      const fin = finalStep === s.n, rh = 34 + lines.length * 17;
      if (fin) rr(c, X0 - 8, yy + 1, IW + 16, rh - 2, 8, C.chg);
      tx(c, "Step " + s.n, X0, yy + 22, 14, fin ? C.y : C.ink, 700);
      if (fin) { rr(c, X0 + 70, yy + 8, 52, 18, 9, C.y); tx(c, "FINAL", X0 + 96, yy + 21, 10, "#141414", 800, "center"); }
      tx(c, fmtDate(s.at), X0 + 140, yy + 22, 12.5, C.dim);
      lines.forEach((l, i) => tx(c, l, X0 + 290, yy + 22 + i * 17, 12.5, C.ink, 500));
      if (!lines.length) tx(c, "—", X0 + 290, yy + 22, 12.5, C.dim);
      tx(c, s.changes.length + (s.changes.length === 1 ? " change" : " changes"), CW - 32, yy + 22, 12.5, C.was, 600, "right");
      yy += rh;
    }
  } };
}
function drawCard(tabs, kind = "sheet") {
  const blocks = [];
  const sub = kind === "report" ? (meta.lang === "it" ? "Report: dall'inizio al finale" : "Tuning report: start → final") : tabs.length > 1 ? (meta.lang === "it" ? "Configurazione completa" : "Full setup") : t(TABS.find((x) => x[0] === tabs[0])[1]);
  const head = "Drone DB";
  const anyChg = HL && Object.keys(S).some((k) => String(S[k]) !== String(B[k]));
  const d = new Date(), ds = d.toLocaleDateString("en-GB") + " " + d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  const dsum = kind !== "report" ? droneSummary() : "";
  const src = meta.source && kind !== "report" ? (meta.source.kind === "log" ? "Values from log " : "Values from CLI diff ") + [meta.source.file, meta.source.detail].filter(Boolean).join(" · ") : "";
  blocks.push({ h: 80 + (dsum ? 18 : 0) + (src ? 18 : 0), d: (c, y) => {
    drawMark(c, 18, y + 8, 34);
    tx(c, head, 62, y + 31, 19, C.ink, 800); fnt(c, 19, 800); const hw = c.measureText(head).width;
    tx(c, "v" + APP_VER, 62 + hw + 6, y + 31, 11, C.dim, 600); fnt(c, 11, 600); const vw = c.measureText("v" + APP_VER).width;
    tx(c, fit(c, "·  " + sub, CW - 290 - hw - vw, 15, 600), 62 + hw + vw + 16, y + 31, 15, C.dim, 600);
    tx(c, fit(c, [(meta.mode === "pro" ? ownerLabel(meta.owner) + ": " : "") + (meta.name || "—"), tuneLabel(), meta.step].filter(Boolean).join("  ·  "), CW - 300, 13.5, 500), 18, y + 60, 13.5, C.ink, 500);
    if (dsum) tx(c, fit(c, dsum, CW - 40, 12, 400), 18, y + 82, 12, C.dim, 400);
    if (src) tx(c, fit(c, src, CW - 40, 12, 600), 18, y + (dsum ? 100 : 82), 12, C.was || "#5cb3ff", 600);
    tx(c, "Betaflight " + meta.version, CW - 18, y + 31, 13, C.ink, 700, "right"); tx(c, ds, CW - 18, y + 50, 12, C.dim, 400, "right");
  } });
  if (kind === "report" && (DRONE.some(([k]) => droneVal(k)) || meta.drone.photo)) blocks.push(section("Drone", "", [bDrone(), ...(droneVal("notes") ? [bNote(droneVal("notes"))] : [])]));
  if (kind === "report") blocks.push(section(meta.lang === "it" ? "Passaggi" : "Tuning steps", `${HIST.length} ${HIST.length === 1 ? "step" : "steps"}`, [bTimeline(HIST)]));
  for (const tb of tabs) { if (tabs.length > 1) blocks.push(tabBand(t(TABS.find((x) => x[0] === tb)[1]))); blocks.push(...CARDS[tb]()); }
  blocks.push({ h: 34, d: (c, y) => {
    if (anyChg) { rr(c, 18, y + 9, 12, 12, 3, C.chg, C.y); tx(c, kind === "report" ? (meta.lang === "it" ? "azzurro = partenza, giallo = finale" : "blue = start, yellow = final") : (meta.lang === "it" ? (BA ? "azzurro = prima, giallo = dopo, rispetto a " : "in giallo: modificato rispetto a ") : (BA ? "blue = before, yellow = after, vs " : "yellow: changed vs ")) + (kind === "report" ? "" : meta.baseLabel), 38, y + 20, 11.5, C.dim); }
    drawMark(c, CW - 36, y + 5, 20); tx(c, "Drone DB v" + APP_VER, CW - 44, y + 20, 11.5, C.dim, 600, "right");
  } });
  const H = blocks.reduce((a, b) => a + b.h, 0), k = 2;
  const cv = document.createElement("canvas"); cv.width = CW * k; cv.height = H * k;
  const c = cv.getContext("2d"); c.scale(k, k); c.fillStyle = C.bg; c.fillRect(0, 0, CW, H);
  let y = 0; for (const b of blocks) { b.d(c, y); y += b.h; }
  return cv;
}
// report: start = baseline of step 1, end = final step (or last step)
function drawReport() {
  const end = HIST.find((s) => s.n === finalStep) || HIST[HIST.length - 1];
  const keep = { S, B, step: meta.step };
  try {
    S = clone(end.S); B = clone(HIST[0].B); meta.step = finalStep ? null : (meta.lang === "it" ? "nessun finale segnato: fino allo step " : "no final marked: up to step ") + end.n;
    return drawCard(["pid", "rates", "filter"], "report");
  } finally { S = keep.S; B = keep.B; meta.step = keep.step; }
}
let lastTabs = ["pid"], lastCanvas = null, downloads = null;
if (window.imfpv) $("#sSave").hidden = false;
(async () => { try { if (window.claude) { downloads = await claude.use("downloads"); if (downloads) $("#sSave").hidden = false; } } catch (e) {} })();
const fontsReady = document.fonts ? Promise.all(["400", "500", "600", "700", "800"].map((w) => document.fonts.load(`${w} 14px Inter`))).catch(() => {}) : Promise.resolve();
async function copyCanvas(cv) {
  const msg = $("#sMsg"); msg.className = "msg";
  if (window.imfpv) {
    try { await imfpv.copyImage(cv.toDataURL("image/png")); msg.textContent = "Copied to clipboard: paste it into the client's WhatsApp chat."; msg.className = "msg ok"; }
    catch (e) { msg.textContent = "Couldn't copy the image: use Save PNG instead."; }
    return;
  }
  try {
    if (!window.ClipboardItem || !navigator.clipboard?.write) throw new Error("no");
    await navigator.clipboard.write([new ClipboardItem({ "image/png": new Promise((r) => cv.toBlob(r, "image/png")) })]);
    msg.textContent = "Copied to clipboard: paste it into the client's WhatsApp chat."; msg.className = "msg ok";
  } catch (e) { msg.textContent = "Automatic copy isn't allowed here: on iPhone press and hold the image → Copy; on Mac right-click → Copy Image."; }
}
let lastKind = "sheet";
function shot(tabs, autoCopy, kind = lastKind) {
  lastTabs = tabs; lastKind = kind; HL = meta.mode === "pro" && $("#sHl").checked; BA = meta.mode === "pro" && $("#sBa").checked;
  const cv = kind === "report" ? drawReport() : drawCard(tabs); lastCanvas = cv;
  $("#dShot h2").textContent = kind === "report" ? "Tuning report ready" : "Screenshot ready";
  $("#sImg").src = cv.toDataURL("image/png");
  open("#dShot");
  if (autoCopy) copyCanvas(cv); else $("#sMsg").textContent = "";
}
$("#bShot").onclick = () => shot([meta.tab], true, "sheet");
$("#bAll").onclick = () => shot(["pid", "rates", "filter"], true, "sheet");
$("#sCopy").onclick = () => lastCanvas && copyCanvas(lastCanvas);
$("#sHl").onchange = $("#sBa").onchange = () => shot(lastTabs, false);
$("#sSave").onclick = async () => {
  if ((!downloads && !window.imfpv) || !lastCanvas) return;
  const nm = ("Drone DB " + (meta.name || "setup") + " " + (lastKind === "report" ? "report" : lastTabs.join("-"))).replace(/[^\p{L}\p{N} _.-]/gu, "").trim().replace(/\s+/g, "_") + ".png";
  if (window.imfpv) { try { const p = await imfpv.savePng(lastCanvas.toDataURL("image/png"), nm); $("#sMsg").textContent = p ? "Saved " + p : "Save cancelled."; } catch (e) { $("#sMsg").textContent = "Couldn't save the image."; } return; }
  const blob = await new Promise((r) => lastCanvas.toBlob(r, "image/png"));
  try { await downloads.save({ filename: nm, data: blob }); $("#sMsg").textContent = "Saved " + nm; } catch (e) { $("#sMsg").textContent = "Save cancelled or not allowed."; }
};
fontsReady.then(() => {});
