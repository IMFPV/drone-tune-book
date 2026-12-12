# Extract every CLI setting (value, range or allowed values, scope) from a running Betaflight SITL
import socket, re, sys, json, glob, os, time
src = sys.argv[1]; out = sys.argv[2]; port = int(sys.argv[3]) if len(sys.argv) > 3 else 5761
f = [p for p in (src + "/src/main/cli/settings.c", src + "/src/main/interface/settings.c") if os.path.exists(p)][0]
txt = open(f, encoding="utf-8", errors="ignore").read()
defs = {}
for h in glob.glob(src + "/src/main/**/*.h", recursive=True) + glob.glob(src + "/src/main/**/*.c", recursive=True):
    for m in re.finditer(r'#define\s+(PARAM_NAME_[A-Z0-9_]+)\s+"([a-z0-9_]+)"', open(h, encoding="utf-8", errors="ignore").read()):
        defs[m.group(1)] = m.group(2)
names = []
for m in re.finditer(r'^\s*\{\s*(PARAM_NAME_[A-Z0-9_]+|"[a-z0-9_]+")\s*,', txt, re.M):
    n = m.group(1); n = n.strip('"') if n.startswith('"') else defs.get(n)
    if n and n not in names: names.append(n)
s = socket.create_connection(("127.0.0.1", port), timeout=10)
def cmd(c, wait=5):
    s.sendall((c + "\r\n").encode()); buf = b""; t0 = time.time()
    while time.time() - t0 < wait:
        s.settimeout(0.5)
        try:
            d = s.recv(65536)
            if not d: break
            buf += d
            if buf.rstrip().endswith(b"#") and buf.count(b"\n") >= 1 and len(buf) > len(c) + 2: break
        except socket.timeout:
            if buf: break
    return buf.decode("latin1")
s.sendall(b"#\r\n"); time.sleep(1); s.settimeout(1)
try: s.recv(65536)
except Exception: pass
res = {}
for n in names:
    r = cmd("get " + n)
    blocks = [b for b in r.replace("\r", "").split("\n\n") if re.search(r"^" + re.escape(n) + r" = ", b, re.M)]
    if not blocks: continue
    b = blocks[0]
    m = re.search(r"^" + re.escape(n) + r" = (.*)$", b, re.M); val = m.group(1).strip()
    e = {"v": val}
    m = re.search(r"Allowed range: (-?\d+) - (-?\d+)", b)
    if m: e["min"], e["max"] = int(m.group(1)), int(m.group(2))
    m = re.search(r"Allowed values: (.*)", b)
    if m: e["values"] = [x.strip() for x in m.group(1).split(",")]
    m = re.search(r"Array length: (\d+)", b)
    if m: e["array"] = int(m.group(1))
    if re.search(r"^profile \d", b, re.M): e["scope"] = "profile"
    elif re.search(r"^rateprofile \d", b, re.M): e["scope"] = "rateprofile"
    else: e["scope"] = "master"
    res[n] = e
missing = [n for n in names if n not in res]
json.dump({"settings": res, "not_in_sitl": missing}, open(out, "w"), indent=0)
print(len(names), "names,", len(res), "read,", len(missing), "not in SITL")
