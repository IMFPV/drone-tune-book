# Fill settings that the SITL build does not compile (RPM filter, dynamic notch, dynamic idle...) from the source code.
import re, glob, os, sys, json
def fill(src, outjson, want):
    d = json.load(open(outjson)); S = d["settings"]
    f = [p for p in (src + "/src/main/cli/settings.c", src + "/src/main/interface/settings.c") if os.path.exists(p)][0]
    txt = open(f, encoding="utf-8", errors="ignore").read()
    files = [p for p in glob.glob(src + "/src/main/**/*.[ch]", recursive=True) if "/cli/" not in p and "/cms/" not in p and "/interface/settings" not in p]
    blob = {p: open(p, encoding="utf-8", errors="ignore").read() for p in files}
    defs = {}
    for p, b in blob.items():
        for m in re.finditer(r'^\s*#define\s+([A-Z0-9_]+)\s+(.+?)\s*(?://.*)?$', b, re.M): defs.setdefault(m.group(1), m.group(2).strip())
    pdefs = {}
    for b in list(blob.values()) + [txt]:
        for m in re.finditer(r'#define\s+(PARAM_NAME_[A-Z0-9_]+)\s+"([a-z0-9_]+)"', b): pdefs[m.group(2)] = m.group(1)
    def resolve(v, depth=0):
        v = v.strip().rstrip(",")
        if re.fullmatch(r'-?\d+', v): return v
        if v.startswith("{"): return ",".join(resolve(x) for x in v.strip("{} ").split(",") if x.strip())
        if v in defs and depth < 5: return resolve(defs[v], depth + 1)
        m = re.fullmatch(r'\(?\s*(-?\d+)\s*\)?', v)
        return m.group(1) if m else None
    added = []
    for name in want:
        if name in S: continue
        key = re.escape('"' + name + '"') + "|" + (re.escape(pdefs[name]) if name in pdefs else "NOMATCH")
        m = re.search(r'\{\s*(?:' + key + r')\s*,([^\n]*)\}', txt)
        if not m: continue
        ent = m.group(1)
        fm = re.search(r'offsetof\(\s*\w+\s*,\s*([a-zA-Z0-9_]+)(?:\[[^\]]*\])?\s*\)', ent)
        if not fm: continue
        field = fm.group(1)
        e = {"scope": "profile" if "PROFILE_VALUE" in ent and "RATE" not in ent else "rateprofile" if "PROFILE_RATE_VALUE" in ent else "master"}
        r = re.search(r'minmax(?:Unsigned)?\s*=\s*\{\s*(-?[A-Z0-9_]+)\s*,\s*(-?[A-Z0-9_]+)\s*\}', ent)
        if r:
            lo, hi = resolve(r.group(1)), resolve(r.group(2))
            if lo is not None and hi is not None: e["min"], e["max"] = int(lo), int(hi)
        if "MODE_ARRAY" in ent: e["array"] = 3
        val = None
        for pat in (r'\.' + re.escape(field) + r'\s*=\s*(\{[^}]*\}|[^,\n};]+)', r'->' + re.escape(field) + r'\s*=\s*([^;\n]+);'):
            for p, b in blob.items():
                for mm in re.finditer(pat, b):
                    if "ResetFn" not in b and "PG_RESET_TEMPLATE" not in b and "RESET" not in b: break
                    val = resolve(mm.group(1))
                    if val is not None: break
                if val is not None: break
            if val is not None: break
        if val is None: continue
        e["v"] = val; e["static"] = True; S[name] = e; added.append(name)
    json.dump(d, open(outjson, "w"), indent=0)
    return added
if __name__ == "__main__":
    src, outjson = sys.argv[1], sys.argv[2]; want = sys.argv[3].split(",")
    print(fill(src, outjson, want))
