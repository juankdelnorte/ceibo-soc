const g = id => document.getElementById(id);

const AYUDA = [
  { el: () => document.querySelector('header .cont'), titulo: 'Contadores de eventos',
    texto: 'Cuenta cuántos eventos llegaron por severidad: INFO es actividad normal, MEDIA es algo raro, ALTA es sospechoso y CRÍTICA es urgente. Un analista real mira esto primero para saber si el día viene tranquilo o complicado.' },
  { el: () => g('btnPausa'), titulo: 'Botón Pausar',
    texto: 'Frena la llegada de eventos para que puedas analizar uno con calma. En un SOC real los logs no se detienen, pero acá te sirve para practicar sin presión.' },
  { el: () => g('fFuente').parentElement, titulo: 'Filtros',
    texto: 'Filtran la tabla por fuente (de dónde viene el log: AUTH son logins, FIREWALL son conexiones de red, DNS son consultas de dominios, ENDPOINT son los equipos) y por severidad. Filtrar por ALTA o CRÍTICA es la forma rápida de buscar lo importante entre el ruido.' },
  { el: () => g('selEsc'), titulo: 'Escenarios',
    texto: 'Cada escenario simula un ataque real que va apareciendo entre los eventos normales. Elegís uno, apretás Iniciar y tu trabajo es detectarlo y decidir qué hacer.' },
  { el: () => g('kTotal').parentElement, titulo: 'Tarjeta Eventos',
    texto: 'Total de logs recibidos desde que arrancó la consola. Sirve para dimensionar el volumen: un SOC real procesa millones por día.' },
  { el: () => g('kAlertas').parentElement, titulo: 'Tarjeta Alertas',
    texto: 'Eventos de severidad MEDIA o más. No todas son ataques: muchas son falsos positivos. Distinguirlas es la parte central del trabajo de analista.' },
  { el: () => g('kTickets').parentElement, titulo: 'Tarjeta Tickets',
    texto: 'Cantidad de incidentes que abriste para investigar. Un ticket es el registro formal de que alguien está analizando un evento.' },
  { el: () => g('kPuntaje').parentElement, titulo: 'Tarjeta Puntaje',
    texto: 'Suma tus puntos según las decisiones que tomás en los escenarios: 100 por la decisión correcta y 40 por una parcial.' },
  { el: () => g('grafico').parentElement, titulo: 'Gráfico de actividad',
    texto: 'Muestra los eventos de los últimos 60 segundos. Las barras azules son todos los eventos y las naranjas son las alertas. Un pico repentino de naranja puede indicar un ataque en curso.' },
  { el: () => g('topIps').parentElement, titulo: 'Top IPs sospechosas',
    texto: 'Ranking de direcciones IP que más alertas generan. Si una IP aparece muchas veces, puede estar escaneando o atacando tu red. Es el primer dato que se usa para decidir un bloqueo.' },
  { el: () => g('topUsers').parentElement, titulo: 'Usuarios afectados',
    texto: 'Cuentas con más eventos sospechosos. Si un usuario aparece arriba, puede estar siendo atacado o tener la cuenta comprometida.' },
  { el: () => g('tabla'), titulo: 'Tabla de eventos',
    texto: 'Es el corazón de la consola: cada fila es un log. Mirá hora, fuente, severidad, usuario, IP y descripción. Hacé clic en una fila para ver su detalle.' },
  { el: () => g('panel'), titulo: 'Panel de detalle y tickets',
    texto: 'Al hacer clic en un evento ves todos sus datos. Con el botón Crear ticket abrís el caso, y recién ahí aparecen las decisiones: Falso positivo, Bloquear IP, Aislar equipo o Escalar a nivel 2. Al decidir recibís puntaje, la explicación y la técnica MITRE ATT&CK asociada.' }
];

document.head.insertAdjacentHTML('beforeend', `<style>
  #asis { position:fixed; right:16px; bottom:16px; width:340px; background:#0e151e; border:2px solid #38bdf8;
          border-radius:8px; padding:12px; z-index:999; box-shadow:0 4px 24px #000c; display:block; }
  #asis h4 { margin:0 0 6px; color:#7dd3fc; }
  #asis p { margin:0 0 10px; line-height:1.4; }
  #asis .fila { display:flex; gap:6px; flex-wrap:wrap; align-items:center; }
  #asisBtn { position:fixed; right:16px; bottom:16px; z-index:998; padding:10px 16px; border-radius:24px;
             font-size:14px; font-weight:bold; background:#0ea5e9; color:#0b0f14; border:2px solid #7dd3fc;
             box-shadow:0 4px 16px #0ea5e955; display:none; }
  #btnAsisTop { background:#0ea5e9; color:#0b0f14; border-color:#7dd3fc; font-weight:bold; margin-left:8px; }
  .resaltado { outline:2px solid #7dd3fc !important; outline-offset:2px; }
</style>`);

document.querySelector('header .cont').insertAdjacentHTML('beforeend', `<button id="btnAsisTop">? Asistente</button>`);

