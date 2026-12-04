const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('ceiboVoz', {
  obtenerAudio: (texto) => ipcRenderer.invoke('tts-audio', texto),
  hablarLocal: (texto) => ipcRenderer.send('tts-local', texto),
  callarLocal: () => ipcRenderer.send('tts-stop')
});
