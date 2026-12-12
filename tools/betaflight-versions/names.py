import re, glob, os, json, sys
def names(src):
    f = [p for p in (src + "/src/main/cli/settings.c", src + "/src/main/interface/settings.c") if os.path.exists(p)][0]
    txt = open(f, encoding="utf-8", errors="ignore").read()
    defs = {}
    for h in glob.glob(src + "/src/main/**/*.[ch]", recursive=True):
        for m in re.finditer(r'#define\s+(PARAM_NAME_[A-Z0-9_]+)\s+"([a-z0-9_]+)"', open(h, encoding="utf-8", errors="ignore").read()): defs[m.group(1)] = m.group(2)
    out = []
    for m in re.finditer(r'^\s*\{\s*(PARAM_NAME_[A-Z0-9_]+|"[a-z0-9_]+")\s*,', txt, re.M):
        n = m.group(1); n = n.strip('"') if n.startswith('"') else defs.get(n)
        if n and n not in out: out.append(n)
    return out
if __name__ == "__main__":
    # usage: names.py <version id> <betaflight source dir> [work dir]
    v, src = sys.argv[1], sys.argv[2]; work = sys.argv[3] if len(sys.argv) > 3 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "work")
    os.makedirs(work, exist_ok=True); p = os.path.join(work, "names.json")
    allv = json.load(open(p)) if os.path.exists(p) else {}
    allv[v] = names(src); json.dump(allv, open(p, "w")); print(v, len(allv[v]), "settings")