document.body.insertAdjacentHTML('beforeend', `
  <button id="asisBtn" title="Asistente">? Asistente</button>
  <div id="asis">
    <h4 id="asisTit">Asistente CEIBO</h4>
    <p id="asisTxt">Hola, soy tu asistente. Elegí cómo querés que te ayude.</p>
    <div class="fila" id="asisNav">
      <button id="aTour">Recorrido guiado</button>
      <button id="aExp">Modo explicar: NO</button>
    </div>
    <div class="fila" style="margin-top:8px">
      <label><input type="checkbox" id="aVoz" checked> Leer en voz alta</label>
      <button id="aRepetir">Repetir</button>
      <button id="aCerrar" style="margin-left:auto">Cerrar</button>
    </div>
  </div>`);

let paso = -1, modoExp = false, ultimo = null;
let hablaToken = 0, audioActual = null;

function callar() {
  hablaToken++;
  if (audioActual) { audioActual.pause(); audioActual = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (window.ceiboVoz) window.ceiboVoz.callarLocal();
}

async function hablar(t) {
  callar();
  if (!g('aVoz').checked || !t) return;
  const miToken = hablaToken;

  if (window.ceiboVoz) {
    try {
      const res = await window.ceiboVoz.obtenerAudio(t);
      if (miToken !== hablaToken) return;
      if (res && res.ok && res.audios.length) {
        for (const b64 of res.audios) {
          if (miToken !== hablaToken) return;
          await new Promise((resolve, reject) => {
            const a = new Audio('data:audio/mpeg;base64,' + b64);
            audioActual = a;
            a.onended = resolve;
            a.onerror = reject;
            a.play().catch(reject);
          });
        }
        return;
      }
    } catch {}
    if (miToken === hablaToken) window.ceiboVoz.hablarLocal(t);
    return;
  }

  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(t);
    u.lang = 'es-AR';
    speechSynthesis.speak(u);
  }
}

function mostrar(titulo, texto) {
  g('asisTit').textContent = titulo;
  g('asisTxt').textContent = texto;
  hablar(titulo + '. ' + texto);
}

function limpiar() { document.querySelectorAll('.resaltado').forEach(x => x.classList.remove('resaltado')); }

function irPaso(n) {
  limpiar();
  if (n < 0 || n >= AYUDA.length) { cerrarTour(); return; }
  paso = n;
  const a = AYUDA[n], el = a.el();
  if (el) { el.classList.add('resaltado'); el.scrollIntoView({ block: 'nearest' }); }
  mostrar(`Paso ${n + 1} de ${AYUDA.length}: ${a.titulo}`, a.texto);
  g('asisNav').innerHTML = `<button id="aAnt">Anterior</button><button id="aSig">${n === AYUDA.length - 1 ? 'Terminar' : 'Siguiente'}</button>`;
  g('aAnt').onclick = () => irPaso(paso - 1);
  g('aSig').onclick = () => irPaso(paso + 1);
}

function cerrarTour() {
  limpiar(); paso = -1; callar();
  mostrar('Asistente CEIBO', 'Listo. Podés repetir el recorrido o activar el modo explicar.');
  g('asisNav').innerHTML = `<button id="aTour">Recorrido guiado</button><button id="aExp">Modo explicar: ${modoExp ? 'SÍ' : 'NO'}</button>`;
  enlazarBotones();
}

function enlazarBotones() {
  g('aTour').onclick = () => irPaso(0);
  g('aExp').onclick = () => {
    modoExp = !modoExp;
    g('aExp').textContent = 'Modo explicar: ' + (modoExp ? 'SÍ' : 'NO');
    mostrar('Modo explicar', modoExp ? 'Pasá el mouse por cualquier parte de la pantalla y te explico qué es.' : 'Modo explicar desactivado.');
    if (!modoExp) limpiar();
  };
}

document.addEventListener('mouseover', ev => {
  if (!modoExp || paso !== -1 || ev.target.closest('#asis') || ev.target.id === 'asisBtn') return;
  const a = AYUDA.find(x => { const el = x.el(); return el && el.contains(ev.target); });
  if (a && a !== ultimo) {
    ultimo = a; limpiar();
    a.el().classList.add('resaltado');
    mostrar(a.titulo, a.texto);
  }
});

function abrirAsis() { g('asis').style.display = 'block'; g('asisBtn').style.display = 'none'; }
function cerrarAsis() { limpiar(); modoExp = false; callar(); g('asis').style.display = 'none'; g('asisBtn').style.display = 'block'; }

g('asisBtn').onclick = abrirAsis;
g('btnAsisTop').onclick = () => g('asis').style.display === 'none' ? abrirAsis() : cerrarAsis();
g('aCerrar').onclick = cerrarAsis;
g('aRepetir').onclick = () => hablar(g('asisTit').textContent + '. ' + g('asisTxt').textContent);
g('aVoz').onchange = () => {
  if (g('aVoz').checked) hablar(g('asisTit').textContent + '. ' + g('asisTxt').textContent);
  else callar();
};
enlazarBotones();
setTimeout(() => hablar('Hola, soy el asistente de CEIBO. Hacé clic en Recorrido guiado o activá el modo explicar.'), 700);
