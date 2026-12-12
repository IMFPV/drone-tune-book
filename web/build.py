import os
HERE = os.path.dirname(os.path.abspath(__file__))
# Builds index.html (web) from template + core + labels + canvas + logo
t=open(HERE + "/template.html").read(); c=open(HERE + "/canvas.js").read()
core=open(HERE + "/core.js").read().replace('if (typeof module !== "undefined")','if (typeof module !== "undefined" && typeof window === "undefined")')
lab=open(HERE + "/labels.json").read().replace("<","\\u003c")
logo=open(HERE + "/mark.b64").read()
import glob, json
vdir = HERE + "/versions" if os.path.isdir(HERE + "/versions") else HERE + "/../versions"
vers=[json.load(open(p)) for p in sorted(glob.glob(vdir + "/*.json")) if not p.endswith("manifest.json")]
for v in vers: v.pop("missing", None)
vjs=";" + json.dumps(vers, separators=(",", ":")).replace("<", "\\u003c") + ".forEach(registerVersion);"
out=t.replace("/*CORE*/",core).replace("/*LABELS*/",lab).replace("/*CANVAS*/",c).replace("/*LOGO*/",logo).replace("/*VERSIONS*/",vjs).replace("/*QR*/",open(HERE + "/qrcode.min.js").read()).replace("/*EXTRAS*/",open(HERE + "/extras.js").read())
assert "/*" not in out[:200]
open(HERE + "/index.html","w").write(out)
print("built", len(out))
