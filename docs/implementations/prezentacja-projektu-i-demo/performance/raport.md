# Ładowanie Task Manager — pomiar przed i po

Data: 25 listopada 2026. T11 i T12 zakończone lokalnie.

## Warunki i odtwarzanie

Produkcja Angulara serwowana przez lokalny statyczny HTTP. Bez API i MongoDB.
Node 22.13.1, agent-browser 0.43.0; dokładny user-agent i wersja źródeł zapisane
w [before.json](before.json). Wersja bazowa Git obejmuje niezatwierdzone zmiany;
SHA-256 katalogu `src` rozróżnia badane wersje.

Dla `/auth/login` i `/demo`: trzy nowe sesje przeglądarki na każdą parę adres/profil,
HTTP `Cache-Control: no-store`. Desktop 1280×900 i viewport mobilny 390×844.
Brak throttlingu CPU/sieci; profil mobilny nie symuluje mocy telefonu ani LTE.
To pomiar lokalny, bez latencji produkcyjnego hostingu i API. Przeglądarka nadal
może pobierać publiczne fonty; lista i czasy zasobów pozostają w surowym raporcie.

```sh
npm run build
node testing/measure-loading.mjs before
# po zmianie, ponownym buildzie i zamknięciu procesów testowych:
node testing/measure-loading.mjs after
```

FCP/LCP/CLS/TTFB pochodzą z `agent-browser vitals`. „DOM gotowy” jest własnym
znacznikiem `MutationObserver`: pojawienie się CTA albo kart tablicy. Nie jest to
field TTI ani INP. Bez wykonanej interakcji INP pozostaje `null`, nie zero.
Podajemy mediany trzech prób; wszystkie próbki są zachowane.

## Punkt odniesienia po ukończeniu demo i materiałów

Build: initial **1,61 MB**, estimated transfer **381,42 kB**. Niezależnie policzona
statyczna zależność entrypointów: **1 607 077 B**, suma gzip osobnych plików
**441 155 B**. Serwer pomiarowy nie kompresuje HTTP; gzip jest porównaniem
artefaktów, nie deklaracją zmierzonego transferu po sieci.

| Profil / wejście | DOM gotowy | FCP | LCP | CLS | TTFB |
| --- | ---: | ---: | ---: | ---: | ---: |
| Desktop / logowanie | 46,9 ms | 60 ms | 60 ms | 0 | 1,0 ms |
| Desktop / demo | 58,7 ms | 68 ms | 68 ms | 0 | 0,8 ms |
| Mobile / logowanie | 46,4 ms | 60 ms | 100 ms | 0 | 0,9 ms |
| Mobile / demo | 57,2 ms | 68 ms | 68 ms | 0 | 0,8 ms |

Ostrzeżenia: dashboard **5,30 kB**, statistics **4,02 kB**; limit ostrzeżenia
4 kB, bez zmian. Historyczne 1,60 MB z audytu sprzed demo nie jest bazą porównania.

## Wybór ograniczonych zmian T12

- Globalna rejestracja `provideCharts(withDefaultRegisterables())` jest jedynym
  odwołaniem aplikacji do ng2-charts/Chart.js. Widoki korzystają z ng-apexcharts.
  Usunąć nieużywaną rejestrację, bez aktualizacji zależności.
- Pulpit, Habitica, statystyki i ustawienia są importowane bezpośrednio przez routing.
  Przenieść cięższe ekrany oraz główny layout na `loadComponent`, zachowując guardy,
  flagi modułów, domyślną tablicę i przekierowania. Tablica była już lazy wcześniej.
- Core ApexCharts (~578 kB) oraz Editor.js są już lazy. Nie zaliczać istniejącego
  podziału tych bibliotek jako nowej optymalizacji.
- Dashboard łączy kilka samodzielnych obszarów. Wydzielić niewielki, spójny komponent
  prezentacyjny z rzeczywistym API danych i zachowaniem; w razie potrzeby drugi.
  Nie przenosić samego CSS do globala ani nie usuwać obsługi wyłączonego Notion.
- W statystykach lokalne `a { color: var(--color-primary) }` powtarza globalną regułę
  `:where(a)`. Usunąć duplikat i sprawdzić wygląd.

Oczekiwany dowód: mniejszy graf initial i mniej JS przy logowaniu/demo; poprawne
bezpośrednie wejścia i powrót między ekranami; brak obu ostrzeżeń przy niezmienionych
budżetach. Porównanie kadrów dotyczy fragmentów widoku w przewijanym kontenerze,
nie niepoprawnego łączenia pełnych screenshotów narzędzia.

