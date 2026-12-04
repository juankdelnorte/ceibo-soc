const ESCENARIOS = {
  fuerza_bruta: {
    nombre: 'Fuerza bruta sobre cuenta admin',
    mitre: ['T1110'],
    correcta: 'escalar', parcial: 'bloquear',
    pasos: [
      ...Array(6).fill({ fuente:'AUTH', sev:'MEDIA', usuario:'admin', ip:'185.220.101.4', msg:'Inicio de sesión fallido' }),
      { fuente:'AUTH', sev:'CRITICA', usuario:'admin', ip:'185.220.101.4', msg:'Inicio de sesión exitoso tras 6 intentos fallidos desde IP externa' }
    ],
    feedback: {
      escalar: 'Correcto. Hubo login exitoso desde una IP externa tras fuerza bruta: la cuenta admin está comprometida y hay que escalar a nivel 2.',
      bloquear: 'Parcial. Bloquear la IP corta el acceso, pero la cuenta ya fue comprometida y necesita investigación y escalado.',
      falso: 'Incorrecto. Seis fallos seguidos desde una IP externa y luego un acierto no es un falso positivo.',
      aislar: 'Incorrecto. No hay evidencia de un equipo infectado, el problema es una credencial comprometida.'
    }
  },
  falso_positivo: {
    nombre: 'Alerta sospechosa de login',
    mitre: [],
    correcta: 'falso', parcial: null,
    pasos: [
      { fuente:'AUTH', sev:'MEDIA', usuario:'lperez', ip:'10.0.2.22', msg:'Inicio de sesión fallido' },
      { fuente:'ENDPOINT', sev:'INFO', usuario:'lperez', ip:'10.0.2.22', msg:'Cambio de contraseña solicitado por mesa de ayuda (ticket #4471)' },
      { fuente:'AUTH', sev:'ALTA', usuario:'lperez', ip:'10.0.2.22', msg:'Inicio de sesión exitoso tras 1 intento fallido (regla de alerta activada)' }
    ],
    feedback: {
      falso: 'Correcto. IP interna habitual, un solo fallo y un cambio de contraseña pedido a mesa de ayuda: es un falso positivo.',
      escalar: 'Incorrecto. Escalar todo genera fatiga de alertas. Faltaba revisar el contexto (cambio de contraseña legítimo).',
      bloquear: 'Incorrecto. La IP es interna y legítima, bloquearla afectaría a un usuario real.',
      aislar: 'Incorrecto. No hay indicios de compromiso del equipo.'
    }
  },
  malware: {
    nombre: 'Posible malware en endpoint',
    mitre: ['T1059.001', 'T1071'],
    correcta: 'aislar', parcial: 'escalar',
    pasos: [
      { fuente:'DNS', sev:'ALTA', usuario:'-', ip:'10.0.4.51', msg:'Consulta a dominio sospechoso: xj3k9-cdn.ru' },
      { fuente:'FIREWALL', sev:'MEDIA', usuario:'-', ip:'10.0.4.51', msg:'Conexión saliente inusual hacia IP externa puerto 4444' },
      { fuente:'ENDPOINT', sev:'CRITICA', usuario:'svc_backup', ip:'10.0.4.51', msg:'Ejecución de PowerShell con comando codificado' }
    ],
    feedback: {
      aislar: 'Correcto. Dominio malicioso, conexión rara y PowerShell codificado en el mismo equipo: hay que aislarlo de la red para contener.',
      escalar: 'Parcial. Escalar está bien, pero primero hay que contener: el equipo sigue conectado y puede propagar el ataque.',
      bloquear: 'Parcial/insuficiente. Bloquear una IP no resuelve un equipo ya infectado.',
      falso: 'Incorrecto. Tres señales encadenadas en el mismo host no son casualidad.'
    }
  }
};

let puntaje = 0;
const resueltos = {};

function inyectar(ev, escId) {
  const e = { ...ev, id: ++contador, ts: new Date(), escId };
  cont[e.sev]++;
  eventos.unshift(e);
  actualizarContadores();
  dibujarTabla();
}

function iniciarEscenario(clave) {
  const esc = ESCENARIOS[clave];
  const escId = clave + '-' + Date.now();
  esc.pasos.forEach((p, i) => setTimeout(() => inyectar(p, escId), i * 1500));
  window.escActual = { escId, clave };
  document.getElementById('estadoEsc').textContent =
    'Escenario en curso: revisá los eventos, abrí un ticket y decidí.';
}

// UI en la barra de filtros
const barra = document.getElementById('barra');
barra.insertAdjacentHTML('beforeend', `
  <span style="margin-left:24px">Escenario:</span>
  <select id="selEsc">${Object.entries(ESCENARIOS).map(([k, v]) => `<option value="${k}">${v.nombre}</option>`).join('')}</select>
  <button id="btnEsc">Iniciar</button>
  <span id="estadoEsc" style="color:#7dd3fc"></span>
  <span style="margin-left:auto">Puntaje: <b id="puntaje">0</b></span>`);
document.getElementById('btnEsc').onclick = () => iniciarEscenario(document.getElementById('selEsc').value);

// Extiendo el panel de detalle con las decisiones
const detalleOriginal = mostrarDetalle;
mostrarDetalle = function (e) {
  detalleOriginal(e);
  if (!e.escId) return;
  const hayTicket = tickets.some(t => t.evento.id === e.id);
  if (!hayTicket) return;
  const clave = e.escId.split('-')[0];
  const cajaDetalle = document.getElementById('detalle');
  if (resueltos[e.escId]) {
    cajaDetalle.insertAdjacentHTML('beforeend', `<div class="campo" style="margin-top:12px">${resueltos[e.escId]}</div>`);
    return;
  }
  cajaDetalle.insertAdjacentHTML('beforeend', `
    <div style="margin-top:14px"><b>¿Qué decisión tomás?</b></div>
    <div style="display:flex;flex-direction:column;gap:6px;margin-top:6px">
      <button data-d="falso">Falso positivo (cerrar)</button>
      <button data-d="bloquear">Bloquear IP</button>
      <button data-d="aislar">Aislar equipo</button>
      <button data-d="escalar">Escalar a nivel 2</button>
    </div>`);
  cajaDetalle.querySelectorAll('button[data-d]').forEach(b => {
    b.onclick = () => decidir(e, clave, b.dataset.d);
  });
};

function decidir(e, clave, decision) {
  const esc = ESCENARIOS[clave];
  let pts = 0;
  if (decision === esc.correcta) pts = 100;
  else if (decision === esc.parcial) pts = 40;
  puntaje += pts;
  document.getElementById('puntaje').textContent = puntaje;

  const tec = (esc.mitre || []).map(id => {
    const t = MITRE.find(x => x.id === id);
    return t ? `${t.id} · ${t.nombre} (${t.tacticas.join(', ')})` : id;
  }).join('<br>');

  resueltos[e.escId] = `<b>${pts} pts</b><br>${esc.feedback[decision]}` +
    (tec ? `<br><br><b>MITRE ATT&CK:</b><br>${tec}` : '');
  mostrarDetalle(e);
}
