# Scalenie statystyk i nawigacja

Implementacja lokalna zakończona 22.10.2026. Zakres: T1–T5 z `docs/tasks/scalenie-statystyk-nawigacja.md`, frontend oraz backend.

## Działanie

- `/statistics` zawiera jeden katalog gotowych kafelków. Daily i To Do zachowują wykonane/wszystkie/pozostałe/procent. Historia obejmuje tygodniową liczbę akcji, trend up/down, oba sposoby prezentacji typów oraz miesięczny kalendarz z ukończeniami wybranego dnia.
- Zakresy tygodnia, miesiąca i skupienia są opisane osobno. Typy akcji dla miesiąca pomijają dodatkowe dni 42-dniowej siatki kalendarza. Kontrolki miesiąca pozostają dostępne po ukryciu kalendarza.
- „Dostosuj” otwiera szkic. Katalog pozwala przywracać ukryte kafelki; kolejność zmienia się uchwytem lub opisanymi przyciskami. Zapis, anulowanie i przywrócenie domyślnego układu nie zmieniają historii. Można zapisać pusty ekran.
- Raport skupienia nadal używa własnego stanu, tygodni, szczegółów zadania i sesji. Dodano opcjonalny wariant osadzenia, aby wykorzystać istniejący komponent bez podwójnej ramki. Link do ukrytego raportu pokazuje go tymczasowo, ustawia fokus i nie zapisuje preferencji.
- Każde źródło ma niezależny stan i ponowienie. Daily/To Do współdzielą odczyt; kafelki tygodnia współdzielą historię, podobnie miesiąc i kalendarz. Ukryte źródła nie są pobierane. Notion pozostaje wyłączone.
- `/habitica-stats` przekierowuje do `/statistics`, zachowując parametry oraz fragment i ochronę logowania. Usunięto stary komponent strony po przeniesieniu jego funkcji.
- Drawer zachowuje dotychczasowy sposób otwierania. Semantyczne linki mają lokalne SVG, `aria-current`, aktywność niezależną od parametrów i fragmentu, jawne zamknięcie oraz powrót fokusu. Pozostawiono blokadę fokusu i Escape PrimeNG. Panel nie przesuwa treści.
- Wygląd korzysta z istniejących tokenów SCSS, bez nowej palety ani globalnej zmiany menu. Kontrast tekstu menu na białej powierzchni wynosi 7,58:1, aktywnego linku na fioletowym tle 11,05:1; obrys fokusu na tym tle 8,48:1.

## Kontrakt konta

`GET /api/user/statistics-layout` i `PUT /api/user/statistics-layout` wymagają JWT. Treść zapisu:

```json
{"version":1,"tiles":[{"id":"focus-report","visible":true}]}
```

Pole `User.statisticsLayout` ma własny schemat. Zod odrzuca nieznane i powtórzone ID, nieobsługiwaną wersję, niepoprawną widoczność, nadmiarowe pola i listę większą od katalogu. Zapis używa wyłącznie `$set.statisticsLayout`; właściciel pochodzi z JWT. Ostatni udany zapis zastępuje poprzedni.

Brak ustawienia daje cały układ domyślny bez migracji kont. W zapisanym układzie brakujące ID są normalizowane jako ukryte, więc nowe kafelki nie zmieniają go samoczynnie. Preferencje modułu wyłączonego pozostają zachowane. Frontend odczytuje układ po wejściu na ekran, blokuje edycję po błędzie odczytu i zachowuje szkic po błędzie zapisu. Zmiana konta anuluje żądania, odrzuca szkic i ignoruje odpowiedzi poprzedniej sesji.

## Weryfikacja

- Frontend: `CI=true NG_BUILD_MAX_WORKERS=2 npm test -- --watch=false --browsers=ChromeHeadless` — **105/105**. W tym routing, menu, istniejące linki z zadań, raport i serwis skupienia oraz nowe scenariusze układu, błędów, miesięcy, współdzielenia odczytów i zmiany konta.
- Frontend: `CI=true NG_BUILD_MAX_WORKERS=2 npm run build` — poprawny build produkcyjny oraz istniejący `postbuild` sprawdzający artefakt. Pozostały wcześniejsze ostrzeżenia budżetów SCSS dashboardu i tabeli. Zmienione komponenty mieszczą się w swoich budżetach.
- Backend: `npm run check` — poprawny. `npm test` — **63/63**, w tym sześć nowych testów kontraktu/API/modelu układu. Sprawdzono uwierzytelnienie, izolację właścicieli JWT, normalizację, pusty zapis, odczyt z drugiej sesji, ostatni zapis oraz zachowanie innych pól użytkownika.
- Chrome/Playwright na lokalnym podglądzie: 1440×1000 i 360×800, dodatkowo 720×300 dla ograniczonej przestrzeni i krótkiego panelu. Przeszły przeciąganie, przyciski kolejności, anulowanie, błąd i ponowienie zapisu, druga izolowana sesja, ukryty raport z linku i powrót, pusty układ po przeładowaniu, aktywny link, Escape, powrót fokusu i cykl Tab w drawerze. Brak poziomego przewijania strony i błędów JavaScript.
- Oględziny zapisanych zrzutów: [desktop](desktop.png), [telefon](mobile.png), [menu desktop](nawigacja-desktop.png), [menu telefon](nawigacja-mobile.png), [skupienie na telefonie](mobile-skupienie.png), [pusty ekran](pusty-uklad.png).

Kontrola przeglądarkowa używała kontrolowanych odpowiedzi API, a testy tras backendu zastępowały bazę magazynem testowym. Schemat Mongoose sprawdzono osobno. Nie wykonywano zapisu na rzeczywistym koncie, testu dwóch fizycznych urządzeń ani wdrożenia. Widok 720×300 sprawdzał ograniczoną przestrzeń odpowiadającą powiększeniu pulpitu; nie automatyzowano natywnego zoomu przeglądarki.

`CI=true` wyłącza lokalny cache Angulara, którego natywny moduł powodował awarię procesu w tym środowisku. Produkcyjny build potrzebował dostępu do istniejących fontów Google; Karma i podgląd wymagały lokalnych portów. Nie zmieniano konfiguracji projektu, by obejść te ograniczenia.

## Ponowna kontrola bieżącego stanu — 22.10.2026

Przy ponownym zleceniu implementacji T1–T5 były już obecne w plikach roboczych obu repozytoriów. Sprawdzono ich zgodność z planem, zachowując istniejącą implementację. Ponownie przeszły: 105/105 testów FE, 63/63 testów BE, kontrola typów BE, produkcyjny build FE z kontrolą artefaktu oraz `git diff --check` obu repozytoriów. Powtórzony scenariusz Chrome potwierdził edycję, przeciąganie, anulowanie, błąd i ponowienie zapisu, odtworzenie w drugiej sesji, pusty układ, link do ukrytego skupienia oraz obsługę drawera na desktopie i telefonie; nie zgłosił błędów JavaScript. Odświeżono i obejrzano zrzuty widoku mobilnego oraz nawigacji. Nadal obowiązują opisane wyżej ograniczenia kontrolowanych odpowiedzi API i braku wdrożenia.