## Wynik po optymalizacji

Build: **619,30 kB initial / 153,41 kB estimated transfer**, bez ostrzeżeń stylów.
Budżety 2/3 MB initial oraz 4/8 kB komponentu pozostały bez zmian. Usunięto
rejestrację Chart.js, odroczono ekrany/layouty i wydzielono dwa komponenty
prezentacyjne pulpitu: cele oraz historię. Podsumowanie skupienia pozostało
w istniejącej stronie. Style mają właścicieli odpowiadających komponentom;
nie przeniesiono ich do globala w celu ukrycia ostrzeżenia.

| Miara | Przed | Po | Zmiana |
| --- | ---: | ---: | ---: |
| Initial  surowe B | 1 607 077 | 619 300 | −61.5% |
| Initial  suma gzip B | 441 155 | 174 670 | −60.4% |
| JS rzeczywiście pobrany przy `/auth/login`  B | 1 601 437 | 757 199 | −52.7% |
| JS rzeczywiście pobrany przy `/demo`  B | 1 728 052 | 995 696 | −42.4% |

Rzeczywiście pobrany JS obejmuje unikalne lokalne pliki `.js` z rejestru zasobów,
łącznie z modułami doładowanymi przez router. Wynik dotyczy wejścia do gotowego
widoku, a nie wyłącznie pustej powłoki aplikacji. Źródła: [after.json](after.json)
i [wyliczenie porównania](porownanie.json).

| Profil / wejście | DOM gotowy przed → po | FCP przed → po | LCP przed → po | CLS przed → po |
| --- | ---: | ---: | ---: | ---: |
| desktop / `/auth/login` | 46.9 → 46.3 ms | 60 → 64 ms | 60 → 64 ms | 0 → 0 |
| desktop / `/demo` | 58.7 → 56.1 ms | 68 → 68 ms | 68 → 68 ms | 0 → 0 |
| mobile / `/auth/login` | 46.4 → 43.2 ms | 60 → 60 ms | 100 → 96 ms | 0 → 0 |
| mobile / `/demo` | 57.2 → 56.3 ms | 68 → 68 ms | 68 → 68 ms | 0 → 0 |

Lokalne czasy renderowania są podobne: desktop logowania ma FCP/LCP wyższe
o 4 ms, mobile logowania ma LCP niższe o 4 ms, demo ma takie same mediany
FCP/LCP. TTFB pozostaje 0,8–1,0 ms; INP jest `null`. To krótkie próby na szybkim
localhost; potwierdzonym efektem jest redukcja zasobów. Wynik nie określa czasu
wejścia na rzeczywistym telefonie i sieci mobilnej. Dodatkowe granice lazy
loading mogą wprowadzać kolejne żądania zależne od opóźnienia sieci.

## Odbiór wyglądu i działania

- Kadr pulpitu desktop przed/po jest **identyczny bajtowo**; obejmuje karty celów,
  ich układ, postęp Daily i nagłówek historii. Kadry mobilne zachowują geometrię,
  typografię, przyciski i tła; zmienia się czas wygenerowanej sesji testowej.
- [Desktop przed](before-dashboard-desktop.png) / [po](after-dashboard-desktop.png),
  [mobile przed](before-dashboard-mobile-goals.png) / [po](after-dashboard-mobile-goals.png),
  [statystyki przed](before-statistics.png) / [po](after-statistics.png).
- Cztery kontrole PASS: `check`, `lint`, `test:coverage`, `build` z postbuild.
  **346 testów przeglądarkowych +2 Node, 100% linii/instrukcji/funkcji/gałęzi**,
  bez wyłączeń i obniżania progów.
- `npm run test:demo` PASS bez API/MongoDB; pełne `test:e2e -- --memory` PASS
  na izolowanym API i replica set, w tym bezpośrednie otwarcie pulpitu, statystyk,
  ustawień i Habitiki oraz powrót na tablicę. `test:infra`: 15/15 PASS.

Pomiar oraz E2E korzystają z lokalnych drzew roboczych, nie stanowią wyniku
jobów GitHub ani wdrożenia produkcyjnego. Backend nie wymaga zmiany logiki API.
Przy dostarczaniu zsynchronizowanego harnessu w backendzie jego
`.github/e2e-companion.json` musi wskazać commit frontendu z nowym demo i startem
na tablicy; SHA będzie dostępne po przygotowaniu commitu wydania. Nie zmieniono
pinów na nieistniejącą lub pływającą rewizję. Publikacja oraz podgląd publicznego
linku pozostają odbiorem D1 poza tym planem.
