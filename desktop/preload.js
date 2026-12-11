const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("imfpv", {
  app: true,
  copyImage: (dataUrl) => ipcRenderer.invoke("copyImage", dataUrl),
  copyText: (text) => ipcRenderer.invoke("copyText", text),
  savePng: (dataUrl, name) => ipcRenderer.invoke("savePng", dataUrl, name),
  saveFile: (text, name) => ipcRenderer.invoke("saveFile", text, name),
});
