# Moje zadania — plan implementacji

**Status planu** `gotowy do implementacji`  
**Data** 2026-11-09

Plan obejmuje frontend `task-manager-notion-frontend` i backend `task-manager-notion`. Źródłem wymagań jest [doprecyzowany refinement „Moje zadania”](../refinements/moje-zadania.md).

T1–T9 są wykonane i sprawdzone lokalnie. Decyzja o edytorze, instrukcja uruchomienia prototypu i kontrakt API tablicy znajdują się w [wynikach T1 i T2](../implementations/moje-zadania-t1-t2.md).

## Wymagania wejściowe

| Historyjka | Zachowanie pierwszej wersji |
| --- | --- |
| **US1 — Tablica i statusy** | Właściciel konta otwiera prywatną, początkowo pustą tablicę. Tworzy nazwane kolumny, zmienia ich kolejność, przeciąga karty między nimi i może usunąć pustą kolumnę. Jedną kolumnę może wskazać jako miejsce dla ukończonych zadań. |
| **US2 — Treść zadania** | Karta ma edytowalny tytuł i opcjonalne bloki tekstu, list i obrazków. Całe bloki można przestawiać i usuwać. Obrazki można wybrać z urządzenia lub wkleić ze schowka. Edycja zapisuje się automatycznie i pokazuje wynik zapisu. |
| **US3 — Archiwum** | Zarchiwizowana karta zachowuje treść i znika z aktywnej tablicy. Wraca do poprzedniej kolumny, jeśli istnieje. W przeciwnym razie użytkownik wybiera inną, po uprzednim utworzeniu kolumny, gdy żadnej nie ma. |
| **US4 — Plan dnia i skupienie** | „Dzisiaj” ma jedną pulę do trzech ręcznie przypiętych priorytetów z własnych zadań i To Do Habitica. Własne zadania korzystają z istniejącego Pomodoro, także bez konfiguracji Habitiki. Osobna akcja „Ukończ” z planu lub po pracy przenosi kartę do wskazanej kolumny. Przy braku konfiguracji akcja pokazuje wskazówkę i Pomodoro działa dalej. |

Pierwsza wersja obejmuje tworzenie własnych zadań od zera. Zasilenie tablicy danymi z Notion jest odrębną migracją. Kryteria źródłowe zachowują identyfikatory w macierzy odbioru na końcu planu.

## Kontekst sprawdzony w kodzie

- **K1 — Frontend.** Projekt używa Angular 21, Angular CDK i PrimeNG. Chronione trasy są pod `MainLayoutComponent` i `AuthGuard`, a `NAVIGATION_ITEMS` zasila nawigację. Widok statystyk ma już przykład `cdkDropList` i `cdkDrag`. Konfiguracja serwerowa korzysta z prerenderingu, co ma znaczenie przy ładowaniu edytora zależnego od przeglądarki. [Zależności](../../package.json) · [Routing](../../src/app/app.routes.ts) · [Nawigacja](../../src/app/components/navigation/navigation-items.ts) · [Prerendering](../../src/app/app.routes.server.ts)
- **K2 — Backend.** Express montuje routery w `api/index.ts`, a `authenticateToken` ustala właściciela z JWT. Kod używa Zod i Mongoose, a dokumentacja wdrożenia wskazuje MongoDB Atlas oraz Caddy przed API. `/api/tasks` jest już zajęte przez istniejący moduł Notion. W sprawdzanych trasach i zależnościach nie znaleziono mechanizmu prywatnego uploadu dla kart.
- **K3 — Priorytety.** `habiticaPreferences.pinnedTaskIds` to maksymalnie trzy identyfikatory UUID. `HabiticaTasksComponent` buduje „Dzisiaj” z danych Habitiki i usuwa z listy ID, których nie odnalazł w odczytanej liście. Zastąpienie samych ID nowym typem bez zmiany tej logiki mogłoby usuwać własne przypięcia. [Widok Habitica](../../src/app/pages/habitica-tasks/habitica-tasks.component.ts) · [Serwis produktywności](../../src/app/services/productivity.service.ts)
- **K4 — Pomodoro.** `routes/focus.routes.ts`, `services/focus-service.ts` i `models/FocusSession.ts` rozpoznają `todo` oraz `daily`. Start pracy odczytuje zadanie z Habitiki, a panel po zakończeniu pobiera listę Habitiki i wywołuje jej akcję wykonania. Sesje już mają ochronę przed powtórzonym startem i jedną aktywną fazę na konto. Podsumowania i widoki zakładają dziś dwa typy zadań. [Modele klienta](../../src/app/models/productivity.model.ts) · [Panel Pomodoro](../../src/app/components/focus-panel/focus-panel.component.ts) · [Istniejący kontrakt](../habitica-extensions.md)

