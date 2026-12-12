# Run random simplified-tuning combos on a running SITL and record what the firmware computes.
import socket, time, re, json, random, sys
ver, out, n = sys.argv[1], sys.argv[2], int(sys.argv[3])
dmaxname = "simplified_dmax_gain" if ver in ("4.3", "4.4", "4.5") else "simplified_d_max_gain"
d4 = "d_min" if ver in ("4.3", "4.4", "4.5") else "d_max"
s = socket.create_connection(("127.0.0.1", 5761), timeout=10)
def cmd(c, wait=4):
    s.sendall((c + "\r\n").encode()); buf = b""; t0 = time.time()
    while time.time() - t0 < wait:
        s.settimeout(0.4)
        try:
            d = s.recv(65536)
            if not d: break
            buf += d
            if buf.rstrip().endswith(b"#") and len(buf) > len(c) + 2: break
        except socket.timeout:
            if buf: break
    return buf.decode("latin1")
s.sendall(b"#\r\n"); time.sleep(1); s.settimeout(1)
try: s.recv(65536)
except Exception: pass
random.seed(7)
cases = []
outk = [f"{p}_{a}" for a in ("roll", "pitch", "yaw") for p in ("p", "i", "d", "f", d4)] + ["gyro_lpf1_dyn_min_hz", "gyro_lpf1_dyn_max_hz", "gyro_lpf2_static_hz", "dterm_lpf1_dyn_min_hz", "dterm_lpf1_dyn_max_hz", "dterm_lpf2_static_hz"]
for i in range(n):
    inp = {"simplified_pids_mode": random.choice(["RP", "RPY"]), "simplified_master_multiplier": random.randrange(0, 201, 5), "simplified_pi_gain": random.randrange(0, 201, 5),
           "simplified_d_gain": random.randrange(0, 201, 5), "simplified_feedforward_gain": random.randrange(0, 201, 5), "simplified_i_gain": random.randrange(0, 201, 5),
           dmaxname: random.randrange(0, 201, 5), "simplified_pitch_d_gain": random.randrange(0, 201, 5),
           "simplified_pitch_pi_gain": random.randrange(0, 201, 5), "simplified_gyro_filter": "ON", "simplified_dterm_filter": "ON",
           "simplified_gyro_filter_multiplier": random.randrange(10, 201, 5), "simplified_dterm_filter_multiplier": random.randrange(10, 201, 5)}
    for k, v in inp.items(): cmd(f"set {k} = {v}")
    cmd("simplified_tuning apply")
    res = {}
    for k in outk:
        r = cmd("get " + k); m = re.search(r"^" + k + r" = (-?\d+)", r, re.M)
        if m: res[k] = int(m.group(1))
    cases.append({"in": inp, "out": res})
json.dump(cases, open(out, "w"))
print(len(cases), "cases")
