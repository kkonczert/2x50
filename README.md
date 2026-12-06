# 2x50 – Team site

Astro-alapú honlap a Budapest → Salalah 2027 úthoz.

## Beállítás

1. `npm install`
2. Másold a `.env.example` fájlt `.env` néven, és írd be a Google Maps API-kulcsot:
   `PUBLIC_GOOGLE_MAPS_KEY=...`
   A kulcsot a Google Cloud konzolban a Maps JavaScript API-ra kell engedélyezni, és a domainre (2x50.hu, localhost) korlátozni.
3. `npm run dev` – helyi előnézet a http://localhost:4321 címen.
4. `npm run build` – éles build a `dist/` mappába.

## Napló és útvonal szerkesztése

A szerkesztő az `editor/editor.html` fájl. Dupla kattintással megnyitható a böngészőben, nem kell hozzá szerver, és nincs publikus felülete.

1. Töltsd be a `src/data/naplo.json` és `src/data/utvonal.json` fájlokat.
2. Írd meg a bejegyzést, tölts fel fotókat, vagy rögzíts GPX-szakaszt.
3. Exportáld: a `naplo.json` és `utvonal.json` fájlokat a `src/data/` mappába, a fotókat a `public/naplo/` mappába másold.
4. Commit és push: a Cloudflare Pages automatikusan publikál.

## Színek

A színek a `src/layouts/Base.astro` fájl `:root` részében vannak, egy helyen módosíthatók.
