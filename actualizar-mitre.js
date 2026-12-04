const fs = require('fs');

const URL = 'https://raw.githubusercontent.com/mitre-attack/attack-stix-data/master/enterprise-attack/enterprise-attack.json';

(async () => {
  console.log('Descargando MITRE ATT&CK...');
  const res = await fetch(URL);
  const data = await res.json();

  const tecnicas = data.objects
    .filter(o => o.type === 'attack-pattern' && !o.revoked && !o.x_mitre_deprecated)
    .map(o => ({
      id: o.external_references.find(r => r.source_name === 'mitre-attack')?.external_id,
      nombre: o.name,
      tacticas: (o.kill_chain_phases || []).map(k => k.phase_name),
      descripcion: (o.description || '').split('\n')[0]
    }))
    .filter(t => t.id);

  fs.writeFileSync('mitre-tecnicas.json', JSON.stringify(tecnicas, null, 2));
  fs.writeFileSync('mitre-tecnicas.js', 'const MITRE = ' + JSON.stringify(tecnicas) + ';');
  console.log('Listo: ' + tecnicas.length + ' técnicas guardadas en mitre-tecnicas.json y mitre-tecnicas.js');
})();
