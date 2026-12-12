# Makes the offline desktop copy app/index.html from the web build ../tool/index.html:
# local Inter fonts instead of Google Fonts, no claude.ai manifest, strict CSP.
import os, re, shutil
HERE = os.path.dirname(os.path.abspath(__file__))
t = open(os.path.join(HERE, "..", "web", "index.html"), encoding="utf-8").read()
t = re.sub(r'<script type="application/json" id="claude-artifacts-manifest">.*?</script>\n?', "", t, count=1)
t = re.sub(r'<link rel="preconnect" href="https://fonts.googleapis.com">\n?', "", t, count=1)
ff = "".join('@font-face{font-family:Inter;font-style:normal;font-weight:%d;font-display:swap;src:url(fonts/inter-%d.woff2) format("woff2")}' % (w, w) for w in (400, 500, 600, 700, 800))
t = re.sub(r'<link href="https://fonts.googleapis.com/css2[^>]*>', "<style>" + ff + "</style>", t, count=1)
csp = '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'; img-src \'self\' data: blob:; style-src \'self\' \'unsafe-inline\'; script-src \'self\' \'unsafe-inline\'; font-src \'self\'; connect-src \'self\' https://raw.githubusercontent.com">'
t = t.replace('<meta name="viewport" content="width=device-width, initial-scale=1">', '<meta name="viewport" content="width=device-width, initial-scale=1">\n' + csp, 1)
assert "googleapis" not in t and "claude-artifacts-manifest" not in t
open(os.path.join(HERE, "app", "index.html"), "w", encoding="utf-8").write(t)
shutil.copy(os.path.join(HERE, "LICENSE"), os.path.join(HERE, "app", "LICENSE.txt"))
print("app/index.html", len(t))
