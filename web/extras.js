// ================= FC backups, compare, BF migration, QR label, clients and photos =================
const withVer = (v, fn) => { const keep = CUR; try { useVersion(knownVersion(v) ? v : keep); return fn(); } finally { useVersion(keep); } };
const verLabel = (v) => (vdata(v) || {}).label || v;
const bakDate = (ts) => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const tuneFromText = (text, v) => withVer(v, () => parseDiff(text, knownVersion(v) ? v : meta.version));
const niceKey = (k, v) => { const l = keyLabel(k); return l !== k ? l : withVer(v, () => (typeof human === "function" ? human(cliName(k, v)) : cliName(k, v))); };

// ---------- side stores: photos (one record each) and clients ----------
const dmsg = (m) => { $("#ctMsg").textContent = m; setTimeout(() => ($("#ctMsg").textContent = ""), 6000); };
const subPath = (name) => "data/users/" + uid + "/lists/" + name;
const idb = (() => {
  let p = null;
  const openDb = () => p || (p = new Promise((res, rej) => { try { const r = indexedDB.open("drone-db", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }));
  const run = async (mode, fn) => { const d = await openDb(); return new Promise((res) => { const q = fn(d.transaction("kv", mode).objectStore("kv")); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); };
  return { get: (k) => run("readonly", (s) => s.get(k)).catch(() => null), put: (k, v) => run("readwrite", (s) => s.put(v, k)), del: (k) => run("readwrite", (s) => s.delete(k)).catch(() => null) };
})();
const PHOTO_CACHE = new Map();
async function putPhoto(id, data) {
  PHOTO_CACHE.set(id, data);
  if (db && uid) { try { await db.doc(subPath("photos") + "/" + id).set({ data, at: Date.now() }); return; } catch (e) {} }
  await idb.put("photo:" + id, data);
}
async function getPhoto(id) {
  if (PHOTO_CACHE.has(id)) return PHOTO_CACHE.get(id);
  let d = null;
  if (db && uid) { try { const s = await db.doc(subPath("photos") + "/" + id).get(); if (s.exists) d = s.data().data; } catch (e) {} }
  if (!d) d = await idb.get("photo:" + id);
  if (d) PHOTO_CACHE.set(id, d);
  return d;
}
function shrinkImage(file, max = 1280, q = 0.72) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const r = Math.min(1, max / Math.max(img.width, img.height)); const cv = document.createElement("canvas"); cv.width = Math.round(img.width * r); cv.height = Math.round(img.height * r); cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(url); res(cv.toDataURL("image/jpeg", q)); };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("not an image")); };
    img.src = url;
  });
}
const photoHtml = (ids) => (ids && ids.length ? `<div class="lph">${ids.map((id) => `<img data-pid="${esc(id)}" alt="Photo" loading="lazy">`).join("")}</div>` : "");
function fillPhotos(root) { root.querySelectorAll("img[data-pid]:not([src])").forEach(async (im) => { const d = await getPhoto(im.dataset.pid); if (d && /^data:image\//.test(d)) im.src = d; else im.classList.add("miss"); }); }
document.addEventListener("click", (e) => { const im = e.target.closest("img[data-pid]"); if (!im || !im.src) return; $("#phBig").src = im.src; open("#dPhoto"); });

// photos on a new logbook entry
let nPend = [];
const drawPend = () => { $("#nThumbs").innerHTML = nPend.map((p, i) => `<span class="pth"><img src="${p.data}" alt=""><button data-pdel="${i}" aria-label="Remove photo">×</button></span>`).join(""); };
document.querySelectorAll("[data-add]").forEach((b) => b.addEventListener("click", () => { nPend = []; drawPend(); }));
$("#nFile").onchange = async (e) => {
  for (const f of [...e.target.files].slice(0, 8)) { try { nPend.push({ id: "p" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), data: await shrinkImage(f) }); } catch (err) {} }
  e.target.value = ""; drawPend();
};
$("#nThumbs").onclick = (e) => { const b = e.target.closest("[data-pdel]"); if (b) { nPend.splice(+b.dataset.pdel, 1); drawPend(); } };
function takePending() { const L = nPend; nPend = []; drawPend(); L.forEach((p) => putPhoto(p.id, p.data).catch(() => {})); return L.map((p) => p.id); }

// ---------- FC backups (diff all) ----------
function addBackup(text, label, quiet) {
  const info = backupInfo(text);
  meta.backups = meta.backups || [];
  const prev = meta.backups[meta.backups.length - 1];
  const b = { id: "b" + Date.now().toString(36), at: Date.now(), label: label || `${info.kind} ${bakDate(Date.now())}`, text, info };
  meta.backups.push(b);
  const n = prev ? compareBackups(prev.text, text).length : -1;
  const parts = [info.kind, info.board, info.version ? "BF " + info.version : "", info.lines + " lines"].filter(Boolean).join(" · ");
  addLog({ kind: "backup", title: b.label, text: parts + (n >= 0 ? `\n${n ? n + (n === 1 ? " line differs" : " lines differ") : "Same as"} ${n ? "from" : ""} the previous backup (“${prev.label}”).`.replace("  ", " ") : ""), bak: b.id });
  if (!quiet) syncView();
  return b;
}
$("#aBak").onclick = () => { $("#bkTxt").value = ""; $("#bkName").value = ""; $("#bkMsg").textContent = ""; open("#dBak"); setTimeout(() => $("#bkTxt").focus(), 40); };
$("#bkFile").onchange = async (e) => { const f = e.target.files[0]; if (!f) return; $("#bkTxt").value = await f.text(); if (!$("#bkName").value) $("#bkName").value = f.name.replace(/\.txt$/i, ""); e.target.value = ""; };
$("#bkSave").onclick = () => {
  const txt = $("#bkTxt").value; if (!/^\s*(set|feature|serial|aux|profile)\s/m.test(txt)) { $("#bkMsg").textContent = "This doesn't look like a Betaflight diff or dump."; return; }
  if (!meta.name.trim()) { $("#bkMsg").textContent = "Give the drone a frame name first (Edit drone)."; return; }
  addBackup(txt, $("#bkName").value.trim()); $("#dBak").classList.remove("open"); scheduleSave();
};
const bakOf = (id, list = meta.backups) => (list || []).find((b) => b.id === id);
function loadBackupTune(b) {
  const v = b.info && knownVersion(b.info.version) ? b.info.version : meta.version;
  if (v !== meta.version) setVersion(v);
  const r = parseDiff(b.text, meta.version);
  S = r.state; B = clone(S); meta.baseLabel = "backup " + b.label;
  meta.source = { kind: "diff", file: b.label, detail: `${r.count} values · PID profile ${r.pidProfile + 1}, rate profile ${r.rateProfile + 1} · BF ${meta.version}`, at: Date.now(), S: clone(S), warn: "" };
  render(); addLog({ kind: "tune", title: `Tune loaded from backup “${b.label}”`, text: meta.source.detail, ver: "" }); syncView();
}
function loadLogTune(e) {
  const h = e.hdr, v = headerVersion(h), ok = knownVersion(v);
  if (ok) setVersion(v);
  const r = stateFromHeader(h, meta.version);
  S = r.state; B = clone(S); meta.baseLabel = "log " + (e.title || "");
  meta.source = { kind: "log", file: e.title || "", detail: `${r.count} values · BF ${meta.version}`, at: Date.now(), S: clone(S), warn: "" };
  render(); addLog({ kind: "tune", title: `Tune loaded from log “${e.title || "log"}”`, text: "Read again from the saved log header.", ver: "" }); syncView();
}
$("#lbList").addEventListener("click", async (e) => {
  const a = e.target.closest("[data-bak]"); if (!a) return;
  const b = bakOf(a.dataset.bak); const en = (meta.log || []).find((x) => x.id === a.dataset.bak);
  const act = a.dataset.bact;
  if (act === "logtune" && en) return loadLogTune(en);
  if (!b) return;
  if (act === "dl") { try { dmsg(await saveText(b.text, fileName("backup"))); } catch (err) { dmsg("Download cancelled or not allowed."); } }
  if (act === "tune") loadBackupTune(b);
  if (act === "cmp") openCompare("b:" + b.id, (meta.backups || []).length > 1 ? "b:" + (meta.backups[meta.backups.indexOf(b) - 1] || meta.backups[1]).id : "cur");
  if (act === "mig") openMig("b:" + b.id);
});

// ---------- compare ----------
let cmpOthers = [];
async function cmpSources() {
  const out = [{ g: "This drone", id: "cur", label: "Current tune · BF " + meta.version }];
  (meta.versions || []).forEach((v, i) => out.push({ g: "This drone", id: "v:" + i, label: `Version “${v.name}” · BF ${v.version}` }));
  (meta.backups || []).forEach((b) => out.push({ g: "This drone", id: "b:" + b.id, label: `Backup “${b.label}” · ${bakDate(b.at)}` }));
  try { cmpOthers = (await listSheets()).filter((x) => x.kind !== "client" && x.id !== curId).sort((a, b) => String(a.name).localeCompare(String(b.name))); } catch (e) { cmpOthers = []; }
  cmpOthers.forEach((x) => { out.push({ g: x.name, id: "d:" + x.id, label: `${x.name} · current tune · BF ${x.version}` }); (x.backups || []).forEach((b) => out.push({ g: x.name, id: `db:${x.id}:${b.id}`, label: `${x.name} · backup “${b.label}”` })); });
  return out;
}
function cmpResolve(id) {
  if (id === "cur") return { label: (meta.name || "This drone") + " · current tune", version: meta.version, S: clone(S) };
  let m;
  if ((m = id.match(/^v:(\d+)$/))) { const v = meta.versions[+m[1]]; return { label: `“${v.name}”`, version: v.version, S: v.S }; }
  const fromBak = (b, who) => { const v = b.info && knownVersion(b.info.version) ? b.info.version : meta.version; return { label: `${who}backup “${b.label}”`, version: v, text: b.text, get S() { return tuneFromText(b.text, v).state; } }; };
  if ((m = id.match(/^b:(.+)$/))) return fromBak(bakOf(m[1]), "");
  if ((m = id.match(/^d:(.+)$/))) { const x = cmpOthers.find((y) => y.id === m[1]); const v = knownVersion(x.version) ? x.version : LATEST; return { label: x.name, version: v, S: Object.assign(sheetDefaults(v), x.S) }; }
  if ((m = id.match(/^db:([^:]+):(.+)$/))) { const x = cmpOthers.find((y) => y.id === m[1]); return fromBak(bakOf(m[2], x.backups), x.name + " · "); }
  return null;
}
async function openCompare(a = "cur", b) {
  const src = await cmpSources();
  const opts = (sel) => { let g = "", h = ""; for (const s of src) { if (s.g !== g) { if (g) h += "</optgroup>"; g = s.g; h += `<optgroup label="${esc(g)}">`; } h += `<option value="${esc(s.id)}"${s.id === sel ? " selected" : ""}>${esc(s.label)}</option>`; } return h + "</optgroup>"; };
  if (!b) b = src.find((s) => s.id !== a && s.id.startsWith("v:")) ? src.filter((s) => s.id.startsWith("v:")).pop().id : (src.find((s) => s.id !== a) || {}).id || a;
  $("#cmA").innerHTML = opts(a); $("#cmB").innerHTML = opts(b);
  open("#dCmp"); drawCompare();
}
const vcell = (v) => (v === null || v === undefined ? '<i class="dflt">default</i>' : esc(v));
function drawCompare() {
  const A = cmpResolve($("#cmA").value), Bx = cmpResolve($("#cmB").value), only = $("#cmOnly").checked;
  if (!A || !Bx) { $("#cmOut").innerHTML = ""; return; }
  const head = `<tr><th>Setting</th><th>${esc(A.label)}</th><th>${esc(Bx.label)}</th></tr>`;
  if (A.text && Bx.text) {
    const rows = compareBackups(A.text, Bx.text);
    $("#cmInfo").textContent = rows.length ? `${rows.length} ${rows.length === 1 ? "line differs" : "lines differ"} · whole FC setup` : "The two backups are the same.";
    let sec = "", h = "";
    for (const r of rows) { if (r.sec !== sec) { sec = r.sec; h += `<tr class="sec"><td colspan="3">${esc(sec)}</td></tr>`; } h += `<tr class="df"><td>${esc(r.key)}</td><td>${vcell(r.a)}</td><td>${vcell(r.b)}</td></tr>`; }
    $("#cmOut").innerHTML = rows.length ? `<table class="cmt">${head}${h}</table><p class="msg">“default” means the line isn't in that diff, so Betaflight uses its default there.</p>` : "";
    return;
  }
  const vA = A.version; let SB = Bx.S, note = "";
  if (Bx.version !== vA) { SB = withVer(vA, () => migrateReport(Bx.S, Bx.version, vA).state); note = ` · ${Bx.label} is on BF ${Bx.version}: its values are lined up to BF ${vA}`; }
  const SA = A.S, groups = [["PID profile", "profile"], ["Rates", "rateprofile"], ["Filters, motors and more", "master"]];
  let h = "", nd = 0;
  for (const [title, sc] of groups) {
    const ks = scopeKeys(sc, vA).filter((k) => k in SA || k in SB);
    let rows = "";
    for (const k of ks) {
      const a = SA[k] === undefined ? null : fmtIn(k, SA[k], vA), b = SB[k] === undefined ? null : fmtIn(k, SB[k], vA), df = String(a) !== String(b);
      if (df) nd++; if (only && !df) continue;
      rows += `<tr class="${df ? "df" : ""}"><td>${esc(niceKey(k, vA))}</td><td>${vcell(a)}</td><td>${vcell(b)}</td></tr>`;
    }
    if (rows) h += `<tr class="sec"><td colspan="3">${title}</td></tr>` + rows;
  }
  $("#cmInfo").textContent = (nd ? `${nd} ${nd === 1 ? "value differs" : "values differ"}` : "Same tune") + note;
  $("#cmOut").innerHTML = h ? `<table class="cmt">${head}${h}</table>` : "";
}
$("#cmA").onchange = $("#cmB").onchange = $("#cmOnly").onchange = drawCompare;
$("#cmSwap").onclick = () => { const a = $("#cmA").value; $("#cmA").value = $("#cmB").value; $("#cmB").value = a; drawCompare(); };
$("#cCmp").onclick = () => openCompare("cur");

// ---------- move to another Betaflight version ----------
let migR = null;
function migSource() {
  const id = $("#mgSrc").value;
  if (id === "cur") return { label: "current tune", version: meta.version, S: clone(S) };
  const b = bakOf(id.slice(2)); const v = b.info && knownVersion(b.info.version) ? b.info.version : meta.version; const r = tuneFromText(b.text, v);
  return { label: `backup “${b.label}”`, version: v, S: r.state, bak: b, pidP: r.pidProfile, rateP: r.rateProfile };
}
function openMig(src = "cur") {
  $("#mgSrc").innerHTML = `<option value="cur">Current tune · BF ${esc(verLabel(meta.version))}</option>` + (meta.backups || []).map((b) => `<option value="b:${esc(b.id)}">Backup “${esc(b.label)}” · BF ${esc((b.info && b.info.version) || "?")}</option>`).join("");
  $("#mgSrc").value = src; fillMigTo(); open("#dMig"); drawMig();
}
function fillMigTo() {
  const s = migSource(), keep = $("#mgTo").value;
  const L = versionList().filter((v) => v.id !== s.version);
  $("#mgTo").innerHTML = L.map((v) => `<option value="${v.id}">Betaflight ${esc(v.label)}</option>`).join("");
  $("#mgTo").value = L.some((v) => v.id === keep) ? keep : (L[0] || {}).id;
}
function drawMig() {
  const s = migSource(), to = $("#mgTo").value; if (!to) { $("#mgOut").innerHTML = '<p class="msg">No other version in the list.</p>'; return; }
  migR = withVer(to, () => migrateReport(s.S, s.version, to)); migR.src = s;
  const li = (arr, f) => `<ul>${arr.map((x) => `<li>${f(x)}</li>`).join("")}</ul>`;
  const blk = (cls, title, body) => `<div class="mgb ${cls}"><b>${title}</b>${body}</div>`;
  let h = `<p class="mgh">${esc(s.label)} · Betaflight ${esc(verLabel(s.version))} → <b>${esc(verLabel(to))}</b></p>`;
  if (migR.dswap) h += blk("warn", "D Min and D Max work the other way round", `<p>${s.version.startsWith("4") ? "Up to 4.5 the D column is the peak and D Min the low value; from 2025.12 D is the low value and D Max the peak." : "From 2025.12 D is the low value and D Max the peak; up to 4.5 D is the peak and D Min the low value."} ${migR.moved.some((x) => /^d/.test(x.k)) ? " The values are swapped for you:" : " Your D values were the defaults, so the new defaults are used."}</p>` + li(migR.moved.filter((x) => /^d/.test(x.k)), (x) => `${esc(niceKey(x.k, to))}: ${esc(x.a)} → <b>${esc(x.b)}</b>`));
  if (migR.agScale) h += blk("warn", "Anti-gravity uses a new scale", `<p>Gain ${esc((migR.moved.find((x) => x.k === "anti_gravity_gain") || {}).a || "")} becomes <b>${esc((migR.moved.find((x) => x.k === "anti_gravity_gain") || {}).b || "")}</b>.</p>`);
  const ren = migR.renamed.filter((x) => !(migR.dswap && /^d_max_/.test(x.k)));
  if (ren.length) h += blk("", `Renamed (${ren.length})`, "<p>An old diff with these names would fail in the CLI; the new names are used.</p>" + li(ren, (x) => `<code>${esc(x.a)}</code> → <code>${esc(x.b)}</code>`));
  if (migR.dropped.length) h += blk("bad", `Not in Betaflight ${esc(verLabel(to))} (${migR.dropped.length})`, "<p>Your value can't be carried over.</p>" + li(migR.dropped, (x) => `<code>${esc(x.cli)}</code> = ${esc(x.a)}`));
  if (migR.reset.length) h += blk("bad", `Back to the default (${migR.reset.length})`, "<p>The value isn't valid in the new version, so its default is used. Check these after flashing.</p>" + li(migR.reset, (x) => `<code>${esc(x.cli)}</code>: ${esc(x.a)} → <b>${esc(x.b)}</b>`));
  if (migR.added.length) h += blk("", `New in Betaflight ${esc(verLabel(to))} (${migR.added.length})`, "<p>They start at the default.</p>" + li(migR.added, (x) => `<code>${esc(x.cli)}</code> = ${esc(x.b)}`));
  if (migR.newDefaults) h += `<p class="msg" style="margin:8px 0 0">${migR.newDefaults} settings you never changed take the Betaflight ${esc(verLabel(to))} defaults.</p>`;
  if (!migR.dswap && !migR.agScale && !ren.length && !migR.dropped.length && !migR.reset.length && !migR.added.length) h += blk("ok", "Nothing to change", "<p>Every setting of this tune carries over as it is.</p>");
  $("#mgOut").innerHTML = h;
  $("#mgRestL").hidden = !s.bak; $("#mgApply").textContent = s.bak ? `Load into this drone on BF ${verLabel(to)}` : `Switch this drone to BF ${verLabel(to)}`; $("#mgMsg").textContent = "";
}
$("#mgSrc").onchange = () => { fillMigTo(); drawMig(); };
$("#mgTo").onchange = drawMig;
function backupRest(text, from, to) {
  const tuneCli = new Set(); [from, to].forEach((v) => keysOf(v).forEach((k) => { tuneCli.add(cliName(k, v)); tuneCli.add(k); }));
  const secs = {};
  for (const x of backupLines(text).values()) {
    if (/^(board_name|manufacturer_id|active )/.test(x.key) || x.key.startsWith("active ")) continue;
    if (/^set\s/i.test(x.line) && tuneCli.has(x.key)) continue;
    (secs[x.sec] = secs[x.sec] || []).push(x.line);
  }
  return secs;
}
function migCli() {
  const s = migR.src, to = migR.to, st = migR.state;
  return withVer(to, () => {
    const D = bfDefaults(to), ch = (sc) => scopeKeys(sc, to).filter((k) => k in st && fmtIn(k, st[k], to) !== fmtIn(k, D[k], to));
    const setl = (ks) => ks.map((k) => `set ${cliName(k, to)} = ${fmtIn(k, st[k], to)}`);
    const L = [`# Drone DB — ${meta.name || "drone"}: ${s.label} moved from Betaflight ${verLabel(s.version)} to ${verLabel(to)}`, `# Paste in the CLI tab of Betaflight ${verLabel(to)}, after flashing with "Full chip erase".`, ""];
    const rest = s.bak && $("#mgRest").checked ? backupRest(s.bak.text, s.version, to) : null;
    if (rest) {
      L.push("# --- the rest of the backup, as it was (not checked: a line Betaflight doesn't know shows an error and is skipped) ---", "batch start", "");
      if (rest.master) L.push(...rest.master, "");
      Object.keys(rest).filter((k) => k !== "master").sort().forEach((k) => L.push(k, ...rest[k], ""));
    }
    L.push("# --- tune (filters and motor) ---", ...setl(ch("master")), "");
    L.push("# --- tune (PID profile) ---"); if (s.bak) L.push("profile " + (s.pidP || 0)); L.push(...setl(ch("profile")), "");
    L.push("# --- tune (rate profile) ---"); if (s.bak) L.push("rateprofile " + (s.rateP || 0)); L.push(...setl(ch("rateprofile")), "");
    if (rest) L.push("batch end", "");
    L.push("save", "");
    return L.join("\n");
  });
}
$("#mgCli").onclick = () => { $("#cTxt").value = migCli(); $("#cOnly").parentElement.hidden = true; $("#cMsg").className = "msg"; $("#cMsg").textContent = `Made for Betaflight ${verLabel(migR.to)}.`; $("#dMig").classList.remove("open"); open("#dCli"); };
$("#mgApply").onclick = () => {
  if (!migR) return; const from = migR.src.version, to = migR.to;
  S = clone(migR.state); B = meta.baseLabel === "Betaflight defaults" ? bfDefaults(to) : convertState(B, meta.version, to);
  setVersion(to); savePref(); render();
  const n = (a) => a.length;
  addLog({ kind: "note", title: `Betaflight ${verLabel(from)} → ${verLabel(to)}`, text: `Moved the ${migR.src.label}: ${n(migR.renamed)} renamed, ${n(migR.dropped)} not available, ${n(migR.reset)} back to default, ${n(migR.added)} new.${migR.dswap ? " D and D Min/D Max swapped." : ""}` });
  syncView(); scheduleSave(); $("#mgMsg").textContent = "Done: the drone is now on Betaflight " + verLabel(to) + ".";
};
$("#cMig").onclick = () => openMig("cur");

// ---------- QR label ----------
let qrWhat = "tune", qrSize = "wide", qrText = "";
function qrPayload(what) {
  if (what === "tune") {
    const L = diffText().split("\n").filter((l) => l && !l.startsWith("#"));
    return [`# ${meta.name || "drone"} · BF ${meta.version}${meta.tune ? " · " + meta.tune : ""}`].concat(L).join("\n");
  }
  const d = meta.drone, row = (k, v) => (v ? `${k}: ${v}` : "");
  return ["Drone DB", meta.name || "drone", [d.cls, "Betaflight " + verLabel(meta.version)].filter(Boolean).join(" · "), row("Frame", partStr(d.fbrand, d.frame)), row("FC", droneVal("elec")), row("ESC", droneVal("esc")), row("Motors", droneVal("motors")), row("Props", droneVal("props")), row("Battery", droneVal("batt")), row("Video", droneVal("video")), row("RX", droneVal("rx")), row("Weight", droneVal("weight")), row("Tune", meta.tune), row("Owner", clientName(meta.client)), row("Updated", bakDate(Date.now()))].filter(Boolean).join("\n");
}
function makeQr(text) {
  qrcode.stringToBytes = qrcode.stringToBytesFuncs["UTF-8"];
  for (const ec of ["M", "L"]) { try { const q = qrcode(0, ec); q.addData(text, "Byte"); q.make(); return q; } catch (e) {} }
  return null;
}
function wrapText(c, text, maxW) { const words = String(text).split(/\s+/), out = []; let line = ""; for (const w of words) { const t = line ? line + " " + w : w; if (c.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
function drawQr() {
  let txt = qrPayload(qrWhat), q = makeQr(txt), note = "";
  if (!q && qrWhat === "tune") { note = "The tune is too long for one QR: the label holds the drone details instead."; txt = qrPayload("info"); q = makeQr(txt); }
  qrText = txt;
  const cv = $("#qrCv"), wide = qrSize === "wide", W = wide ? 1200 : 900, H = wide ? 560 : 1180;
  cv.width = W; cv.height = H; const c = cv.getContext("2d");
  c.fillStyle = "#fff"; c.fillRect(0, 0, W, H);
  const qs = wide ? 500 : 780, qx = 30, qy = 30;
  if (q) { const n = q.getModuleCount(), m = Math.floor(qs / (n + 2)), off = Math.floor((qs - m * n) / 2); c.fillStyle = "#000"; for (let r = 0; r < n; r++) for (let k = 0; k < n; k++) if (q.isDark(r, k)) c.fillRect(qx + off + k * m, qy + off + r * m, m, m); }
  const tx = wide ? qs + 70 : 50, ty = wide ? 70 : qs + 100, tw = W - tx - 40;
  const d = meta.drone; c.fillStyle = "#000"; c.textBaseline = "alphabetic";
  c.font = "800 60px Inter, system-ui, sans-serif"; let y = ty;
  wrapText(c, meta.name || "Drone", tw).slice(0, 2).forEach((l) => { c.fillText(l, tx, y); y += 64; });
  c.font = "600 30px Inter, system-ui, sans-serif"; c.fillStyle = "#444";
  c.fillText([d.cls, "Betaflight " + verLabel(meta.version), meta.tune ? "tune " + meta.tune : ""].filter(Boolean).join(" · "), tx, y + 4); y += 52;
  c.font = "500 28px Inter, system-ui, sans-serif"; c.fillStyle = "#111";
  const rows = [[droneVal("elec"), droneVal("esc")].filter(Boolean).join(" + "), droneVal("motors"), droneVal("props"), droneVal("batt"), droneVal("video")].filter(Boolean);
  for (const r of rows) { for (const l of wrapText(c, r, tw).slice(0, 2)) { if (y > H - 80) break; c.fillText(l, tx, y); y += 38; } }
  c.font = "600 24px Inter, system-ui, sans-serif"; c.fillStyle = "#666";
  const own = clientName(meta.client);
  c.fillText([own ? "Owner: " + own : "", bakDate(Date.now()), "Drone DB"].filter(Boolean).join(" · "), tx, H - 36);
  c.font = "600 22px Inter, system-ui, sans-serif"; c.fillStyle = "#666";
  if (wide) c.fillText(qrWhat === "tune" && !note ? "Scan: the tune, ready for the CLI" : "Scan: drone details", qx + 10, qy + qs + 22);
  $("#qrMsg").textContent = note || (q ? `${txt.length} characters in the QR.` : "Too much text for a QR code.");
}
$("#qrWhat").onclick = (e) => { const b = e.target.closest("[data-q]"); if (!b) return; qrWhat = b.dataset.q; $("#qrWhat").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); drawQr(); };
$("#qrSize").onclick = (e) => { const b = e.target.closest("[data-s]"); if (!b) return; qrSize = b.dataset.s; $("#qrSize").querySelectorAll("button").forEach((x) => x.classList.toggle("on", x === b)); drawQr(); };
$("#cQr").onclick = () => { open("#dQr"); drawQr(); };
$("#qrSave").onclick = async () => {
  const nm = fileName("label").replace(/\.txt$/, ".png"), url = $("#qrCv").toDataURL("image/png");
  try {
    if (window.imfpv && imfpv.savePng) { const p = await imfpv.savePng(url, nm); $("#qrMsg").textContent = p ? "Saved " + p : "Save cancelled."; return; }
    if (downloads) { const blob = await (await fetch(url)).blob(); await downloads.save({ filename: nm, data: blob }); $("#qrMsg").textContent = "Saved " + nm; return; }
    $("#qrMsg").textContent = "Saving images isn't allowed here: take a screenshot of the label.";
  } catch (e) { $("#qrMsg").textContent = "Save cancelled or not allowed."; }
};
$("#qrCopy").onclick = async () => { try { if (window.imfpv) await imfpv.copyText(qrText); else await navigator.clipboard.writeText(qrText); $("#qrMsg").textContent = "QR text copied."; } catch (e) { $("#qrMsg").textContent = "Copy isn't allowed here."; } };

// ---------- clients (Pro): one hangar each ----------
const CL_LS = "ddb-clients";
let CLIENTS = [], curClient = null;
const clLocal = () => { try { return JSON.parse(localStorage.getItem(CL_LS) || "[]"); } catch (e) { return []; } };
async function listClients() {
  const loc = clLocal();
  if (db && uid) { try { const q = await db.collection(subPath("clients")).get(); const cl = q.docs.map((d) => ({ ...d.data(), id: d.id })); const ids = new Set(cl.map((x) => x.id)); return cl.concat(loc.filter((x) => !ids.has(x.id))); } catch (e) {} }
  return loc;
}
async function putClient(c) {
  c.saved = Date.now();
  const i = CLIENTS.findIndex((x) => x.id === c.id); if (i >= 0) CLIENTS[i] = c; else CLIENTS.push(c);
  if (db && uid) { try { await db.doc(subPath("clients") + "/" + c.id).set(c); localStorage.setItem(CL_LS, JSON.stringify(clLocal().filter((x) => x.id !== c.id))); return; } catch (e) {} }
  const all = clLocal(); const j = all.findIndex((x) => x.id === c.id); if (j >= 0) all[j] = c; else all.push(c); localStorage.setItem(CL_LS, JSON.stringify(all));
}
async function delClient(id) {
  CLIENTS = CLIENTS.filter((x) => x.id !== id);
  if (db && uid) { try { await db.doc(subPath("clients") + "/" + id).delete(); } catch (e) {} }
  try { localStorage.setItem(CL_LS, JSON.stringify(clLocal().filter((x) => x.id !== id))); } catch (e) {}
}
const clientName = (id) => (id && (CLIENTS.find((c) => c.id === id) || {}).name) || "";
const initials = (n) => String(n || "?").trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase() || "?";
function fillClientSel() {
  const cs = CLIENTS.slice().sort((a, b) => a.name.localeCompare(b.name));
  $("#clSel").innerHTML = `<option value="">— no client —</option>` + cs.map((c) => `<option value="${esc(c.id)}">${esc(c.name)}</option>`).join("") + `<option value="__new">+ New client…</option>`;
  $("#clSel").value = meta.client || "";
}
function syncClientRow() { const cl = meta.mode === "pro" && meta.owner === "client"; $("#clRow").hidden = !cl; if (cl) fillClientSel(); }
$("#clSel").onchange = () => { if ($("#clSel").value === "__new") { $("#clSel").value = meta.client || ""; editClient(null, true); return; } meta.client = $("#clSel").value; syncView(); scheduleSave(); };
let clEditing = null, clForDrone = false;
function editClient(c, forDrone = false) {
  clEditing = c; clForDrone = forDrone;
  $("#clTitle").textContent = c ? "Client" : "New client";
  ["name", "phone", "email", "notes"].forEach((f) => ($("#cl_" + f).value = (c && c[f]) || ""));
  $("#clDel").hidden = !c; $("#clDel").textContent = "Delete client"; delete $("#clDel").dataset.sure; $("#clMsg").textContent = "";
  open("#dClient"); setTimeout(() => $("#cl_name").focus(), 40);
}
$("#clSave").onclick = async () => {
  const name = $("#cl_name").value.trim(); if (!name) { $("#clMsg").textContent = "The client needs a name."; $("#cl_name").focus(); return; }
  const c = Object.assign({}, clEditing || { id: "c" + Date.now().toString(36), at: Date.now() }, { name, phone: $("#cl_phone").value.trim(), email: $("#cl_email").value.trim(), notes: $("#cl_notes").value.trim() });
  await putClient(c); $("#dClient").classList.remove("open");
  if (clForDrone) { meta.client = c.id; fillClientSel(); syncView(); scheduleSave(); return; }
  openClient(c.id);
};
$("#clDel").onclick = async () => {
  const b = $("#clDel"); if (!b.dataset.sure) { b.dataset.sure = "1"; b.textContent = "Sure? Their drones stay"; return; }
  await delClient(clEditing.id); $("#dClient").classList.remove("open"); goHome();
};
$("#hNewCl").onclick = () => editClient(null);
const clientDrones = (id) => homeAll.filter((x) => x.kind !== "client" && x.client === id);
const lastWork = (ds) => Math.max(0, ...ds.map((x) => Math.max(x.saved || 0, ...(x.log || []).map((e) => e.at || 0))));
function clientCard(c) {
  const ds = clientDrones(c.id), lw = lastWork(ds);
  return `<button class="hit hcl" data-kopen="${esc(c.id)}"><span class="kav">${esc(initials(c.name))}</span><div class="hb2"><div><b>${esc(c.name)}</b> <span class="own">CLIENT</span></div><span class="sp">${esc([c.phone, c.email].filter(Boolean).join(" · ") || c.notes || "No contact yet")}</span><div class="ft"><span class="tc">${ds.length} ${ds.length === 1 ? "drone" : "drones"}</span>${lw ? "last work " + esc(ago(lw)) : ""}</div></div></button>`;
}
async function openClient(id) {
  const c = CLIENTS.find((x) => x.id === id); if (!c) return goHome();
  await goHome(); curClient = c; document.body.classList.add("cli"); window.scrollTo(0, 0); drawClient();
}
function drawClient() {
  const c = curClient; if (!c) return;
  $("#kIni").textContent = initials(c.name); $("#kName").textContent = c.name;
  $("#kSum").textContent = [c.phone, c.email].filter(Boolean).join(" · ") || "No contact details";
  $("#kNotes").textContent = c.notes || ""; $("#kNotes").hidden = !c.notes;
  const ds = clientDrones(c.id).sort((a, b) => b.saved - a.saved);
  const card = (x) => { const d = x.drone || {}; return `<button class="hit" data-hopen="${esc(x.id)}">${okPhoto(d.photo) ? `<img src="${d.photo}" alt="">` : `<span class="ph0">${esc(((x.name || "?").trim()[0] || "?").toUpperCase())}</span>`}<div class="hb2"><div><b>${esc(x.name)}</b> <span class="ctag">${esc(d.cls || "")}</span></div><span class="sp">${esc(sheetSum(x) || "No details yet")}</span><div class="ft"><span class="tc">${x.tune ? "Tune: " + esc(x.tune) : "BF " + esc(x.version)}</span><span class="ag">${esc(ago(x.saved))}</span></div></div></button>`; };
  $("#kDrones").innerHTML = ds.map(card).join("") + `<button class="hadd" id="kAdd"><i>+</i>Add a drone for ${esc(c.name)}</button>`;
  const ent = []; ds.forEach((x) => (x.log || []).forEach((e) => ent.push(Object.assign({ drone: x }, e))));
  ent.sort((a, b) => b.at - a.at);
  const np = ent.reduce((n, e) => n + (e.photos || []).length, 0);
  $("#kNd").textContent = ds.length; $("#kNj").textContent = ent.length; $("#kNp").textContent = np;
  $("#kHist").innerHTML = ent.length ? ent.map((e, j) => { const [lab, col] = LKIND[e.kind] || LKIND.note; return `<div class="le"><span class="ld">${esc(dayLabel(e.at))}</span><div class="lr"><i style="background:${col}"></i>${j < ent.length - 1 ? "<s></s>" : ""}</div><div class="lc"><div class="lh"><em style="color:${col}">${lab}</em><b>${esc(e.title || "")}</b><button class="btn kd" data-hopen="${esc(e.drone.id)}">${esc(e.drone.name)}</button></div>${e.text ? `<span class="lt">${esc(e.text)}</span>` : ""}${photoHtml(e.photos)}</div></div>`; }).join("") : `<div class="lempty">No work yet. Add a drone, then its tunes, logs, repairs and photos show up here.</div>`;
  fillPhotos($("#kHist"));
}
$("#kBack").onclick = () => goHome();
$("#kEdit").onclick = () => editClient(curClient);
$("#cmain").addEventListener("click", (e) => {
  if (e.target.closest("#kAdd") || e.target.closest("#kNew")) { const id = curClient.id; newDrone("client"); meta.client = id; syncOwner(); syncView(); return; }
  const b = e.target.closest("[data-hopen]"); if (b) openSheet(homeAll.find((x) => x.id === b.dataset.hopen));
});
$("#kReport").onclick = () => {
  const c = curClient, ds = clientDrones(c.id).sort((a, b) => String(a.name).localeCompare(String(b.name)));
  const L = [`WORK REPORT — ${c.name}`, [c.phone, c.email].filter(Boolean).join(" · "), `Date: ${bakDate(Date.now())}`, ""];
  for (const x of ds) {
    L.push(`■ ${x.name}${(x.drone || {}).cls ? " (" + x.drone.cls + ")" : ""} — Betaflight ${x.version}`); const s = sheetSum(x); if (s) L.push("  " + s);
    (x.log || []).slice().sort((a, b) => a.at - b.at).forEach((e) => { L.push(`  ${new Date(e.at).toLocaleDateString("en-GB")}  ${(LKIND[e.kind] || LKIND.note)[0]}  ${e.title || ""}`); if (e.text) e.text.split("\n").forEach((t) => L.push("      " + t)); if ((e.photos || []).length) L.push(`      ${e.photos.length} photo${e.photos.length > 1 ? "s" : ""}`); });
    L.push("");
  }
  L.push("Made with Drone DB");
  $("#rpTxt").value = L.join("\n"); $("#rpMsg").textContent = ""; open("#dRep");
};
$("#rpCopy").onclick = async () => { try { if (window.imfpv) await imfpv.copyText($("#rpTxt").value); else await navigator.clipboard.writeText($("#rpTxt").value); $("#rpMsg").textContent = "Copied."; } catch (e) { $("#rpTxt").select(); $("#rpMsg").textContent = "Copy isn't allowed here: the text is selected, copy it manually."; } };
$("#rpSave").onclick = async () => { try { $("#rpMsg").textContent = await saveText($("#rpTxt").value, `${(curClient.name || "client").replace(/[^\p{L}\p{N} ._-]+/gu, "").replace(/\s+/g, "-")}_report_${fileStamp()}.txt`); } catch (e) { $("#rpMsg").textContent = "Saving cancelled or not allowed."; } };
