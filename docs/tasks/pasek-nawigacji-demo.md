# Wspólny górny pasek demo i aplikacji

## Cel i zakres

Użyć w `/demo` tego samego górnego paska, stylów i menu mobilnego co w aplikacji.
Zachować trzy dostępne obszary demo, mały komunikat na przezroczystym tle oraz izolację prawdziwej sesji.
Nie dodawać nieobsługiwanych ekranów ani odnośników do chronionych tras aplikacji.

## Etap 1/1

- Współdzielić `MainLayoutComponent`, `ToolbarComponent` i `SideNavigationComponent`; skonfigurować listę odnośników i etykietę wyjścia dla demo, zachowując domyślne zachowanie aplikacji.
- Zachować nawigację wewnątrz `/demo`, zaznaczenie aktywnej strony, menu mobilne i powrót fokusu po zamknięciu.
- Komunikat demo pozostaje poza paskiem, mały, bez tła. Wyjście prowadzi do logowania i nie usuwa prawdziwej sesji.
- Testy: konfiguracja paska i menu, aktywne odnośniki, przejścia między ekranami demo oraz wyjście z demo bez zmiany storage; 100% wszystkich metryk zmienionego kodu.
- Weryfikacja: `npm run check`, `npm run lint`, `npm run test:coverage`, `npm run build`; podgląd desktop i 320 px, reprezentatywny pasek zwykłej aplikacji.
- Implementacja: jeden koder `gpt-6-luna`, rozumowanie `high`; weryfikacja przez głównego agenta.
- Rundy poprawek kodera: 1/2 — poprawki po pierwszym przeglądzie: zaznaczenie zagnieżdżonych tras demo, izolacja prawdziwej sesji w teście, stub panelu we współdzielonym layoucie oraz wyrównanie komunikatu do marginesów strony.
- Status: Etap 1/1 — zakończony i zaakceptowany przez użytkownika 2026-11-26 („Teraz jest OK, akceptuję zmianę.”).

## Wykorzystane ustalenia

