const USUARIOS = ['mgomez', 'lperez', 'admin', 'jdiaz', 'svc_backup', 'rsosa'];
const IPS_INTERNAS = ['10.0.2.15', '10.0.2.22', '10.0.3.8', '10.0.4.51'];
const IPS_EXTERNAS = ['185.220.101.4', '45.155.205.233', '91.240.118.172', '203.0.113.77'];
const DOMINIOS = ['intranet.empresa.local', 'google.com', 'office365.com', 'update.microsoft.com', 'xj3k9-cdn.ru'];

const azar = arr => arr[Math.floor(Math.random() * arr.length)];
let contador = 1000;

const plantillas = [
  () => ({ fuente: 'AUTH', sev: 'INFO', usuario: azar(USUARIOS), ip: azar(IPS_INTERNAS), msg: 'Inicio de sesión exitoso' }),
  () => ({ fuente: 'AUTH', sev: 'MEDIA', usuario: azar(USUARIOS), ip: azar(IPS_EXTERNAS), msg: 'Inicio de sesión fallido' }),
  () => ({ fuente: 'AUTH', sev: 'ALTA', usuario: 'admin', ip: azar(IPS_EXTERNAS), msg: 'Múltiples intentos fallidos consecutivos (posible fuerza bruta)' }),
  () => ({ fuente: 'FIREWALL', sev: 'INFO', usuario: '-', ip: azar(IPS_INTERNAS), msg: 'Conexión permitida puerto 443' }),
  () => ({ fuente: 'FIREWALL', sev: 'MEDIA', usuario: '-', ip: azar(IPS_EXTERNAS), msg: 'Conexión bloqueada puerto 3389 (RDP)' }),
  () => ({ fuente: 'DNS', sev: 'INFO', usuario: '-', ip: azar(IPS_INTERNAS), msg: 'Consulta DNS: ' + azar(DOMINIOS.slice(0, 4)) }),
  () => ({ fuente: 'DNS', sev: 'ALTA', usuario: '-', ip: azar(IPS_INTERNAS), msg: 'Consulta a dominio sospechoso: xj3k9-cdn.ru' }),
  () => ({ fuente: 'ENDPOINT', sev: 'INFO', usuario: azar(USUARIOS), ip: azar(IPS_INTERNAS), msg: 'Proceso iniciado: chrome.exe' }),
  () => ({ fuente: 'ENDPOINT', sev: 'CRITICA', usuario: azar(USUARIOS), ip: azar(IPS_INTERNAS), msg: 'Ejecución de PowerShell con comando codificado' })
];

// Más peso a eventos normales: los críticos son raros, como en la vida real
const pesos = [18, 6, 1, 18, 5, 18, 1, 14, 1];
const bolsa = plantillas.flatMap((p, i) => Array(pesos[i]).fill(p));

function generarEvento() {
  const e = azar(bolsa)();
  e.id = ++contador;
  e.ts = new Date();
  return e;
}
