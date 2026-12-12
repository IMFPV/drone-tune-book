# Builds versions/<id>.json for Drone DB from the SITL extraction (out/<id>.json) and the settings names (out/names.json).
import json, re, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "versions")
os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
WORK = os.environ.get("BF_WORK", os.path.join(HERE, "work"))
N = json.load(open(os.path.join(WORK, "names.json")))
ORDER = sorted(N.keys(), key=lambda v: [int(x) for x in v.split(".")])
LABEL = {v: v for v in ORDER}
CANON = """simplified_pids_mode simplified_master_multiplier simplified_i_gain simplified_d_gain simplified_pi_gain simplified_d_max_gain simplified_feedforward_gain simplified_pitch_d_gain simplified_pitch_pi_gain
p_roll i_roll d_roll f_roll p_pitch i_pitch d_pitch f_pitch p_yaw i_yaw d_yaw f_yaw d_max_roll d_max_pitch d_max_yaw angle_p_gain horizon_level_strength horizon_limit_sticks angle_limit
feedforward_jitter_factor feedforward_smooth_factor feedforward_averaging feedforward_boost feedforward_max_rate_limit feedforward_transition tpa_mode tpa_rate tpa_breakpoint iterm_relax iterm_relax_type iterm_relax_cutoff
anti_gravity_gain iterm_rotation d_max_gain d_max_advance throttle_boost motor_output_limit dyn_idle_min_rpm vbat_sag_compensation thrust_linear simplified_dterm_filter simplified_dterm_filter_multiplier
dterm_lpf1_type dterm_lpf1_static_hz dterm_lpf1_dyn_min_hz dterm_lpf1_dyn_max_hz dterm_lpf1_dyn_expo dterm_lpf2_type dterm_lpf2_static_hz dterm_notch_hz dterm_notch_cutoff yaw_lowpass_hz
simplified_gyro_filter simplified_gyro_filter_multiplier gyro_lpf1_type gyro_lpf1_static_hz gyro_lpf1_dyn_min_hz gyro_lpf1_dyn_max_hz gyro_lpf2_type gyro_lpf2_static_hz gyro_notch1_hz gyro_notch1_cutoff gyro_notch2_hz gyro_notch2_cutoff
dyn_notch_count dyn_notch_q dyn_notch_min_hz dyn_notch_max_hz rpm_filter_harmonics rpm_filter_min_hz rpm_filter_q rpm_filter_fade_range_hz rpm_filter_weights
rates_type roll_rc_rate pitch_rc_rate yaw_rc_rate roll_srate pitch_srate yaw_srate roll_expo pitch_expo yaw_expo thr_mid thr_expo throttle_limit_type throttle_limit_percent""".split()
OLD42 = ["4.0", "4.1", "4.2"]; OLD45 = OLD42 + ["4.3", "4.4", "4.5"]; OLD44 = OLD42 + ["4.3", "4.4"]
REN = []  # (canon, cli, versions)
for ax in ("roll", "pitch", "yaw"): REN.append(("d_max_" + ax, "d_min_" + ax, OLD45))
REN += [("d_max_gain", "d_min_boost_gain", OLD42), ("d_max_advance", "d_min_advance", OLD42), ("simplified_d_max_gain", "simplified_dmax_gain", ["4.3", "4.4", "4.5"]),
        ("angle_p_gain", "angle_level_strength", OLD44), ("angle_limit", "level_limit", OLD44),
        ("feedforward_boost", "ff_boost", OLD42), ("feedforward_max_rate_limit", "ff_max_rate_limit", OLD42), ("feedforward_smooth_factor", "ff_smooth_factor", OLD42),
        ("dyn_idle_min_rpm", "idle_min_rpm", OLD42),
        ("gyro_lpf1_type", "gyro_lowpass_type", OLD42), ("gyro_lpf1_static_hz", "gyro_lowpass_hz", OLD42), ("gyro_lpf2_type", "gyro_lowpass2_type", OLD42), ("gyro_lpf2_static_hz", "gyro_lowpass2_hz", OLD42),
        ("gyro_lpf1_dyn_min_hz", "dyn_lpf_gyro_min_hz", OLD42), ("gyro_lpf1_dyn_max_hz", "dyn_lpf_gyro_max_hz", OLD42),
        ("dterm_lpf1_type", "dterm_lowpass_type", OLD42), ("dterm_lpf1_static_hz", "dterm_lowpass_hz", OLD42), ("dterm_lpf2_type", "dterm_lowpass2_type", OLD42), ("dterm_lpf2_static_hz", "dterm_lowpass2_hz", OLD42),
        ("dterm_lpf1_dyn_min_hz", "dyn_lpf_dterm_min_hz", OLD42), ("dterm_lpf1_dyn_max_hz", "dyn_lpf_dterm_max_hz", OLD42), ("dterm_lpf1_dyn_expo", "dyn_lpf_dterm_curve_expo", OLD42),
        ("rpm_filter_harmonics", "gyro_rpm_notch_harmonics", OLD42), ("rpm_filter_q", "gyro_rpm_notch_q", OLD42), ("rpm_filter_min_hz", "gyro_rpm_notch_min", OLD42)]
# settings that only older versions have, shown in an "other settings" box: (cli, tab)
EXTRA = [("smart_feedforward", "pid"), ("ff_interpolate_sp", "pid"), ("ff_spike_limit", "pid"), ("anti_gravity_mode", "pid"), ("anti_gravity_threshold", "pid"), ("horizon_transition", "pid"),
         ("dyn_notch_range", "filter"), ("dyn_notch_width_percent", "filter"), ("dterm_rpm_notch_harmonics", "filter"), ("dterm_rpm_notch_q", "filter"), ("dterm_rpm_notch_min", "filter"), ("rpm_notch_lpf", "filter")]
for v in ORDER:
    names = set(N[v])
    ext = json.load(open(os.path.join(WORK, v + ".json")))["settings"] if os.path.exists(os.path.join(WORK, v + ".json")) else {}
    alias = {}
    for k in CANON:
        cli = k
        for c, o, vs in REN:
            if c == k and v in vs: cli = o
        if cli in names: alias[k] = cli
    extras = [[c, tab] for c, tab in EXTRA if c in names and c not in alias.values()]
    want = set(alias.values()) | {c for c, _ in extras}
    MANUAL = {"4.0": {"dyn_notch_range": {"v": "AUTO", "values": ["HIGH", "MEDIUM", "LOW", "AUTO"], "scope": "master"}},
              "4.1": {"dyn_notch_range": {"v": "MEDIUM", "values": ["HIGH", "MEDIUM", "LOW", "AUTO"], "scope": "master"}}}
    for c, e in MANUAL.get(v, {}).items():
        if c in want and c not in ext: ext[c] = e
    settings = {}
    for cli in sorted(want):
        if cli in ext: settings[cli] = ext[cli]
    missing = sorted(want - set(settings))
    json.dump({"id": v, "label": LABEL[v], "alias": alias, "extras": extras, "settings": settings, "missing": missing}, open(f"{OUT}/{v}.json", "w"), indent=1)
    print(v, len(alias), "aliased,", len(extras), "extras,", len(settings), "with values, missing:", " ".join(missing))
json.dump({"versions": sorted([v for v in ORDER if os.path.exists(os.path.join(WORK, v + ".json"))], key=lambda v: [int(x) for x in v.split(".")], reverse=True)}, open(os.path.join(OUT, "manifest.json"), "w"))
