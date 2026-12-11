const { app, BrowserWindow, ipcMain, clipboard, nativeImage, dialog, Menu, shell } = require("electron");
const path = require("path");
const fs = require("fs");

const isMac = process.platform === "darwin";
// Many Linux distros (e.g. Ubuntu 24.04) block the Chromium sandbox helper; the app only loads its own local page.
if (process.platform === "linux") app.commandLine.appendSwitch("no-sandbox");

function createWindow() {
  const win = new BrowserWindow({
    width: 1320, height: 900, minWidth: 420, minHeight: 500,
    title: "Drone Tune Book", backgroundColor: "#141414",
    icon: path.join(__dirname, "icon.png"),
    webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.loadFile(path.join(__dirname, "app", "index.html"));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: "deny" }; });
  win.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file://")) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
}

ipcMain.handle("copyImage", (_e, dataUrl) => { clipboard.writeImage(nativeImage.createFromDataURL(String(dataUrl))); return true; });
ipcMain.handle("copyText", (_e, text) => { clipboard.writeText(String(text)); return true; });
ipcMain.handle("savePng", async (e, dataUrl, name) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const safe = String(name || "IMFPV.png").replace(/[\\/:*?"<>|]/g, "_");
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath("pictures"), safe), filters: [{ name: "PNG image", extensions: ["png"] }] });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, Buffer.from(String(dataUrl).split(",")[1], "base64"));
  return r.filePath;
});

ipcMain.handle("saveFile", async (e, text, name) => {
  const win = BrowserWindow.fromWebContents(e.sender);
  const safe = String(name || "Drone-Tune-Book-database.json").replace(/[\\/:*?"<>|]/g, "_");
  const r = await dialog.showSaveDialog(win, { defaultPath: path.join(app.getPath("documents"), safe), filters: /\.txt$/i.test(safe) ? [{ name: "Text", extensions: ["txt"] }] : [{ name: "JSON", extensions: ["json"] }] });
  if (r.canceled || !r.filePath) return false;
  fs.writeFileSync(r.filePath, String(text), "utf8");
  return r.filePath;
});

// keep the data folder of earlier versions ("IMFPV Tuning Sheet") so saved sheets carry over
app.setPath("userData", path.join(app.getPath("appData"), "IMFPV Tuning Sheet"));
app.setName("Drone Tune Book");
app.whenReady().then(() => {
  Menu.setApplicationMenu(Menu.buildFromTemplate(isMac
    ? [{ role: "appMenu" }, { role: "editMenu" }, { role: "viewMenu" }, { role: "windowMenu" }]
    : [{ role: "fileMenu" }, { role: "editMenu" }, { role: "viewMenu" }]));
  createWindow();
  app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on("window-all-closed", () => { if (!isMac) app.quit(); });
