document.head.insertAdjacentHTML('beforeend', `<style>
  #dash { display:flex; gap:10px; padding:10px 16px; background:#0b0f14; height:130px; box-sizing:border-box; }
  #dash .kpi, #dash .card { background:#111923; border:1px solid #1f2d3d; border-radius:6px; padding:8px 12px; box-sizing:border-box; }
  #dash .kpi { width:130px; display:flex; flex-direction:column; justify-content:space-between; }
  #dash .kpi b { font-size:30px; }
  #dash small { color:#7d93a8; font-size:11px; letter-spacing:1px; }
  #dash .grande { flex:1; min-width:260px; }
  #dash .lista { width:210px; overflow:hidden; }
  #dash .fila { display:flex; justify-content:space-between; margin-top:4px; }
  #dash canvas { width:100%; height:85px; display:block; margin-top:4px; }
  #main { height:calc(100vh - 100px - 130px) !important; }
</style>`);

document.getElementById('barra').insertAdjacentHTML('afterend', `
<div id="dash">
  <div class="kpi"><small>EVENTOS</small><b id="kTotal">0</b></div>
  <div class="kpi"><small>ALERTAS</small><b id="kAlertas" style="color:#fb923c">0</b></div>
  <div class="kpi"><small>TICKETS</small><b id="kTickets" style="color:#7dd3fc">0</b></div>
  <div class="kpi"><small>PUNTAJE</small><b id="kPuntaje" style="color:#4ade80">0</b></div>
  <div class="card grande"><small>ACTIVIDAD (ÚLTIMOS 60 s)</small><canvas id="grafico" width="600" height="85"></canvas></div>
  <div class="card lista"><small>TOP IPs SOSPECHOSAS</small><div id="topIps"></div></div>
  <div class="card lista"><small>USUARIOS AFECTADOS</small><div id="topUsers"></div></div>
</div>`);

function top5(campo) {
  const m = {};
  eventos.filter(e => e.sev !== 'INFO' && e[campo] && e[campo] !== '-')
         .forEach(e => m[e[campo]] = (m[e[campo]] || 0) + 1);
  return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 4);
}

function listaHTML(arr) {
  return arr.length
    ? arr.map(([k, v]) => `<div class="fila"><span>${k}</span><b style="color:#fb923c">${v}</b></div>`).join('')
    : '<div style="color:#7d93a8;margin-top:6px">Sin datos</div>';
}

function dibujarGrafico() {
  const cv = document.getElementById('grafico');
  const ctx = cv.getContext('2d');
  const N = 30, ancho = cv.width / N, ahora = Date.now();
  const total = Array(N).fill(0), alertas = Array(N).fill(0);
  eventos.forEach(e => {
    const i = N - 1 - Math.floor((ahora - e.ts.getTime()) / 2000);
    if (i >= 0 && i < N) { total[i]++; if (e.sev !== 'INFO') alertas[i]++; }
  });
  const max = Math.max(3, ...total);
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < N; i++) {
    const h = (total[i] / max) * (cv.height - 4);
    const ha = (alertas[i] / max) * (cv.height - 4);
    ctx.fillStyle = '#2c4a6b';
    ctx.fillRect(i * ancho + 2, cv.height - h, ancho - 4, h);
    ctx.fillStyle = '#fb923c';
    ctx.fillRect(i * ancho + 2, cv.height - ha, ancho - 4, ha);
  }
}

function actualizarDash() {
  document.getElementById('kTotal').textContent = cont.INFO + cont.MEDIA + cont.ALTA + cont.CRITICA;
  document.getElementById('kAlertas').textContent = cont.MEDIA + cont.ALTA + cont.CRITICA;
  document.getElementById('kTickets').textContent = tickets.length;
  document.getElementById('kPuntaje').textContent = puntaje;
  document.getElementById('topIps').innerHTML = listaHTML(top5('ip'));
  document.getElementById('topUsers').innerHTML = listaHTML(top5('usuario'));
  dibujarGrafico();
}
setInterval(actualizarDash, 1000);