## Założenia techniczne do sprawdzenia w realizacji

- **A1 — Dane i operacje.** Proponowane są kolekcje tablic i kart w obecnym MongoDB, z jedną tablicą na właściciela. Kolumny mają stabilne ID i zapisaną kolejność. Karta ma stabilne ID, tytuł, kolumnę, stan archiwum i zachowane odwołanie do poprzedniej kolumny. Proponowane API pod `/api/my-tasks` rozdziela odczyt tablicy i szczegółu karty oraz operacje na układzie, treści i cyklu życia karty. Identyfikator własnego zadania i rozróżnienie źródeł uzgodnić przed budową kontraktów T7–T9.
- **A2 — Treść i pliki.** Zapisać wersjonowaną, uporządkowaną treść strukturalną z odwołaniami do obrazków po ID. T1 ustala dokładny format i koszt adaptacji biblioteki. Pliki trzymać oddzielnie od dokumentu karty. GridFS w istniejącej bazie jest kandydatem do sprawdzenia w T4 pod kątem limitów i obsługi uploadu. Dostęp do danych i plików wynika z właściciela karty. [Dokumentacja GridFS](https://www.mongodb.com/docs/drivers/node/current/crud/gridfs/)
- **A3 — Plan i zgodność.** Proponowane jest jedno źródło prawdy dla listy priorytetów na koncie. Każde odwołanie zawiera źródło i ID. Istniejące `pinnedTaskIds` mapować na To Do Habitica przy przejściu na wspólną listę, z zachowaniem kolejności. Wybrać wspólny punkt wejścia „Dzisiaj” w obszarze zalogowanym, dostępny z obu widoków zadań. Zostawić obecną klasyfikację terminów i Daily Habitiki w tym widoku.
- **A4 — Otwarte szczegóły archiwum i raportów.** Proponowane domyślne zachowanie do uzgodnienia w T6–T9: zarchiwizowana karta zwalnia miejsce w priorytetach, a po przywróceniu można przypiąć ją ręcznie. Rozpoczęta faza Pomodoro może się zakończyć i zachowuje zapis, a kolejne uruchomienie pracy jest dostępne dla aktywnej karty. W istniejących zestawieniach użyć osobnej etykiety własnych zadań i zachować obecne zasady liczenia czasu. Refinement zostawia te szczegóły do projektowania.

## Zadania

### T1 — Sprawdzić edytory i wybrać format bloków · Frontend, prototyp

**Zakres i wymagania.** Przygotować mały prototyp w środowisku Angular 21 dla US2-AC1–US2-AC4. Sprawdzić `ngx-editor` i jako punkt odniesienia Editor.js. `ngx-editor` dokumentuje listy i obrazki, a wydanie 19.0.0 wymaga Angular 22 lub nowszego. Editor.js dokumentuje przenoszenie bloków oraz narzędzie obrazów z obsługą pliku i schowka. Oba warianty wymagają próby z rzeczywistą konfiguracją projektu. [Menu ngx-editor](https://sibiraj-s.github.io/ngx-editor/menu/) · [Wydania ngx-editor](https://github.com/sibiraj-s/ngx-editor/releases) · [API bloków Editor.js](https://editorjs.io/api/) · [Narzędzie obrazów Editor.js](https://github.com/editor-js/image)

**Kryteria i weryfikacja.** Potwierdzić instalację wybranej wersji na Angular 21 z normalnym sprawdzaniem zależności oraz kompilację produkcyjną z prerenderingiem. Otworzyć, zamknąć i ponownie otworzyć edytor. Dodać tekst, listę, plik z urządzenia i obraz wklejony ze schowka, przesunąć cały obraz i całą listę, usunąć blok, zapisać i ponownie wczytać dane. Prototyp może użyć atrapy API plików, która zwraca identyfikator i pozwala sprawdzić odtworzenie obrazu. Wymusić odrzucony zapis i sprawdzić, że edytor wystawia zdarzenia potrzebne do pokazania błędu oraz ponowienia. Sprawdzić zmianę kolejności w oknie desktopowym i w wąskim widoku. Wynikiem jest wybór z wersją, przykład dokumentu i interfejsu uploadu oraz lista rozszerzeń wymaganych w T4–T5. Jeśli kandydat nie przejdzie prób, odnotować brak i sprawdzić drugi przed zamrożeniem kontraktu.

**Zależności.** Start niezależny. Wynik jest wejściem do T4 i T5.

### T2 — Dodać trwały model i API tablicy · Backend

**Zakres i wymagania.** Obsłużyć pustą tablicę, tworzenie i kolejność kolumn, tworzenie karty z tytułem, przeniesienie, usuwanie pustej kolumny i ustawienie kolumny ukończonych. Dostarczyć wspólną operację ukończenia własnej karty dla planu dnia i panelu. Dotyczy US1-AC1–US1-AC5 oraz serwerowej części US4-AC3–US4-AC5. W `api/index.ts` zamontować chroniony router i przekazać frontendowi kontrakt odczytu i mutacji, w tym odrębne błędy dla kolumny zajętej i braku kolumny ukończonych.

**Kryteria i weryfikacja.** Odczyt bez danych daje pustą tablicę. Po zapisaniu dwóch kolumn można trwale je przestawić, utworzyć kartę i zmienić jej kolumnę z zachowaniem ID. Nie można zapisać karty w obcej lub nieistniejącej kolumnie. Usunięcie kolumny z aktywnymi kartami zwraca konflikt, a po przeniesieniu ostatniej karty usunięcie działa. Równoczesne usunięcie i dodanie lub przeniesienie nie może pozostawić aktywnej karty bez kolumny. Jeśli model obejmuje kilka dokumentów, zastosować zapis warunkowy z koordynacją na wspólnym rekordzie tablicy lub równoważną ochronę współbieżności. Usunięcie pustej kolumny ukończonych czyści jej ustawienie. Ukończenie przenosi kartę do aktualnie wskazanej kolumny. Testy API i integracji MongoDB obejmują oba konta, ponowny odczyt oraz konflikt usunięcia i przeniesienia.

**Zależności.** Start niezależny od T1. Model uwzględnia przyszłe archiwum, a format bloków dopina T4.

### T3 — Uruchomić zakładkę i tablicę · Frontend

**Zakres i wymagania.** Dodać „Moje zadania” pod `AuthGuard`, niezależnie od konfiguracji Habitiki. Połączyć tablicę z T2. Użyć istniejącego CDK do zmiany kolejności kolumn i przenoszenia kart oraz istniejących wzorców stanów ładowania i błędu. Pokrywa US1-AC1–US1-AC5 i część konfiguracji US4-AC4.

**Kryteria i weryfikacja.** Na świeżym koncie można utworzyć pierwszą kolumnę i kartę. Przeciągnięcie karty i przestawienie kolumn są widoczne po odświeżeniu. Próba usunięcia zajętej kolumny pokazuje komunikat o przeniesieniu kart. Po odrzuconym zapisie widok odtwarza potwierdzony stan. Można wskazać kolumnę ukończonych. Zmiana konta czyści prywatny stan widoku. Przejść scenariusz w przeglądarce także bez podłączonej Habitiki i sprawdzić dwa konta oraz błąd jednej mutacji.

**Zależności.** T2. Widok szczegółów karty dopina T5, a archiwum T6.

**Wynik.** Chrome z lokalnym API i MongoDB potwierdził na koncie bez Habitiki przenoszenie kart, zmianę kolejności kolumn i trwałość obu zmian po odświeżeniu. Sprawdzono też odrzucony zapis, oznaczenie kolumny ukończonych, blokadę usunięcia zajętej kolumny i izolację po zmianie konta. W widoku 390 px działały przeciąganie karty dotykiem oraz przeniesienie jej z klawiatury.

### T4 — Zapisywać treść i obsługiwać prywatne obrazki · Backend

**Zakres i wymagania.** Dostarczyć odczyt i wersjonowany zapis tytułu oraz bloków, walidację treści i chronione wysyłanie oraz pobieranie obrazków. Pokrywa US1-AC5, serwerową część US2-AC1–US2-AC4 i zachowanie treści z US3-AC1. Ustalić zgodne limity i formaty obrazów w API, edytorze i za Caddy. Walidować typ oraz rozmiar pliku i odwołania w blokach. Używać plików należących do danej karty, także przy zapisie dokumentu. Przewidzieć obsługę niepełnego uploadu i plików bez zatwierdzonego odwołania.

**Kryteria i weryfikacja.** API odtwarza kolejność i treść bloków oraz pozwala pobrać prawidłowo zapisane obrazy z tej samej karty. Nieprawidłowy plik lub odwołanie do cudzego obrazu nie trafia do zapisanej treści. Żądanie o obraz bez sesji lub z drugiego konta nie zwraca pliku, także pod bezpośrednim adresem. Nowszego zapisu treści nie nadpisze spóźniona starsza wersja, a zmiana treści nie cofa przeniesienia karty. W testach integracyjnych sprawdzić kolejność, wersje, dwie karty, dwa konta i nieudany upload. Sprawdzić pełną ścieżkę przesłania i odczytu przez konfigurację zbliżoną do docelowej.

**Zależności.** T1 i T2.

**Wynik.** `GET` i `PUT /api/my-tasks/cards/:cardId/content` odczytują i zapisują wersjonowaną treść, a nieaktualny zapis zwraca `409 CONTENT_VERSION_CONFLICT`. `POST /api/my-tasks/cards/:cardId/images` przyjmuje binarne PNG, JPEG lub WebP z odpowiednim `Content-Type` i limitem 5 MiB. `GET /api/my-tasks/cards/:cardId/images/:assetId` wymaga sesji właściciela i zgodności obrazu z kartą. Pliki są przechowywane jako osobne dokumenty binarne w MongoDB. Indeks TTL usuwa po 24 godzinach pliki, których jeszcze nie zapisano w blokach, oraz pliki usunięte z treści. Transakcja łączy aktualizację karty z zatwierdzeniem jej obrazów. Test integracyjny sprawdził starsze karty, konflikty wersji, izolację kont i kart, odrzucone pliki oraz niezależność treści od przeniesienia karty.

### T5 — Otwierać i edytować kartę z automatycznym zapisem · Frontend

**Zakres i wymagania.** Zintegrować edytor z T1, API z T4 i otwarcie karty z tablicy T3. Zapisywać ostatni potwierdzony tytuł w widoku tablicy. Dodać wybór pliku i wklejenie obrazu, a odczyt obrazu wykonać z autoryzacją, np. pobierając `Blob` w serwisie i zwalniając tymczasowy adres przy zamknięciu karty. Pokrywa US2-AC1–US2-AC4 i kliencką część US1-AC5.

**Kryteria i weryfikacja.** Użytkownik może dodać, edytować, przestawić i usunąć bloki, a po ponownym otwarciu widzi ostatnią zapisaną kolejność i oba obrazy. Stan „Zapisano” odpowiada ostatniej edycji potwierdzonej przez serwer. Błąd zachowuje szkic do ponowienia w bieżącym edytorze. Wysyłka obrazu i zapis jego odwołania mają rozróżnialny stan, a odpowiedź po zmianie karty lub konta nie zmienia aktualnego widoku. Sprawdzić szybkie edycje, opóźniony zapis, zerwane połączenie i otwarcie innej karty podczas zapisu.

**Zależności.** T1, T3 i T4.

**Wynik.** Szczegóły karty ładują Editor.js na żądanie. W Chrome z lokalnym API, MongoDB i proxy potwierdzono automatyczny zapis, zmianę kolejności i usuwanie bloków, obraz z pliku oraz obraz wklejony ze schowka. Po odświeżeniu wróciły oba obrazy i kolejność bloków. Próby obejmowały szybkie zmiany podczas zapisu, opóźnioną odpowiedź po otwarciu innej karty, ponowienie po przerwaniu połączenia i widok 390 px.

### T6 — Zarchiwizować i przywracać karty · Backend i frontend

**Zakres i wymagania.** Dodać zapis archiwizacji, widok archiwum i przywracanie na tablicę. Pokrywa US3-AC1–US3-AC3 oraz przypadek pustej kolumny z US1-AC4. Archiwum zachowuje ID i zawartość karty. Przywrócenie weryfikuje na serwerze bieżącą dostępność kolumny.

**Kryteria i weryfikacja.** Karta pozostaje w archiwum po odświeżeniu i znika z aktywnej tablicy. Jej dawna kolumna może zostać usunięta, jeśli nie ma aktywnych kart. Przywrócenie do istniejącej poprzedniej kolumny działa bez wyboru innej. Dla usuniętej kolumny UI wymaga wyboru, a przy braku kolumn prowadzi do utworzenia jednej. Jeśli kolumna zniknie w trakcie przywracania, karta zostaje w archiwum i można wskazać inną. Sprawdzić trzy warianty przywrócenia, kolizję z usunięciem kolumny oraz zachowanie treści i obrazów po połączeniu z T4–T5.

**Zależności.** T2 i T3. Odbiór zachowania pełnej treści po T4 i T5. Wpływ archiwizacji na priorytety i Pomodoro dopinają T7 i T8 zgodnie z A4.

**Wynik.** Archiwum jest dostępne w „Moich zadaniach” i pozostaje otwarte po odświeżeniu adresu `/my-tasks?widok=archiwum`. Prywatne `GET /api/my-tasks/archive` zwraca metadane kart. `POST /api/my-tasks/cards/:cardId/archive` zapisuje poprzednią kolumnę, a `POST /api/my-tasks/cards/:cardId/restore` przyjmuje opcjonalne `columnId` używane, gdy poprzednia kolumna zniknęła. Transakcja sprawdza dostępność kolumny i zachowuje ID, wersję treści i odwołania do obrazów. W Chrome z lokalnym API i MongoDB sprawdzono przywrócenie bez wyboru, wybór innej kolumny po usunięciu poprzedniej i utworzenie kolumny z pustej tablicy. We wszystkich przypadkach odtworzono tekst, listę i dwa prywatne obrazy. Sprawdzono też konflikt po usunięciu wskazanej kolumny w trakcie wyboru.

### T7 — Połączyć priorytety obu źródeł w „Dzisiaj” · Backend i frontend

**Zakres i wymagania.** Dodać wspólny zapis listy priorytetów oraz wspólny widok z akcjami przypinania i ukończenia. Aktualizować go z obu widoków zadań. Rozdzielić odczyt zadań własnych i Habitiki. Wycofać automatyczne czyszczenie wspólnej listy na podstawie listy Habitiki. Pokrywa US4-AC1, część planu z US4-AC2–US4-AC5 oraz zgodność z wcześniejszymi przypięciami.

**Kryteria i weryfikacja.** Dwa To Do i jedna własna karta zajmują wspólną pulę. Czwarta pozycja jest odrzucana przez API, także przy równoczesnym przypinaniu, a po odpięciu można dodać inną. Dawne przypięcia zachowują kolejność. Po zapisaniu nowej pustej listy dawne priorytety nie wracają przy odczycie. Starsze żądania do preferencji nie nadpisują nowego źródła prawdy ani zmian ustawień Pomodoro. Brak konfiguracji lub błąd źródła Habitica nie usuwa zapisanych priorytetów i pozwala używać części własnej. Akcja „Ukończ” kieruje żądanie do właściwego źródła, a przy braku kolumny pokazuje wskazówkę. Testy API i scenariusz w przeglądarce obejmują mieszany plan, odświeżenie, starsze dane i konto bez Habitiki.

**Zależności.** T2, T3 i T6. Wejście do Pomodoro z planu odbierane razem z T9.

**Wynik.** Wspólny widok `/today` jest dostępny z „Moich zadań” i listy Habitiki. `GET /api/day-plan` zwraca uporządkowane `priorities` i `habiticaConfigured`. `PUT /api/day-plan/priority` przyjmuje `{ source, id, pinned }` dla źródeł `own` i `habitica`. Pierwszy odczyt przejmuje starsze przypięcia Habitiki w dotychczasowej kolejności. Od tego momentu lista wspólna jest źródłem prawdy, również po odpięciu wszystkich zadań. Archiwizacja własnej karty zwalnia miejsce w tej samej transakcji, a przywróconą kartę można przypiąć ręcznie.

Testy API potwierdziły limit przy równoczesnym zapisie, zachowanie ustawień Pomodoro przy starszym zapisie preferencji i działanie bez integracji. W Chrome z lokalnym API, MongoDB i kontrolowanymi odpowiedziami Habitiki sprawdzono dwa starsze To Do i jedną własną kartę, blokadę czwartego priorytetu w obu widokach, odpięcie, ponowne przypięcie, odświeżenie, ukończenie we właściwym źródle i niedostępność Habitiki. Na osobnym koncie bez integracji sprawdzono przypięcie i odpięcie własnej karty.

### T8 — Przypisać sesje Pomodoro do własnych kart · Backend

**Zakres i wymagania.** Rozszerzyć schemat żądania, model i serwis sesji o własne zadanie, np. `taskType: 'own'`. Walidować ID zależnie od typu. Własną kartę odczytywać po właścicielu w bazie aplikacji. Wykorzystać dotychczasowe ustawienia, reguły jednej aktywnej fazy i obsługę powtórzeń. Sprawdzić zgodność `/api/focus/summary`, `/api/focus/week` i `/api/focus/task` z zakresem prezentacji z A4. Jeśli raport tygodnia pozwala otworzyć szczegół własnej karty, walidacja szczegółu musi przyjąć ten sam typ i ID. Dotyczy serwerowej części US4-AC2–US4-AC4.

**Kryteria i weryfikacja.** Na koncie bez Habitiki można rozpocząć i zakończyć pracę dla własnej karty. Sesja zachowuje typ, ID, nazwę i zapisany czas. Zakończenie pracy i zapis czasu działają bez ustawionej kolumny ukończonych. Sesja przerwy używa zapisanej fazy pracy tego samego konta i zadania. Obca karta jest odrzucana, a równoległy start dla dwóch źródeł nie tworzy dwóch aktywnych faz. Istniejące sesje `todo` i `daily` pozostają odczytywalne, a nowe odpowiedzi podsumowań rozróżniają źródła. Sprawdzić API, ponowienie startu, konkurencyjne starty i istniejące testy Pomodoro.

**Zależności.** T2 i T6. Po uzgodnieniu wspólnego rozróżnienia źródeł może iść równolegle z T7.

**Wynik.** Pomodoro zapisuje własne karty jako `taskType: 'own'`. Raport dzienny, raport tygodnia i szczegóły czasu zachowują to źródło oraz nazwę karty z chwili startu. Weryfikacja API na lokalnym MongoDB objęła konto bez Habitiki, odrzucenie obcej karty, powtórzony i równoczesny start, przerwę dla właściwej sesji pracy oraz zapis czasu po zarchiwizowaniu aktywnej karty.

### T9 — Uruchamiać Pomodoro i kończyć własne karty w panelu · Frontend

**Zakres i wymagania.** Rozszerzyć modele klienta i `ProductivityService` o własną kartę. Udostępnić start z tablicy i planu, a w `FocusPanelComponent` rozpoznawać źródło przy odczycie stanu i wykonaniu. Dla własnych kart użyć operacji ukończenia z T2. Dopasować istniejące widoki podsumowań do nowego typu w zakresie A4. Pokrywa US4-AC2–US4-AC5.

**Kryteria i weryfikacja.** Po uruchomieniu z własnej karty panel działa na koncie bez Habitiki, a po odświeżeniu odtwarza fazę. Zakończenie pracy zapisuje czas, a osobne „Ukończ” zmienia kolumnę. Brak kolumny ukończonych blokuje tę akcję i pokazuje, gdzie ją ustawić. Odpowiedź dla poprzedniej sesji lub konta nie zmienia bieżącego panelu. Sprawdzić własną kartę i To Do Habitica w tym samym planie, niezależność zapisu czasu od ukończenia karty oraz etykietę źródła w istniejącym podsumowaniu. Uruchomić testy panelu i `ProductivityService`.

**Zależności.** T7 i T8.

**Wynik.** „Skup się” jest dostępne w menu karty na tablicy oraz przy własnym priorytecie w „Dzisiaj”. „Ukończ kartę” w panelu przenosi ją do wskazanej kolumny i odświeża widok. Przy braku kolumny panel pokazuje wskazówkę i pozwala zapisać czas oraz rozpocząć kolejną sesję. Po archiwizacji można zakończyć bieżącą fazę i odczytać ją w historii.

W Chrome z lokalnym API i MongoDB sprawdzono start z obu widoków na koncie bez Habitiki, wznowienie widoku trwającej sesji po odświeżeniu, zapis czasu, ukończenie po ustawieniu kolumny, archiwizację w trakcie pracy i etykietę źródła w raportach. W mieszanym planie z kontrolowanymi odpowiedziami Habitiki sprawdzono start i ukończenie dla obu źródeł oraz wspólną blokadę startu podczas aktywnej fazy.

## Kolejność i wydanie

1. Zacząć od T1 i T2 równolegle. T2 dostarcza kontrakt tablicy i identyfikatory. T1 kończy się decyzją o edytorze i formacie bloków.
2. Po T2 rozpocząć T3, a po T1 i T2 rozpocząć T4. Po połączeniu T3 i T4 można realizować T5. T6 może powstawać obok T4–T5, z późniejszym odbiorem pełnej treści.
3. Po T6 połączyć plan dnia (T7) i rozbudować sesje (T8), następnie dopiąć panel (T9). Nierozstrzygnięte szczegóły A4 zweryfikować przed odbiorem tej integracji.
4. Przed wydaniem wykonać macierz odbioru, frontendowe `npm test` i `npm run build` oraz backendowe `npm run check`, `npm test`, `npm run test:integration` i `npm run build`. Na środowisku testowym sprawdzić istniejące konto z przypięciami i historią sesji oraz świeże konto bez Habitiki. Wydać backend zgodny z dotychczasowymi danymi przed udostępnieniem nowego frontendu i sprawdzić zachowanie klienta ze starszą wersją strony podczas przełączenia. Próba wydania obejmuje autoryzowany upload i odczyt przez Caddy oraz możliwość ponownego wdrożenia bez usuwania zapisanych kart.

## Decyzje w toku prac

- **Edytor i zapis bloków.** T1 jest warunkiem T4–T5. Jeśli żaden kandydat nie przejdzie prób, sprawdzić prosty edytor z osobnymi blokami Angular i kontrolkami zmiany kolejności. Zachować kryteria dotyczące bloków i schowka. Prace nad tablicą i Pomodoro mogą trwać niezależnie.
- **Magazyn obrazów.** T4 potwierdza dostępność wybranego magazynu na środowisku testowym, rozmiary żądań i prywatny odczyt. Jeśli GridFS się nie sprawdzi, decyzja o alternatywie jest warunkiem odbioru T4 i integracji obrazów w T5.
- **Archiwum a wspólny plan i sesje.** Reguły z A4 są propozycją do sprawdzenia w T6–T9. W szczególności próba archiwizacji przypiętej karty i karty z trwającym Pomodoro ma ujawnić, czy zachowanie jest spójne w planie, panelu i po przywróceniu.

## Macierz odbioru

| Kryterium | Zadania | Scenariusz po połączeniu |
| --- | --- | --- |
| US1-AC1 | T2, T3 | Świeże konto otwiera pustą tablicę, dodaje kolumnę i kartę z tytułem. |
| US1-AC2 | T2, T3, T5 | Karta z treścią po przeciągnięciu i odświeżeniu występuje raz, w nowej kolumnie i z tą samą treścią. |
| US1-AC3 | T2, T3 | Kolejność kolumn utrzymuje się po ponownym otwarciu tablicy. |
| US1-AC4 | T2, T3, T6 | Zajęta kolumna pozostaje na tablicy. Po przeniesieniu ostatniej karty można ją usunąć. |
| US1-AC5 | T2–T5 | Drugie konto ma własną tablicę. Bezpośrednie żądania do karty i obrazka z pierwszego konta są odrzucane. |
| US2-AC1 | T1, T4, T5 | Zmienić tytuł, dodać, przestawić i usunąć całe bloki w otwartej karcie. |
| US2-AC2 | T1, T4, T5 | Dodać jeden obraz z pliku i jeden ze schowka. Oba wracają na swoje miejsca po otwarciu karty. |
| US2-AC3 | T1, T4, T5 | Zmienić tytuł i bloki bez ręcznego zapisu. Po potwierdzeniu i ponownym otwarciu dane są zachowane. |
| US2-AC4 | T1, T4, T5 | Wymusić błąd zapisu i sprawdzić komunikat bez potwierdzenia nieudanego zapisu. |
| US3-AC1 | T4–T6 | Zarchiwizować kartę z obrazkiem i po odświeżeniu odczytać ją w archiwum. |
| US3-AC2 | T6 | Przywrócić kartę do istniejącej poprzedniej kolumny i sprawdzić, że zniknęła z archiwum. |
| US3-AC3 | T2, T3, T6 | Usunąć poprzednią kolumnę. Sprawdzić wybór innej i wariant z utworzeniem kolumny na pustej tablicy. |
| US4-AC1 | T7 | Przypiąć dwa To Do i własną kartę. Czwarty priorytet dodać dopiero po odpięciu jednego. |
| US4-AC2 | T2, T3, T7–T9 | Na koncie bez Habitiki utworzyć kartę, przypiąć ją i uruchomić Pomodoro. |
| US4-AC3 | T2, T3, T7–T9 | Zakończyć fazę, potwierdzić zapis czasu i osobno ukończyć kartę. Powtórzyć ukończenie innej karty z planu i sprawdzić obie kolumny po odświeżeniu. |
| US4-AC4 | T2, T3, T7–T9 | Bez ustawionej kolumny sprawdzić wskazówkę w planie i panelu oraz uruchomić i zakończyć fazę pracy. |
| US4-AC5 | T2, T7–T9 | Ukończyć kartę i To Do z mieszanego planu oraz potwierdzić osobno stan tablicy i właściwego To Do w Habitice. |
