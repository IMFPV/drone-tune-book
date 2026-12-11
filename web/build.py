import os
HERE = os.path.dirname(os.path.abspath(__file__))
# Builds index.html (web) from template + core + labels + canvas + logo
t=open(HERE + "/template.html").read(); c=open(HERE + "/canvas.js").read()
core=open(HERE + "/core.js").read().replace('if (typeof module !== "undefined")','if (typeof module !== "undefined" && typeof window === "undefined")')
lab=open(HERE + "/labels.json").read().replace("<","\\u003c")
logo=open(HERE + "/mark.b64").read()
out=t.replace("/*CORE*/",core).replace("/*LABELS*/",lab).replace("/*CANVAS*/",c).replace("/*LOGO*/",logo)
assert "/*" not in out[:200]
open(HERE + "/index.html","w").write(out)
print("built", len(out))
