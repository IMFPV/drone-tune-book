// compare firmware simplified-tuning results (SITL) with the JS port
global.window = {}; const c = require(require("path").join(__dirname, "../../web/core.js")); const fs = require("fs");
for (const f of fs.readdirSync(require("path").join(__dirname, "../../versions"))) c.registerVersion(JSON.parse(fs.readFileSync(require("path").join(__dirname, "../../versions", f))));
for (const v of process.argv.slice(2)) {
  const p = require("path").join(__dirname, "work", `simp-${v}.json`); if (!fs.existsSync(p)) { console.log(v, "no data"); continue; }
  c.useVersion(v); const cases = JSON.parse(fs.readFileSync(p)); let bad = 0, tot = 0; const ex = [];
  for (const cs of cases) {
    const s = c.bfDefaults(v); const lk = c.VERSIONS[v].lookups; const rev = c.VERSIONS[v].rev;
    for (const [k0, val] of Object.entries(cs.in)) { const k = rev[k0] || k0; s[k] = lk[k] ? lk[k].indexOf(String(val)) : +val; }
    c.applySimplifiedPids(s, v); c.applySimplifiedGyro(s, v); c.applySimplifiedDterm(s, v);
    for (const [k0, want] of Object.entries(cs.out)) { if (cs.in.simplified_pids_mode === "RP" && /_yaw$/.test(k0)) continue; const k = rev[k0] || k0; tot++; if (s[k] !== want) { bad++; if (ex.length < 6) ex.push(`${k0}: js ${s[k]} fw ${want}`); } }
  }
  console.log(v, `${tot - bad}/${tot} match`, ex.join(" | "));
}