- [Prezentacja projektu / W4](prezentacja-projektu-i-demo.md#wniosek-w4): usługi demo są w zakresie tras, więc współdzielony layout musi pozostać wewnątrz tego kontekstu.
- [Mniejszy komunikat demo](mniejszy-komunikat-demo.md): zachować tekst 14 px i przezroczyste tło komunikatu, bez wzmianki o Notion.
- Istniejący toolbar i drawer aplikacji już zapewniają tokeny kolorów, breakpoint oraz obsługę fokusu; nie tworzyć drugiej wersji wyglądu.

## Wnioski z implementacji

<a id="wniosek-w1"></a>
### W1 — Demo i aplikacja współdzielą powłokę nawigacji

- Obszar: layout / nawigacja / demo.
- Powiązanie: etap 1.
- Obserwacja: osobny nagłówek demo powodował rozbieżność wyglądu. Istniejący `MainLayoutComponent` można wykorzystać wewnątrz zakresu tras demo, przekazując listę odnośników oraz etykietę wyjścia.
- Dowody: [powłoka demo](../../src/app/demo/demo-shell.component.ts), [layout](../../src/app/layouts/main-layout/main-layout.component.html), [testy](../../src/app/demo/demo-shell.component.spec.ts), [desktop](../implementations/pasek-nawigacji-demo/desktop.jpg), [320 px](../implementations/pasek-nawigacji-demo/mobile.jpg).
- Propozycja: zachować jeden toolbar i jeden drawer dla obu kontekstów, bez kopiowania stylów nagłówka.
- Status: zrealizowany.
- Rozstrzygnięcie: demo używa wspólnego layoutu i nawigacji z prefiksem `/demo`. Wizualnie sprawdzono desktop i 320 × 844, menu i przejście do Habitiki, zamknięcie menu z przywróceniem fokusu, wyjście do logowania i ponowne wejście. Dokument nie przekracza szerokości viewportu; komunikat ma 14 px i przezroczyste tło. Domyślne odnośniki aplikacji pozostają konfiguracją wspólnych komponentów.

## Weryfikacja

- Pierwsza weryfikacja odbyła się na `http://127.0.0.1:4300/demo/my-tasks`. Po uwadze użytkownika ponownie sprawdzono jego właściwy podgląd `http://localhost:4200/demo/my-tasks` — szczegóły w W2 poniżej.
- Desktop i 320 × 844: PASS. Wąski ekran: `scrollWidth=305`, `innerWidth=320`; pasek mieści się w dostępnej szerokości. Hamburger otwiera wspólne menu; przejście zamyka je i oddaje fokus przyciskowi.
- Komunikat: 14 px, tło `rgba(0, 0, 0, 0)`.
- `npm run check`: PASS.
- `npm run lint`: PASS.
- `npm run test:coverage`: PASS; 351/351 testów przeglądarkowych, 2/2 testy Node. Linie 3945/3945, instrukcje 4510/4510, funkcje 1164/1164, gałęzie 2331/2331 — wszystkie 100%. Odczytano również raport dla każdego zmienionego modułu; wszystkie metryki 100%.
- `npm run build`: PASS wraz z kontrolą artefaktu. Coverage i build uruchomiono poza sandboxem po znanym przerwaniu allocatora opisanym w `docs/testing.md`; bez zmiany konfiguracji ani progów.
- `node testing/demo.e2e.mjs`: PASS na produkcyjnym buildzie — tablica, Habitica, Pomodoro → raport, reset, izolacja sesji, mobile i oba wejścia do demo. Test nie uruchamia backendu ani bazy. Helper wybiera menu na podstawie rzeczywistej widoczności nawigacji, zamiast powielać breakpoint CSS.
- Regresja domyślnego paska aplikacji: istniejące testy routingu aplikacji, wylogowania i menu przeszły w pełnym zestawie. W podglądzie ręcznym sprawdzono demo; nie logowano się na prawdziwe konto.
- `git diff --check`: PASS. Zastane zmiany użytkownika zachowane; bez publikacji i commita.

## Ponowny odbiór — tło i odstępy na localhost:4200

- Użytkownik doprecyzował, że różnica dotyczy koloru tła i odstępów, a nie zakresu odnośników. Nie rozszerzono menu ani funkcji demo.
- W jego karcie na porcie 4200 odtworzono stary nagłówek „Tablica / Habitica / Statystyki”, mimo aktualnego kodu ze wspólnym `ToolbarComponent`.
- Potwierdzono katalog roboczy procesu na porcie 4200, zrestartowano ten lokalny serwer i odświeżono istniejącą kartę użytkownika. Następnie widoczny był wspólny fioletowy pasek.
- Odczytano w przeglądarce na 4200: tło `rgb(79, 42, 147)`, padding `8px 16px`, gap `12px`, wysokość `64px`; obecny `app-main-layout app-toolbar`. [Zrzut właściwego podglądu](../implementations/pasek-nawigacji-demo/localhost-4200.jpg).
- Poprawka środowiska wykonana samodzielnie; bez zmian kodu produktu i bez nowej rundy kodera (nadal 1/2). Poprzednie kontrole kodu pozostają wynikami tej samej wersji; nie uruchamiano ich ponownie po samym restarcie serwera.
- Zwykła trasa otwarta w dodatkowej karcie przekierowała do logowania; nie logowano się na konto użytkownika. Wspólne style potwierdzono w źródłach i przez odczyt działającego demo. Po ponownej ocenie użytkownik zaakceptował etap 1/1 dnia 2026-11-26.

<a id="wniosek-w2"></a>
### W2 — Weryfikacja musi objąć adres używany przez użytkownika

- Obszar: środowisko lokalne / odbiór wizualny.
- Obserwacja: poprawny wygląd na pomocniczym porcie 4300 nie potwierdził stanu otwartej karty na 4200. Dopiero inspekcja tej karty ujawniła stary nagłówek.
- Dowody: porównanie treści nawigacji przed restartem z kodem `DemoShellComponent`; pomiar stylów i zrzut na 4200 po restarcie i odświeżeniu.
- Propozycja: przy uwagach o widocznej różnicy sprawdzać konkretny podgląd użytkownika, zanim zmienimy ponownie kod.
- Status: zrealizowany.
- Rozstrzygnięcie: zweryfikowano i odświeżono właściwy podgląd. Nie ustalono odrębnie, czy stara wersja utrzymywała się w procesie serwera, czy w karcie przeglądarki; restart i odświeżenie wykonano łącznie.
