import http from 'node:http';
import { pathToFileURL } from 'node:url';

export function creerServeur() {
  let liste = [
    { id: 'e1', titre: 'Atelier React', places: 0 },
    { id: 'e2', titre: 'Design UI', places: 9 },
    { id: 'e3', titre: 'Sécurité mobile', places: 5 },
  ];
  let prochain = 4;
  const placesOk = p => Number.isInteger(p) && p >= 0 && p <= 1000;
  const titreOk = t => typeof t === 'string' && t.trim() !== '' && t.trim().length <= 80;

  return http.createServer(async (req, res) => {
    const envoyer = (code, data) => {
      res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(data === undefined ? '' : JSON.stringify(data));
    };
    const url = new URL(req.url, 'http://localhost');
    const m = url.pathname.match(/^\/evenements(?:\/([^/]+))?$/);
    if (!m) return envoyer(404, { erreur: 'Route introuvable' });
    const id = m[1];
    const permis = id ? ['GET', 'PATCH', 'DELETE'] : ['GET', 'POST'];
    if (!permis.includes(req.method)) return envoyer(405, { erreur: 'Méthode non autorisée' });
    const e = liste.find(x => x.id === id);
    if (id && !e) return envoyer(404, { erreur: 'Événement introuvable' });

    if (req.method === 'GET') {
      if (id) return envoyer(200, e);
      const dispo = url.searchParams.get('disponible') === 'true';
      return envoyer(200, dispo ? liste.filter(x => x.places > 0) : liste);
    }
    if (req.method === 'DELETE') {
      liste = liste.filter(x => x.id !== id);
      return envoyer(204);
    }
    let corps;
    try {
      let texte = '';
      req.setEncoding('utf8');
      for await (const bout of req) {
        texte += bout;
        if (texte.length > 10000) return envoyer(400, { erreur: 'Corps trop grand' });
      }
      corps = JSON.parse(texte);
    } catch {
      return envoyer(400, { erreur: 'JSON invalide' });
    }
    if (req.method === 'POST') {
      if (!titreOk(corps?.titre) || !placesOk(corps?.places))
        return envoyer(400, { erreur: 'Données invalides' });
      const nouveau = { id: `e${prochain++}`, titre: corps.titre.trim(), places: corps.places };
      liste = [...liste, nouveau];
      return envoyer(201, nouveau);
    }
    if (!placesOk(corps?.places)) return envoyer(400, { erreur: 'Données invalides' });
    const maj = { ...e, places: corps.places };
    liste = liste.map(x => (x.id === id ? maj : x));
    return envoyer(200, maj);
  });
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  creerServeur().listen(3000, '0.0.0.0', () => console.log('CampusAPI : port 3000'));
}
