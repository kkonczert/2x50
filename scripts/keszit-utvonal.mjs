// Egyszeri útvonal-lekérés a Google Routes API-val.
// A src/data/utvonal.json megállóira szakaszonként kéri le az utat, és
// src/data/route.json fájlba menti. A weboldal ezt a fájlt olvassa, nem hívja a Google-t.
//
// Futtatás a projekt mappájából (Windows PowerShell):
//   $env:ROUTES_API_KEY="IDE_JON_A_ROUTES_KULCS"
//   npm run utvonal
//
// Csak akkor futtasd újra, ha megállót vagy sorrendet módosítottál.

import { readFile, writeFile } from 'node:fs/promises';

const KULCS = process.env.ROUTES_API_KEY;
if (!KULCS) {
  console.error('Hiányzik a ROUTES_API_KEY. Állítsd be a futtatás előtt (lásd docs/utvonal-frissitese.md).');
  process.exit(1);
}

const utvonal = JSON.parse(await readFile('src/data/utvonal.json', 'utf8'));
const megallok = utvonal.megallok ?? [];

if (megallok.length < 2) {
  console.error('Legalább két megálló kell az utvonal.json-ban.');
  process.exit(1);
}
if (!megallok.every((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng))) {
  console.error('Minden megállónak legyen lat és lng értéke az utvonal.json-ban.');
  process.exit(1);
}

const URL = 'https://routes.googleapis.com/directions/v2:computeRoutes';
// Csak azt kérjük le, amit használunk: a vonalat, a távot és az időt.
const MEZOK = 'routes.polyline.encodedPolyline,routes.distanceMeters,routes.duration';

const pont = (m) => ({ location: { latLng: { latitude: m.lat, longitude: m.lng } } });

async function szakasz(a, b) {
  const valasz = await fetch(URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': KULCS,
      'X-Goog-FieldMask': MEZOK,
    },
    body: JSON.stringify({
      origin: pont(a),
      destination: pont(b),
      travelMode: 'DRIVE',
      routingPreference: 'TRAFFIC_UNAWARE', // forgalom nélkül: olcsóbb, és az út nem változik
      polylineQuality: 'OVERVIEW',
      computeAlternativeRoutes: false,
    }),
  });

  const adat = await valasz.json();
  if (!valasz.ok) {
    throw new Error(adat.error?.message ?? `HTTP ${valasz.status}`);
  }
  const r = adat.routes?.[0];
  if (!r?.polyline?.encodedPolyline) {
    throw new Error('nincs útvonal ezen a szakaszon');
  }
  return {
    encodedPolyline: r.polyline.encodedPolyline,
    distanceMeters: r.distanceMeters,
    durationSeconds: parseInt(String(r.duration ?? '0').replace('s', ''), 10),
  };
}

const legs = [];
for (let i = 0; i < megallok.length - 1; i++) {
  const a = megallok[i];
  const b = megallok[i + 1];
  const cimke = `${a.sorszam} → ${b.sorszam}  ${a.nev} → ${b.nev}`;
  process.stdout.write(`${cimke} ... `);

  try {
    const r = await szakasz(a, b);
    legs.push({ from: a.sorszam, to: b.sorszam, ...r, status: 'ok' });
    console.log(`ok (${(r.distanceMeters / 1000).toFixed(0)} km)`);
  } catch (hiba) {
    // Hiba esetén a térkép az egyenes vonalat rajzolja ki erre a szakaszra.
    legs.push({ from: a.sorszam, to: b.sorszam, encodedPolyline: null, status: 'hiba', hiba: hiba.message });
    console.log(`HIBA: ${hiba.message}`);
  }
  // Rövid szünet, hogy ne terheljük feleslegesen a szolgáltatást.
  await new Promise((r) => setTimeout(r, 200));
}

const kesz = { generatedAt: new Date().toISOString(), legs };
await writeFile('src/data/route.json', JSON.stringify(kesz, null, 1), 'utf8');

const sikeres = legs.filter((l) => l.status === 'ok');
const hibasak = legs.filter((l) => l.status !== 'ok');
const ossz = sikeres.reduce((s, l) => s + l.distanceMeters, 0) / 1000;

console.log('');
console.log(`Kész: ${sikeres.length}/${legs.length} szakasz sikeres, összesen ${ossz.toFixed(0)} km.`);
console.log('Mentve: src/data/route.json');
if (hibasak.length) {
  console.log('');
  console.log('Hibás szakaszok (a térképen egyenes vonal lesz rajtuk):');
  hibasak.forEach((l) => console.log(`  ${l.from} → ${l.to}: ${l.hiba}`));
}
