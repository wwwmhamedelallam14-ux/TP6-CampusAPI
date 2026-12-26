import assert from 'node:assert/strict';
import { creerServeur } from './serveur.mjs';

const serveur = creerServeur();
await new Promise(r => serveur.listen(3109, r));
const appel = async (chemin, method = 'GET', corps) => {
  const r = await fetch(`http://localhost:3109${chemin}`, {
    method, body: corps && JSON.stringify(corps),
    headers: { 'Content-Type': 'application/json' },
  });
  return { statut: r.status, data: r.status === 204 ? null : await r.json() };
};
const total = async attendu => {
  const { data } = await appel('/evenements');
  const t = data.reduce((s, e) => s + e.places, 0);
  assert.equal(t, attendu);
  console.log(`OK : ${data.length} événements, ${t} places`);
};
try {
  await total(14);
  assert.equal((await appel('/evenements/e2')).data.places, 9);
  assert.equal((await appel('/evenements?disponible=true')).data.length, 2);
  assert.equal((await appel('/evenements', 'POST', { titre: 'Atelier API', places: 6 })).statut, 201);
  await total(20);
  assert.equal((await appel('/evenements/e2', 'PATCH', { places: 8 })).statut, 200);
  await total(19);
  assert.equal((await appel('/evenements/e4', 'DELETE')).statut, 204);
  await total(13);
  assert.equal((await appel('/evenements/e99')).statut, 404);
  assert.equal((await appel('/evenements', 'POST', { titre: '', places: 2 })).statut, 400);
  assert.equal((await appel('/evenements', 'PUT')).statut, 405);
  for (const id of ['e1', 'e2', 'e3']) await appel(`/evenements/${id}`, 'DELETE');
  await total(0);
  console.log('OK : tous les tests passent');
} finally {
  serveur.close();
}
