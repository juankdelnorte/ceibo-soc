const { app, BrowserWindow, ipcMain } = require('electron');
const { execFile } = require('child_process');
const path = require('path');

app.commandLine.appendSwitch('enable-speech-dispatcher');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function dividirTexto(texto, max = 180) {
  const limpio = String(texto || '').replace(/\s+/g, ' ').trim();
  if (!limpio) return [];
  const partes = [];
  let resto = limpio;
  while (resto.length > max) {
    let corte = resto.lastIndexOf('. ', max);
    if (corte < 40) corte = resto.lastIndexOf(', ', max);
    if (corte < 40) corte = resto.lastIndexOf(' ', max);
    if (corte < 1) corte = max;
    partes.push(resto.slice(0, corte + 1).trim());
    resto = resto.slice(corte + 1).trim();
  }
  if (resto) partes.push(resto);
  return partes;
}

ipcMain.handle('tts-audio', async (_ev, texto) => {
  try {
    const fragmentos = dividirTexto(texto, 180);
    const audios = [];
    for (const frag of fragmentos) {
      const url = `https://translate.google.com/translate_tts?ie=UTF-8&client=tw-ob&tl=es&q=${encodeURIComponent(frag)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5000);
      const res = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36' },
        signal: controller.signal
      });
      clearTimeout(timer);
      if (!res.ok) return { ok: false };
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 200) return { ok: false };
      audios.push(buf.toString('base64'));
    }
    return { ok: true, audios };
  } catch {
    return { ok: false };
  }
});

ipcMain.on('tts-local', (_ev, texto) => {
  execFile('spd-say', ['-C'], () => {
    execFile('spd-say', ['-l', 'es', '-r', '-10', String(texto || '')], () => {});
  });
});

ipcMain.on('tts-stop', () => {
  execFile('spd-say', ['-C'], () => {});
});

function crearVentana() {
  const win = new BrowserWindow({
    width: 1400,
    height: 850,
    backgroundColor: '#0b0f14',
    autoHideMenuBar: true,
    title: 'CEIBO SOC Lab',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile('index.html');
  win.maximize();
}

app.whenReady().then(crearVentana);
app.on('window-all-closed', () => {
  execFile('spd-say', ['-C'], () => {});
  app.quit();
});
