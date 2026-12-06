# Útvonal frissítése (Google térkép)

Ez a leírás arra szolgál, hogy a 2x50 térképén az útvonal az úthálózatot kövesse, ne egyenes vonalakat. Egy szakasz megváltozásakor vagy új megálló felvételekor kell csinálni.

## Mi hogyan működik

- **`src/data/utvonal.json`**: a megállók listája (sorszám, név, koordináta, állapot). Ezt szerkesztjük, ha megállót veszünk fel vagy módosítunk.
- **`scripts/keszit-utvonal.mjs`**: a Google Routes API-val végigmegy a megállókon, és az úthálózaton futó útvonalat menti el.
- **`src/data/route.json`**: a script eredménye. Ezt kell a GitHubra feltölteni.
- **A weboldal** ezt a fájlt olvassa, nem hívja a Google-t. Így a látogatók nem terhelik a kvótát.

A térképhez két külön kulcs van:

| Kulcs | Hol van | Mire való |
|---|---|---|
| Maps JavaScript kulcs | Cloudflare Pages (`PUBLIC_GOOGLE_MAPS_KEY`) | a térkép megjelenítése a weboldalon |
| Routes kulcs | csak a te gépeden (`ROUTES_API_KEY`) | az útvonal egyszeri lekérése |

A Routes kulcsot **soha** nem szabad a repóba vagy a Cloudflare-be tenni, és nem szabad csatolni semmilyen fájlhoz. Csak a futtatás idején állítod be a gépeden.

## 1. Routes kulcs létrehozása (egyszer kell)

1. Nyisd meg a Google Cloud konzolt a projekt Google-fiókjával (a jelenleg használt, a 2x50 levelezéséhez kötött fiókkal), válaszd a **2x50-web** projektet.
2. **APIs & Services → Library**: keresd meg a **Routes API**-t (nem a Maps JavaScript API-t), és engedélyezd (**Enable**).
3. **APIs & Services → Credentials → Create credentials → API key**.
4. A létrejött kulcson kattints az **Edit** gombra:
   - **Application restrictions:** válaszd az **IP addresses** lehetőséget, és add meg a saját géped nyilvános IP-címét. Ezt a böngészőben a „mi az IP-m” kifejezésre keresve látod. Ha az IP-címed változik (otthoni internet), ezt frissíteni kell.
   - **API restrictions:** **Restrict key**, és csak a **Routes API** legyen kiválasztva.
5. **Save**.

Fontos: a Maps JavaScript kulcsot ne használd ehhez. Az a weboldal kulcsa, és a böngészős korlátozás miatt a szerveroldali hívást a Google elutasítja.

## 2. Futtatás (Windows PowerShell)

Előfeltétel: Node.js telepítve (LTS verzió, `node -v` parancs kiírja a verziót). A projekt mappájában:

```powershell
cd C:\Users\admin\Documents\2x50
$env:ROUTES_API_KEY="IDE_JON_A_ROUTES_KULCS"
npm run utvonal
```

A script végigmegy a szakaszokon, és sorról sorra kiírja az eredményt:

```
0 → 1  Rajt – Budaörs (Budapest) → ...  ok (45 km)
1 → 2  ...  ok (120 km)
...
Kész: 21/22 szakasz sikeres, összesen 9 874 km.
Mentve: src/data/route.json
```

A futás néhány percig tarthat. Ha a kulcs nincs beállítva, a script ezt jelzi és nem fut el.

## 3. Ellenőrzés és feltöltés

1. Nézd meg a kimenetet. Ha van „HIBA” sor, az a szakasz a térképen egyenes vonal lesz. Ilyenkor általában a megálló koordinátája rossz (pl. sivatagban, út nélküli ponton). A `utvonal.json`-ban módosítsd a koordinátát, és futtasd újra.
2. Helyi előnézet: `npm run dev`, majd a http://localhost:4321/utvonal oldalon ellenőrizd a térképet. A helyi működéshez a `.env`-ben legyen beállítva a Maps JavaScript kulcs.
3. Ha minden jó, a `src/data/route.json` fájlt töltsd fel a GitHubra a szokásos módon (új ágon, pull requesttel, ahogy a többi változtatást).

## Szakasz teljesítése

Amikor egy szakaszt teljesítetek:

1. A szerkesztőben (`editor/editor.html`) rögzítsd a GPX-fájlt az adott szakaszhoz. Ez a valós bejárt út.
2. A megálló állapota `bejart` lesz. A térképen a szakasz folytonos türkiz vonalként jelenik meg, a GPX-ből számolt távval.

Az útvonal (`route.json`) nem kell újra lekérni, ha csak a bejárt állapot változik.

## Költség

A Routes API lekérésenként számláz. A script szakaszonként egy kérést küld, tehát egy teljes futás kb. 22 kérés. Az aktuális ingyenes keret és az árak a Google árlapján találhatók (Billing → Pricing), ezeket érdemes egyszer ellenőrizni. A költségriasztás a Billing-ben már be van állítva, ha követted az előző lépéseket.

## Hibaelhárítás

| Üzenet | Mit jelent | Mit csinálj |
|---|---|---|
| `Hiányzik a ROUTES_API_KEY` | a változó nincs beállítva | futtatás előtt add meg a `$env:ROUTES_API_KEY=...` sort |
| `API key not valid` vagy `REQUEST_DENIED` | a kulcs hibás, vagy a Routes API nincs engedélyezve | ellenőrizd a kulcsot és az API engedélyezését |
| `PERMISSION_DENIED` / IP-hiba | az IP-cím nem szerepel a korlátozásban | add hozzá az aktuális IP-címedet |
| `nincs útvonal ezen a szakaszon` | a két pont között nincs út | ellenőrizd a koordinátákat a Google Mapsben, és javítsd a `utvonal.json`-ban |
| `Cannot find module` | nincs telepítve a függőség | futtasd egyszer: `npm install` |
