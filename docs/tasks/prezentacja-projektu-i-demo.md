# Task Manager — prezentacja projektu i demo: plan implementacji

- **Status planu:** zakończony lokalnie; odbiór publicznego wydania po D1.
- **Data:** 2026-11-24.
- **Źródło:** [refinement prezentacji projektu i demo](../refinements/prezentacja-projektu-i-demo.md), status **doprecyzowany**.
- **Stan wykonania:** etapy 1–10 zakończone lokalnie. [Raport końcowy](../implementations/prezentacja-projektu-i-demo/etapy-3-10.md) i [dowody kontroli](../implementations/prezentacja-projektu-i-demo/weryfikacja-koncowa.json). 346 testów przeglądarkowych +2 Node, pełne 100% pokrycia; check/lint/build/postbuild, samodzielne demo i pełne API E2E PASS. Initial 1,61 MB → 619,30 kB (−61,5%), zero ostrzeżeń CSS, budżety bez zmian. Etap 10: rundy **0/2**. Publikacja i publiczny podgląd pozostają zależnością D1 poza planem.

## Etapy dostarczania zmiany

Realizacja według wskazanego skilla `change-delivery`: jeden koder `gpt-6-luna`, reasoning `high`, w świeżym kontekście; po każdym etapie przegląd głównego agenta. **Korekta użytkownika z 2026-11-25: wykonać wszystkie etapy bez zatrzymywania się po kolejne akceptacje.** Ta instrukcja zastępuje etapową bramkę akceptacji skilla. Testy i progi projektu pozostają obowiązujące. T0 jest technicznym etapem wstępnym, bez zmiany widoków.

| Etap | Zadania | Rezultat i kryterium odbioru |
| --- | --- | --- |
| 1 | T0 | Ustalona przyczyna przerwania narzędzi lub konkretna blokada, udokumentowane środowisko i wyniki czterech kontroli. Pełne zaliczenie T0 wymaga ich powodzenia. |
| 2 | T1 | Po uzyskaniu sesji startem jest własna tablica, a wskazówka odpowiada pustemu stanowi; weryfikacja konta bez Habitiki. |
| 3 | T2, T3 | Publiczna, izolowana tablica demo ze szczegółami i operacjami lokalnymi; nawigacja zachowuje dane, odświeżenie je resetuje. |
| 4 | T4 | Interaktywna Habitica demo na wspólnych fikcyjnych danych, bez rzeczywistej integracji. |
| 5 | T5 | Działający zegar i cały cykl Pomodoro na zadaniach obu źródeł z lokalną historią. |
| 6 | T6 | Spójne statystyki i personalizacja; sesja z demo aktualizuje odpowiedni raport. |
| 7 | T7 | Wejścia z logowania i rejestracji oraz potwierdzony scenariusz samodzielnego demo i izolacji kont. |
| 8 | T8 | Case study dwóch scenariuszy ochrony karty z dowodami w kodzie i testach. |
| 9 | T9, T10 | Spójna nazwa, język, metadane, grafika i końcowy README; część odbioru live jawnie zależy od D1. |
| 10 | T11, T12 | Porównywalny pomiar produkcyjny przed/po, małe skuteczne optymalizacje i brak obecnych ostrzeżeń stylów bez podnoszenia budżetów. |

**Bieżący stan:** wykonano cały zakres lokalny na zlecenie użytkownika, bez kolejnych bramek akceptacji. Etap 5: runda 1/2; etap 6: runda 1/2; etap 10: 0/2. Demo i konto są odizolowane, pełne odświeżenie resetuje przykład. README, case study, marka i statyczne metadane są gotowe. [Pomiar przed/po](../implementations/prezentacja-projektu-i-demo/performance/raport.md) potwierdza redukcję zasobów; lokalne czasy renderowania pozostają zbliżone. Odbioru live po D1 nie zaliczono na podstawie testu lokalnego.

## Wymagania wejściowe

| Story | Wymagany rezultat |
| --- | --- |
| US1 | README opisuje problem, produkt, architekturę, decyzje techniczne i wkład autora; zawiera screenshot, demo, samodzielny start lokalny i poprawną instrukcję `npm run test:e2e`. |
| US2 | Po rejestracji z sesją i po każdym logowaniu, także Google i konta z Habitiką, startem jest `/my-tasks`. Wskazówka pojawia się przy pustej aktywnej tablicy, znika po dodaniu zadania i wraca po jej opróżnieniu. |
| US3 | Pełne interaktywne demo tablicy ze szczegółami, Habitiki, Pomodoro i statystyk działa bez konta, kluczy i prywatnego API. Wejście z logowania, rejestracji i README prowadzi od razu do tablicy. Nawigacja zachowuje zmiany; pełne odświeżenie resetuje dane, historię, ustawienia demo i sesję. |
| US4 | Krótkie case study wyjaśnia błąd zapisu i spóźnioną odpowiedź przenoszenia karty: problem, rozwiązanie, rzeczywisty kompromis oraz linki do kodu i testów. |
| US5 | Nazwa to Task Manager, język dokumentu to polski, a publiczny link ma podgląd z tytułem, opisem i grafiką. Habitica jest opcjonalna i symulowana w demo, moduł Notion pozostaje wyłączony. |
| US6 | Po przygotowaniu prezentacji: porównywalny pomiar produkcyjnego ładowania przed/po, z profilem mobilnym, oraz małe optymalizacje cięższych ekranów i stylów bez podnoszenia budżetów. |

Wkład autora potwierdzony w refinementcie obejmuje frontend, backend, UX/UI, testy i wdrożenie. Demo nie obejmuje osobnych ekranów pulpitu, planu dnia ani ustawień konta. Nie dodajemy strony powitalnej, trwałego zapisu demo, rzeczywistych integracji demo, włączenia Notion ani szerokiego refaktoringu. Dane demonstracyjne pozostają niezależne od odwiedzających i prawdziwych kont; wejście do demo nie wylogowuje użytkownika.

## Sprawdzony kontekst i wcześniejsze ustalenia

- **U1 — Indeks wniosków.** Podczas przygotowania planu w repozytorium nie było `docs/implementation-notes.md`; utworzono go przy zapisie pierwszego wniosku W1 w etapie 1. Wykorzystano aktualny kod, źródłowy refinement, [plan własnej tablicy](moje-zadania.md), [audyt portfolio](../audits/portfolio-2026-11-24/raport.md), [materiały wizualne](../portfolio/README.md), [dokumentację testów](../testing.md) i [wdrożenia](../deployment.md). Starsze plany są kontekstem istniejących rozwiązań; nie rozszerzają wymagań tej zmiany.
- **U2 — Wspólny cel nawigacji.** Przed T1 [konfiguracja modułów](../../src/app/config/app-modules.config.ts) wyznaczała start Habitiki. [Logowanie](../../src/app/pages/login/login.component.ts), [rejestracja](../../src/app/pages/registration/registration.component.ts), [Google](../../src/app/components/google-sign-in/google-sign-in.component.ts) i [routing](../../src/app/app.routes.ts) korzystają z `DEFAULT_APP_ROUTE`. W etapie 2 wspólny cel zmieniono na `my-tasks`, zachowując adres i flagę modułu Habitica.
- **U3 — Tablica już istnieje.** [MyTasksComponent](../../src/app/pages/my-tasks/my-tasks.component.ts) używa `MyTasksService`, `AuthService`, `DayPlanService` i `ProductivityService`, ma archiwum i ochronę `saveBeforeLeaving()`. [Szczegóły](../../src/app/pages/my-tasks/card-details/card-details.component.ts) mają Editor.js ładowany na żądanie, wersjonowany zapis i obrazy; [MyTasksService](../../src/app/services/my-tasks.service.ts) obejmuje też konfigurację pól, archiwizację i ukończenie karty. Nie ograniczać demo do samej zmiany tytułu.
- **U4 — Podgląd jest punktem wyjścia.** [Habitica preview](../../src/app/pages/habitica-tasks/habitica-preview.ts) ma lokalne przykłady i provider produktywności. Dane są obecnie mutowalnymi stałymi modułu; provider nie realizuje pełnego zegara i statystyk. Nie przenosić tego mechanizmu bez zapewnienia wspólnego stanu, izolacji i resetu.
- **U5 — Zależności statystyk i panelu.** [Statystyki](../../src/app/pages/statistics-page/statistics-page.component.ts) mają własny provider `StatisticsLayoutService`; [raport skupienia](../../src/app/components/focus-statistics/focus-statistics.component.ts) ma własny `FocusStatisticsService`. Ten drugi korzysta z HTTP i odświeża dane po `focusSaved$`. [FocusPanelComponent](../../src/app/components/focus-panel/focus-panel.component.ts) sprawdza stan zadania przez usługi tablicy i Habitiki. Sam provider na poziomie trasy nie przesłoni providerów komponentów.
- **U6 — Konto i transport.** [AuthService](../../src/app/services/auth.service.ts) odczytuje token z pamięci przeglądarki. [UserService](../../src/app/services/user.service.ts), usługi historii i statystyk oraz tablicy wykonują HTTP. Demo wymaga izolacji także tych pośrednich zależności; atrap sesji nie zapisujemy jako sesji prawdziwego użytkownika.
- **U7 — Materiały i hosting.** [index.html](../../src/index.html) ma starą nazwę i `lang="en"`. [angular.json](../../angular.json) publikuje ograniczony zestaw assetów; grafika udostępniania musi trafić do artefaktu. Aplikacja jest statyczna, a [Vercel](../../vercel.json) ma regułę SPA. Metadane dla robota nie mogą zależeć wyłącznie od wykonania JavaScriptu.
- **U8 — Rozmiar to punkt odniesienia.** Audyt zapisał initial 1,60 MB surowo / 373,95 kB transferu oraz ostrzeżenia stylów dashboard i statistics. Te dane nie zastępują nowego pomiaru. Obecny routing importuje statystyki, pulpit, ustawienia i Habitikę bezpośrednio; tablica jest już lazy. [appConfig](../../src/app/app.config.ts) globalnie rejestruje także Chart.js, a statystyki używają ApexCharts; zasadność zmiany należy sprawdzić w grafie zależności.
- **U9 — Aktualna przeszkoda walidacji.** W poprzednim kroku `check` i `lint` przeszły, a `build` i `test:coverage` wielokrotnie zakończyły się błędem `malloc: pointer being freed was not allocated` procesu Node 22.13.1. Ponowienie buildu z jednym workerem nie pomogło. Przyczyna nie została ustalona; nie traktować tego jako stwierdzonego błędu kodu aplikacji.

## Proponowane wybory techniczne

Poniższe A1–A5 są odwracalnymi wyborami wykonawczymi, nie dodatkowymi uzgodnieniami produktowymi. Można je zastąpić równoważnym rozwiązaniem spełniającym kryteria.

- **A1 — Adres i układ demo.** Publiczne drzewo `/demo` z domyślną tablicą i podrzędnymi ekranami Habitiki oraz statystyk. Panel Pomodoro współdzielony w obrębie demo. Oddzielny kontekst usług i nawigacja ograniczona do ustalonego zakresu; ponownie wykorzystujemy komponenty, tokeny i wzorce projektu.
- **A2 — Stan i adaptery.** Jeden stan w pamięci na czas działania demo, ponad jego ekranami. Adaptery istniejących kontraktów usług oraz kontekst sesji demo są ograniczone do demo. Bez zapisywania fikcyjnego tokena do `localStorage` lub `sessionStorage`, podmiany globalnej konfiguracji API ani wysyłania żądań demonstracyjnych do prawdziwego API. Uwzględnić provider komponentu przez mały punkt rozszerzenia, nie przez globalne nadpisanie zachowania konta.
- **A3 — Przykłady.** Fabryka świeżych danych z poprawnymi identyfikatorami zgodnymi z modelami. Daty przykładów odnoszą się do bieżącego okresu w `Europe/Warsaw`, aby raport nie stawał się pusty po zmianie tygodnia. Pliki obrazów dodanych do demo przechowywane wyłącznie w pamięci; tymczasowe adresy zwalniane po zakończeniu użycia. Nie dodajemy zapisu demo na serwerze.
- **A4 — Materiały publiczne.** Reużyć odpowiedni screenshot z `docs/portfolio/screenshots/`; case study zapisać obok materiałów portfolio. Punktem wyjścia dla publicznego adresu jest domena z `docs/deployment.md`; potwierdzić docelowy URL przy przygotowaniu materiałów. Podstawowe metadane i grafika dostępne w statycznym artefakcie. Nazw katalogu projektu i pakietu npm nie trzeba zmieniać, aby spełnić wymagania marki widocznej dla odbiorcy.
- **A5 — Pomiar.** Lokalnie serwowany produkcyjny artefakt, ta sama wersja przeglądarki i narzędzia, stałe profile desktop/mobilny oraz zimny cache. Zapisać rozmiary initial/chunków, zasoby i żądania sieciowe oraz FCP/LCP/CLS i czas wejścia w interakcję dostępną w wybranym narzędziu. Dla zmiennych czasowych użyć co najmniej trzech prób i mediany. Bez nowej usługi pomiarowej lub docelowego progu Lighthouse.

## Wspólne warunki odbioru

- Każde zadanie zmieniające zachowanie zawiera własne testy jednostkowe: 100% linii, instrukcji, funkcji i gałęzi zmienionego/dodanego kodu. Obejmuje też adaptery i pliki źródłowe nieimportowane w testach. HTTP i usługi zewnętrzne są izolowane w unit testach. Nie obniżać progów, nie dodawać ignorowania ani wyłączać kodu z pomiaru.
- Obowiązkowe kontrole przed zakończeniem pracy: `npm run check`, `npm run lint`, `npm run test:coverage`, `npm run build` z istniejącym `postbuild`. T0 zapewnia środowisko; każda późniejsza zmiana przechodzi adekwatne testy i końcowe kontrole.
- Pełne E2E produktu używa pełnego API i izolowanej MongoDB zgodnie z `docs/testing.md`. Osobne sprawdzenie demo bez backendu służy jego samodzielności i nie zastępuje pełnego E2E.
- Zmiany UI sprawdzić na komputerze i w mobilnym widoku oraz klawiaturą, używając istniejących komponentów i zachowując ochronę edytowanych kart.
- Przy zadaniach dzielących kryterium źródłowe pojedynczy fragment nie zamyka całego kryterium. Odbiór wspólnego scenariusza wskazano w tabeli pokrycia i T7.

## Zadania do implementacji

### T0 — Przywrócić możliwość wykonania kontroli projektu

**Cel i zakres.** Zdiagnozować U9 i uzyskać wiarygodny wynik bazowy wymaganych kontroli bez zmiany funkcji produktu. Warunek techniczny wszystkich stories, zwłaszcza US6-AC1–US6-AC3.

**Założenia i miejsca.** Korzystać z Node 22 wymaganego przez `package.json` i instrukcji `docs/testing.md`. Zapisać wersje, minimalne polecenie odtwarzające i log. Najpierw rozróżnić błąd narzędzi, zależności natywnych i środowiska; nie zakładać przyczyny. Zmiana środowiska lub odtworzenie zależności ma zachować lockfile i zakres projektu, chyba że diagnoza uzasadni konkretną poprawkę.

**Kryteria zadania.** Cztery wymagane polecenia wykonują się do końca w udokumentowanym środowisku. Wynik bazowy i istniejące ostrzeżenia są zapisane; brak zielonego wyniku lub przerwany proces pozostaje blokadą walidacji, nie zaliczonym testem. Progi i budżety pozostają bez zmian.

**Zależności i blokady.** Brak poprzedników. Obecnie blokuje wiarygodne końcowe kontrole i pomiar T11, ale nie opracowanie kodu ani niezależnych materiałów.

**Weryfikacja.** Uruchomić cztery polecenia; przy poprawce narzędzi wykonać ich odpowiednie testy. Nie aktualizować ogólnie stosu ani zależności bez wyniku diagnozy.

### T1 — Ustawić tablicę jako start konta i dopasować pusty stan

**Cel i zakres.** US2-AC1–US2-AC4. Zmienić wspólny domyślny cel aplikacji, dopracować wskazówkę przy braku aktywnych kart i potwierdzić pracę konta bez Habitiki.

**Założenia i miejsca.** U2–U3; `app-modules.config.ts`, `app.routes.ts`, logowanie, rejestracja, Google i `my-tasks.component.*`. Wskazówka wynika ze stanu tablicy; bez flagi trwałego odrzucenia i bez onboardingu. Nie zmieniać adresu własnego modułu Habitica ani wyłączenia Notion.

**Kryteria zadania.**

1. Po rejestracji z sesją, logowaniu hasłem/Google i wejściu zalogowanej osoby pod domyślny adres celem jest `/my-tasks`, niezależnie od konfiguracji Habitiki. Bezpośrednie wejścia na pozostałe dostępne ekrany nadal działają.
2. Brak kolumn wskazuje dodanie kolumny, puste kolumny wskazują dodanie zadania. Po pierwszej aktywnej karcie wskazówka znika, po opróżnieniu wraca; archiwum zachowuje własny pusty stan. Stan ładowania lub błąd nie udaje pustej tablicy.
3. Konto bez Habitiki tworzy kolumnę i kartę, zapisuje szczegóły i odczytuje je ponownie bez konfiguracji integracji.

**Zależności.** Brak poprzedników funkcjonalnych; T0 do pełnego odbioru.

**Weryfikacja.** Unit testy routingów, konfiguracji, wszystkich metod uzyskania sesji i wariantów pustej tablicy. Uzupełnić pełne E2E nowego konta i powracającego konta; API i MongoDB izolowane. Google w unit testach z podstawioną usługą; pełny harness nie udaje rzeczywistego OAuth.

### T2 — Zbudować izolowany kontekst i nawigację demo

**Cel i zakres.** Wspólna podstawa US3-AC1–US3-AC3 i US3-AC6–US3-AC8; umożliwia US1-AC3. Utworzyć publiczne drzewo demo, fabrykę danych, jeden stan oraz połączenie z istniejącymi komponentami zgodnie z A1–A3.

**Założenia i miejsca.** U3–U7. Nowe pliki demo są propozycją organizacji, nie istniejącym modułem. Zinwentaryzować wymagane zależności komponentów: konto, tablica, produktywność, plan dnia używany pośrednio, historia, układ i raporty. Zapewnić punkty podmiany providerów lokalnych w komponentach; nie modyfikować zachowania usług rzeczywistego konta. Nawigacja i linki wewnętrzne muszą uwzględniać prefiks demo.

**Kryteria zadania.**

1. Bez sesji można bezpośrednio otworzyć i odświeżyć adres demo; startem jest przykładowa tablica. Stan ma jedno źródło współdzielone przez podstrony.
2. Informacja o przykładach i resecie jest widoczna. Nawigacja obejmuje ustalone ekrany, a linki z komponentów nie wyprowadzają niejawnie na ekrany konta lub poza zakres.
3. Demo nie odczytuje prywatnych danych jako swoich, nie zapisuje fikcyjnej sesji w pamięci przeglądarki i nie wylogowuje prawdziwego konta. Jego adaptery nie wykonują HTTP do API.
4. Nawigacja wewnętrzna zachowuje stan; nowy pełny odczyt strony tworzy świeże dane. Dwie niezależne przeglądarki mają oddzielne egzemplarze danych.

**Zależności.** Brak poprzedników funkcjonalnych. T3–T6 uzupełniają konkretne operacje; całość AC3 i AC8 sprawdza T7.

**Weryfikacja.** Unit testy zakresów providerów, fabryki i cyklu życia stanu, routingu i nawigacji; asercje braku żądań HTTP oraz zmian rzeczywistego storage. Próba przejść między ekranami z istniejącą sesją i bez niej.

### T3 — Udostępnić interaktywną tablicę i komplet szczegółów w demo

**Cel i zakres.** US3-AC3, część US3-AC6–US3-AC8. Adapter `MyTasksService` i powiązanych operacji przechowuje dane w T2, a istniejące widoki realizują prezentowane akcje bez backendu.

**Założenia i miejsca.** U3; komponenty tablicy, archiwum, pól i szczegółów, adapter edytora oraz model z `my-tasks.service.ts`. Objąć widoczne operacje: kolumny, karty, przenoszenie, ukończenie, archiwizacja/przywracanie, pola i konfiguracja, automatyczny zapis bloków oraz obrazy. Link do osobnego planu dnia jest poza zakresem ekranu demo; akcje pól i Pomodoro używane wewnątrz tablicy pozostają obsługiwane. Nie ukrywać podstawowych funkcji tablicy jako skrótu implementacyjnego.

**Kryteria zadania.**

1. Da się utworzyć kolumnę i kartę, zmienić kolejność kolumn, przenieść kartę, otworzyć szczegóły i zachować edytowany tytuł, bloki oraz pola po zamknięciu panelu i powrocie z innej podstrony demo.
2. Prezentowane funkcje archiwum, konfiguracji pól i ukończenia pracują na tym samym stanie. Obrazy z pliku/schowka są lokalne i wracają z treścią karty podczas bieżącego demo.
3. Walidacja i widoczne stany zapisu odpowiadają działaniu istniejącego interfejsu. Pozostaje ochrona edycji i `saveBeforeLeaving()`; spóźniony wynik nie cofa nowszej treści.
4. Odświeżenie przywraca przykładową tablicę i usuwa lokalne edycje oraz dodane obrazy. Tymczasowe zasoby są zwalniane zgodnie z cyklem życia.

**Zależności.** T2. Uruchamianie sesji domyka T5, a pełne współdziałanie T7.

**Weryfikacja.** Unit testy adaptera i zmienionych komponentów, w tym granice walidacji, wersje, obrazy i czyszczenie zasobów. Scenariusz tablicy i edytora w przeglądarce bez API, desktop i telefon; istniejące testy ochrony treści nadal przechodzą.

### T4 — Połączyć ekran Habitiki ze wspólnymi danymi demo

**Cel i zakres.** US3-AC4, część US3-AC6–US3-AC8 i US5-AC3. Rozwinąć istniejący podgląd i jego lokalne operacje zamiast tworzyć odrębny, uproszczony ekran.

**Założenia i miejsca.** U4; `habitica-preview.ts`, `HabiticaTasksComponent`, `HabticiaTasksService`, komponenty szczegółów i tworzenia To Do oraz ich preferencje. Usunąć zależność przykładów od stałych mutowanych na poziomie modułu. Funkcje wykraczające poza ustalone ekrany oznaczyć lub pominąć zgodnie z refinementem; inwentaryzacja akcji zapobiega przypadkowemu wyjściu do prawdziwych tras.

**Kryteria zadania.**

1. Fikcyjne To Do/Daily i ich szczegóły otwierają się bez integracji; filtry, preferencje i prezentowane akcje, w tym tworzenie To Do, ukończenie, ponowne otwarcie oraz zmiana trudności, działają na danych demo.
2. Zmiany są widoczne po przejściu między ekranami; pełne odświeżenie odtwarza przykłady i preferencje. Operacje nie łączą się z usługą Habitica ani prywatnym API.
3. Opis wyjaśnia symulację Habitiki i wyłączenie Notion. Gotowe zadania można przekazać do sesji Pomodoro z T5.

**Zależności.** T2; T5 i T6 odbierają zmiany z tego samego stanu.

**Weryfikacja.** Unit testy adaptera, preferencji i emitowanych zmian oraz przejście istniejących formularzy na przykładach. Sprawdzić odświeżanie list i brak żądań zewnętrznych dla wszystkich prezentowanych akcji.

### T5 — Uruchomić rzeczywisty zegar Pomodoro i lokalną historię sesji

**Cel i zakres.** US3-AC5 oraz część US3-AC6–US3-AC8. Zaimplementować w demo ten sam przepływ sesji co w aplikacji, z lokalnym potwierdzaniem operacji i zapisem historii w T2.

**Założenia i miejsca.** U5; `FocusPanelComponent`, `ProductivityService`, model produktywności. Źródłem reguł czasu jest istniejący backend: `services/focus-clock.ts`, `services/focus-service.ts` i testy w repo `task-manager-notion`; dostęp do tych źródeł służy implementacji zgodności, ale runtime demo ich nie wymaga. Przed kodowaniem utrwalić w testach reguły końca fazy, zakończenia przed czasem, anulowania, przerw i zaliczania czasu.

**Kryteria zadania.**

1. Dla własnej karty i obsługiwanego zadania Habitica można uruchomić pracę; czas maleje, pauza zatrzymuje naliczanie, wznowienie je kontynuuje, a zakończenie i anulowanie dają właściwy stan.
2. Upływ planowanego czasu kończy fazę; przejścia praca/przerwa i ustawienia długości odpowiadają istniejącym regułom. Pauzy i przerwy nie są zaliczane jako czas pracy, a powtórzona obsługa końca nie dubluje historii.
3. Panel zachowuje stan podczas przejść po demo, a zakończenie zgłasza zmianę do statystyk. Ukończenie zadania po sesji aktualizuje odpowiednie fikcyjne źródło oddzielnie od zapisu czasu.
4. Odświeżenie usuwa lokalną sesję i dopisaną historię. Nie zmienia aktywnej sesji konta użytkownika.

**Zależności.** T2–T4; przed T6 ustalić kształt lokalnej historii i zdarzenie odświeżania.

**Weryfikacja.** Unit testy z kontrolowanym zegarem: pauza, wznowienie, wcześniejsze zakończenie, wygaśnięcie, anulowanie, powtórzenie akcji i zmiana dnia. W przeglądarce sprawdzić także powrót z innego ekranu i karty przeglądarki; bez dodawania użytkownikowi sztucznego przyspieszania czasu.

### T6 — Zasilić statystyki i personalizację danymi demo

**Cel i zakres.** Statystyczna część US3-AC5, US3-AC6 i US3-AC8. Wyświetlić początkową historię i aktualizacje po akcjach Habitiki i Pomodoro w istniejącym ekranie statystyk.

**Założenia i miejsca.** U5–U6; `StatisticsPageComponent`, `StatisticsLayoutService`, `FocusStatisticsComponent`, `FocusStatisticsService`, `HabiticaHistoryService`, `UserService`. Podmiana obejmuje również usługi tworzone na poziomie komponentów. Katalog nie włącza Notion. Układ i filtry zmieniają tylko stan demo; komunikaty nie obiecują zapisu na koncie.

**Kryteria zadania.**

1. Podsumowania, trend, kalendarz oraz raport skupienia pokazują spójne przykłady dla wybranego okresu. Filtry, zmiana okresu i drill-down zadania działają na tych samych danych.
2. Zakończona kwalifikująca się sesja z T5 pojawia się jeden raz w odpowiednim dniu, raporcie i szczegółach zadania; pauzy, anulowane sesje i przerwy są traktowane zgodnie z regułami aplikacji. Zmiany Habitiki aktualizują właściwe podsumowania i historię.
3. Personalizacja widocznych kafelków, ich kolejności oraz zapis/anulowanie/przywrócenie układu działa lokalnie. Nawigacja zachowuje wynik, pełne odświeżenie przywraca przykład.
4. Żaden odczyt, zapis układu lub odświeżenie raportu nie wymaga sesji konta ani HTTP do API.

**Zależności.** T2, T4 i T5. Prace nad adapterami i widokiem mogą ruszyć po ustaleniu kontraktów T2/T5; pełny odbiór wymaga T5.

**Weryfikacja.** Unit testy agregacji i providerów, odświeżania po zdarzeniach, tygodnia/dnia `Europe/Warsaw`, filtrów i personalizacji. Wspólny scenariusz zadanie → Pomodoro → statystyki w T7.

### T7 — Udostępnić wejścia do demo i potwierdzić jego samodzielność

**Cel i zakres.** US3-AC1–US3-AC8 po połączeniu T2–T6 oraz wykonawcza część US1-AC3. Dodać „Zobacz demo” na logowaniu i rejestracji oraz sprawdzić kompletny wariant bez backendu.

**Założenia i miejsca.** Istniejące komponenty logowania/rejestracji, konfiguracja uruchomienia, routing i środowisko statycznego artefaktu. Zachować proste `npm ci` i udokumentowane uruchomienie demo; dodatkowy skrypt tylko jeśli potrzebny. Nowa zależność od prywatnego repo przy instalacji lub uruchomieniu demo jest niedopuszczalna.

**Kryteria zadania.**

1. Oba przyciski otwierają przykładową tablicę bez strony powitalnej. Bezpośrednie odświeżenie demo i jego ekranów działa także na produkcyjnym artefakcie SPA.
2. W czystej publicznej kopii frontendu, bez plików prywatnych i z niedostępnym API, da się dodać/edytować/przenieść kartę, wykonać akcję Habitiki, uruchomić i zakończyć Pomodoro oraz zobaczyć wynik w statystykach. Nawigacja zachowuje dane, odświeżenie resetuje cały przykład.
3. Rejestr sieci potwierdza brak wywołań API/realnych integracji demo, w tym z providerów komponentów i akcji po zakończeniu sesji. Nie wymaga to blokowania zwykłych statycznych assetów.
4. Dwie niezależne sesje przeglądarki mają osobne dane demo. Z istniejącą sesją prawdziwego konta wejście i praca w demo nie zmienia storage ani danych konta; po powrocie sesja nadal działa.
5. Dowody odbioru zapisują wersję źródeł, polecenia i wynik scenariusza, w tym próbkę mobilną. Pełne E2E produktu z T1 nadal działa na API i izolowanej MongoDB.

**Zależności.** T0, T2–T6; T1 do łącznego odbioru pełnego produktu.

**Weryfikacja.** Unit testy CTA i routingu. Odrębny scenariusz przeglądarkowy demo ze sprawdzaniem sieci oraz pełne E2E produktu, nie zastępowane atrapą API. Weryfikacja sesji konta w izolowanym środowisku testowym; żadne dane produkcyjne nie są potrzebne.

### T8 — Napisać case study ochrony edytowanej karty

**Cel i zakres.** US4-AC1–US4-AC2 oraz merytoryczne wsparcie US1-AC2. Krótki samodzielny materiał z problemem, rozwiązaniem, kompromisem i odnośnikami do aktualnego kodu oraz testów.

**Założenia i miejsca.** A4, `my-tasks.component.ts`, `card-details.component.ts`, `my-tasks.component.spec.ts` i `card-persistence.spec.ts`. Przed opisem prześledzić istniejące mechanizmy potwierdzenia edycji, blokowania wyjścia i nakładania odpowiedzi przeniesienia; nie przypisywać im ogólnej gwarancji rozwiązywania wszystkich konfliktów.

**Kryteria zadania.** Tekst przedstawia osobno odrzucony zapis z zachowanym szkicem/panelem i spóźnioną odpowiedź przeniesienia ze starszym tytułem. Wyjaśnia faktyczną ochronę oraz konkretny koszt lub ograniczenie wynikające z kodu. Każdy scenariusz ma trafny link do implementacji i testu, a materiał nadaje się do podlinkowania z README.

**Zależności.** Brak poprzedników funkcjonalnych. T0 do ponownego wykonania wskazanych testów.

**Weryfikacja.** Porównać każde twierdzenie z kodem i testem, sprawdzić odnośniki. Wykonać istniejące testy obu scenariuszy; dla samego tekstu nie tworzyć testów jednostkowych pozorujących implementację.

### T9 — Ujednolicić markę, język i statyczny podgląd linku

**Cel i zakres.** US5-AC1–US5-AC3, wizualna część US1-AC1. Ustawić nazwę Task Manager, `lang="pl"`, metadane tytułu/opisu i grafikę udostępniania. Opisać realny zakres integracji.

**Założenia i miejsca.** U7, A4; `index.html`, istniejące materiały marki i widoczne podpisy nawigacji, `angular.json` oraz artefakt statyczny. Grafika ze sprawdzonych materiałów z fikcyjnymi danymi. Metadane pod docelowy publiczny URL, z dostępnym adresem obrazu, możliwe do odczytania bez uruchamiania aplikacji.

**Kryteria zadania.**

1. Tytuł HTML, materiały podglądu i widoczna nazwa produktu używają Task Manager, a dokument ma `lang="pl"`. Repozytoryjne nazwy techniczne mogą pozostać.
2. Surowy HTML produkcyjnego artefaktu zawiera właściwy tytuł, opis i metadane udostępniania; wskazana grafika istnieje w opublikowanym zestawie plików. Robot nie otrzymuje strony logowania zamiast obrazu.
3. Publiczne opisy mówią o opcjonalnej konfiguracji prawdziwej Habitiki, jej symulacji w demo i wyłączonym Notion.
4. Po udostępnieniu docelowego wydania podgląd jego URL zostaje sprawdzony narzędziem podglądu udostępniania. Wynik lokalnego odczytu metadanych nie jest zaliczeniem tej części US5-AC2.

**Zależności.** Brak poprzedników dla assetów i HTML. T2 ustala docelowy link demo; odbiór live zależy od D1 opisanego poniżej, poza czynnością publikacji w tym planie.

**Weryfikacja.** Odczyt HTML bez JS, kontrola plików artefaktu i adresów grafiki, przegląd materiałów na fikcyjnych danych. Testy jednostkowe tylko dla ewentualnie dodanej logiki metadanych; następnie weryfikacja docelowego publicznego podglądu po D1.

### T10 — Zastąpić szablon README wizytówką projektu

**Cel i zakres.** US1-AC1–US1-AC4 i dokumentacyjna część US5-AC1–US5-AC3. Złożyć końcowy opis produktu i uruchomienia na podstawie rzeczywiście dostarczonego demo oraz materiałów.

**Założenia i miejsca.** `README.md`, `docs/testing.md`, `docs/deployment.md`, screenshoty portfolio i materiał T8. W README: problem i główne możliwości, screenshot, bezpośredni link do demo, autorstwo frontend/backend/UX/UI/testy/wdrożenie, architektura i wybrane decyzje. Wyraźnie rozdzielić samodzielne demo, pełną aplikację i pełne E2E z prywatnym backendem.

**Kryteria zadania.**

1. Czytelnik z początku README rozumie produkt i może otworzyć screenshot oraz demo; link do case study prowadzi do T8. Opis nie reklamuje Notion jako dostępnej funkcji i wyjaśnia rolę Habitiki.
2. Instrukcja samodzielnego demo zawiera sprawdzone wymagania i polecenia od czystego klonu do otwarcia adresu, bez konta, sekretów i prywatnego backendu. Jest zgodna z wynikiem T7.
3. Instrukcja testów wskazuje `npm run test:e2e`, wymaganie API i izolowanej MongoDB oraz `docs/testing.md`. Usunięto zalecenie `ng e2e` i nieaktualny opis szablonu.
4. Opis architektury i decyzji odpowiada aktualnemu kodowi, zakres autorstwa jest zgodny z ustaleniem, a twierdzenia o testach i wydajności mają źródła. Nie deklarować wyniku planowanych optymalizacji jako osiągniętego.

**Zależności.** T7–T9 do finalizacji; szkielet tekstu może powstać wcześniej. Publiczne działanie linku demo zależy od D1.

**Weryfikacja.** Wykonać polecenia z README w publicznej kopii bez backendu, sprawdzić obraz, odnośniki lokalne i po D1 link publiczny. Kontrola redakcyjna względem kodu, wyników testów i źródłowego refinementu.

### T11 — Zapisać produkcyjny pomiar bazowy i wybrać małe optymalizacje

**Cel i zakres.** US6-AC1 oraz diagnostyczna część US6-AC2. Po przygotowaniu prezentacji zebrać powtarzalny punkt odniesienia i wybrać konkretne zmiany dla T12.

**Założenia i miejsca.** U8, A5; produkcyjny build, routing, globalni providerzy wykresów i style dashboard/statistics. Kontrolowane dane konta w pełnym środowisku dla tablicy; demo bez prywatnego API. Zachować ten sam zestaw danych i warunki w pomiarze końcowym.

**Kryteria zadania.** Raport zapisuje SHA/stan źródeł, konfigurację, profile, cache, narzędzia, próbki i mediany, rozmiary initial/chunków oraz metryki ładowania wejścia do aplikacji i demo. Wskazuje, które ciężkie ekrany lub biblioteki trafiają do początkowych zasobów i źródła obu ostrzeżeń stylów. Kończy się krótkim wyborem małych zmian wraz z oczekiwanym efektem i sposobem sprawdzenia; nie zakłada, że dwa pakiety wykresów automatycznie oznaczają możliwość usunięcia jednego.

**Zależności.** T0 oraz T1–T10 zakończone lokalnie. D1 nie jest konieczne dla pomiaru lokalnego produkcyjnego artefaktu. Nie porównywać z innym zakresem funkcji sprzed demo.

**Weryfikacja.** Odtworzyć procedurę pomiarową i sprawdzić pokrycie obu wejść i profilu mobilnego. Raport ma zachować wartości bazowe do T12; pomiar nie zmienia kodu aplikacji.

### T12 — Zoptymalizować ładowanie i style oraz porównać wynik

**Cel i zakres.** US6-AC1–US6-AC3. Wdrożyć wybrane w T11 niewielkie zmiany, usunąć obecne ostrzeżenia stylów i dopisać porównanie do tego samego raportu.

**Założenia i miejsca.** Routing produkcyjny i demo, ewentualne zakresy providerów bibliotek wskazane pomiarem, style dashboard/statistics i rzeczywiście współdzielone style. Tablica już jest lazy; nie zaliczać jej obecnego rozwiązania jako nowej optymalizacji. Dzielenie stylów nie może jedynie przenieść zbędnego CSS do globalnego bundla w celu ukrycia ostrzeżenia.

**Kryteria zadania.**

1. Wybrane cięższe ekrany lub zbędne zasoby nie ładują się przy wejściu, gdy nie są potrzebne. Ich bezpośrednie otwarcie, powrót nawigacją i ścieżki demo nadal działają.
2. Build nie zgłasza obecnych ostrzeżeń dashboard/statistics; nie podniesiono budżetów. Widoki zachowują wygląd i zachowanie na desktopie i telefonie.
3. Ten sam pomiar co w T11 pokazuje ograniczenie początkowych zasobów lub poprawę mierzonego ładowania. Raport podaje wyniki przed/po, zakres zmiany i ograniczenia pomiaru. Brak efektu wymaga korekty lub odrzucenia nieskutecznej optymalizacji, nie deklaracji sukcesu.
4. Cztery obowiązkowe kontrole oraz adekwatne scenariusze produktu i samodzielnego demo przechodzą. Materiały README/case study pozostają zgodne z końcowym kodem; uaktualnić odniesienia, jeśli optymalizacja je zmieniła.

**Zależności.** T11.

**Weryfikacja.** Unit testy zmienionych loaderów, providerów i logiki, kontrola chunków i sieci, porównanie kadrów UI, powtórzenie pomiaru A5 i końcowe kontrole. Nie dodawać testów sprawdzających samą literalną treść CSS.

## Kolejność i zależności

| Etap | Kolejność i prace niezależne |
| --- | --- |
| Warunki pracy | T0 od początku; równolegle można przygotowywać T1, T2, T8 i materiały T9. Bez wyniku T0 nie zamykamy wymaganych kontroli. |
| Demo | Po T2 można wykonywać T3 i T4 niezależnie. T5 korzysta z obu źródeł zadań. T6 można przygotować po ustaleniu kontraktów T2/T5, ale odbiór wymaga T4/T5. |
| Prezentacja | T7 łączy T2–T6 i weryfikuje gotowe demo; T9 finalizuje link po T2. T10 finalizuje README po T7–T9. T8 jest niezależne od implementacji demo. |
| Wydajność | Po lokalnym ukończeniu T1–T10: T11 → T12. Ten sam zakres funkcjonalny, dane i metoda przed/po. |
| Odbiór live | Po dostarczeniu nowego wydania D1: publiczny link README i podgląd udostępniania z T9/T10. Sama publikacja jest poza zakresem tej dekompozycji. |

Graf twardych zależności funkcjonalnych: T2 → T3/T4 → T5 → T6 → T7; T4 również bezpośrednio → T6; T8/T9/T7 → T10; T1–T10 → T11 → T12. T0 jest warunkiem końcowej walidacji. Kolejność nie zawiera cyklu; nie wymaga wdrożenia przed lokalnym pomiarem.

## Pokrycie kryteriów źródłowych

| Kryterium | Odpowiedzialne zadania | Odbiór całego kryterium |
| --- | --- | --- |
| US1-AC1 | T7, T9, T10 | README zawiera wymagane sekcje, obraz i działający publiczny link demo; link live po D1. |
| US1-AC2 | T8, T10 | Porównać autorstwo i twierdzenia techniczne ze źródłami, kodem i testami. |
| US1-AC3 | T2–T7, T10 | Czysta publiczna kopia: polecenia README uruchamiają demo bez backendu i kluczy. |
| US1-AC4 | T10 | Instrukcja `npm run test:e2e`, warunki API/MongoDB i poprawne odesłanie do testów. |
| US2-AC1 | T1 | Rejestracja z sesją kończy się własną tablicą, bez otwarcia nieskonfigurowanej Habitiki. |
| US2-AC2 | T1 | Logowanie hasłem/Google i domyślne wejście, z Habitiką i bez: tablica. |
| US2-AC3 | T1 | Brak kolumn → puste kolumny → pierwsza karta → opróżnienie; właściwa wskazówka i odrębne archiwum. |
| US2-AC4 | T1 | Pełne API i izolowana baza: utworzyć i ponownie odczytać szczegóły własnej karty bez Habitiki. |
| US3-AC1 | T2, T7, T10 | Oba CTA i link README otwierają demo tablicy bez strony powitalnej. |
| US3-AC2 | T2–T7 | Bez API otworzyć/odświeżyć bezpośredni adres i przejść wszystkie obszary demo. |
| US3-AC3 | T2, T3, T7 | Dodać, edytować i przenieść kartę; po nawigacji dane pozostają; sprawdzić pozostałe widoczne akcje. |
| US3-AC4 | T4, T7 | Operacje Habitiki działają lokalnie; rejestr sieci bez rzeczywistej integracji. |
| US3-AC5 | T3–T7 | Zadanie → odliczanie/pauza/wznowienie/zakończenie → właściwy wynik statystyk; osobno anulowanie. |
| US3-AC6 | T2–T7 | Zmienić dane, układ i sesję; nawigacja zachowuje wszystko, pełne odświeżenie przywraca przykład. |
| US3-AC7 | T2, T7 | Dwa konteksty przeglądarki i istniejąca sesja konta: izolacja danych i brak wylogowania. |
| US3-AC8 | T2–T7 | Przejść wszystkie prezentowane akcje, również lokalnych providerów raportów, bez żądań API i martwych linków. |
| US4-AC1 | T8, T10 | Z README otworzyć case study z problemem, rozwiązaniem, kompromisem i właściwymi linkami. |
| US4-AC2 | T8 | Oba opisane scenariusze mają trafne dowody w implementacji i testach. |
| US5-AC1 | T9, T10 | Task Manager w README/HTML/podglądzie i `lang="pl"` w dokumencie. |
| US5-AC2 | T9 | Kontrola statycznych metadanych i grafiki oraz rzeczywisty podgląd docelowego URL po D1. |
| US5-AC3 | T4, T9, T10 | README i demo opisują opcjonalną Habitikę, jej symulację i wyłączone Notion. |
| US6-AC1 | T0, T11, T12 | Porównać raport przed/po przy tej samej metodzie i warunkach, aplikacja/demo i profil mobilny. |
| US6-AC2 | T11, T12 | Raport grafu ładowania i wykazany efekt wybranej małej optymalizacji. |
| US6-AC3 | T12 | Build bez obu obecnych ostrzeżeń, niezmienione budżety, brak regresji wyglądu/nawigacji/działania. |

## Ryzyka i warunki zewnętrzne

- **R1 — Narzędzia urywają build.** U9 pozostaje odtwarzalne w sandboxie. W T0 wszystkie kontrole przeszły, build i coverage poza sandboxem; sposób wykonania i granice diagnozy zapisano w W1. Nie ustalono dokładnego wyzwalacza allocatora ani nie naprawiono sandboxu. Ograniczenie wykonania należy zachować w dalszej walidacji, zamiast zaliczać przerwany proces jako test.
- **R2 — Nieszczelne zależności demo.** Provider komponentu, link absolutny lub wywołanie po zakończeniu sesji może ominąć podmianę trasy. T2 określa kontrakty i zakresy, T3–T6 obsługują wszystkie widoczne operacje, T7 sprawdza sieć i sesję po złożeniu całości.
- **R3 — Rozbieżność naliczania czasu.** Runtime demo nie może importować prywatnego backendu. T5 przenosi jedynie potrzebne reguły do samodzielnego rozwiązania i testuje zgodność na przykładach; T6 sprawdza agregacje, granice dni i brak duplikacji.
- **R4 — Bezpodstawna deklaracja przyspieszenia.** Wartości z audytu nie są baseline'em dla rozszerzonego demo. T11 mierzy stan po prezentacji, T12 porównuje ten sam zakres i odrzuca nieskuteczne zmiany. Dalsze większe prace pozostają poza zakresem.
- **D1 — Dostępność nowego publicznego wydania.** Lokalny kod i artefakt nie udowadniają działającego publicznego demo ani podglądu platformy. Publikacja nie jest zlecona w tym planie. Do czasu dostarczenia nowego wydania części live US1-AC1, US3-AC1 przez publiczny README oraz US5-AC2 pozostają do odbioru. Można zakończyć ich przygotowanie lokalne, ale nie oznaczać tych kryteriów w całości jako spełnionych.
- **D2 — Źródła reguł czasu.** Aktualny checkout backendu jest dostępny w tym środowisku do przygotowania T5. Przekazując zadanie wykonawcy bez dostępu do niego, dołączyć opis reguł i przypadki testowe w publicznej dokumentacji implementacji; lokalne uruchomienie demo nie otrzymuje tej zależności.

Nie pozostały pytania produktowe wymagające kolejnej rundy refinementu. O wyborach A1–A5 decyduje wykonawca w granicach kryteriów; wykryta sprzeczność z nimi wymaga jawnego rozstrzygnięcia, nie cichego ograniczenia demo.

## Wnioski z implementacji

<a id="wniosek-w1"></a>
### W1 — Kontrole Angulara na macOS wymagają porównania wykonania poza sandboxem

- Obszar: środowisko lokalne / build / testy.
- Powiązanie: T0, etap 1/10.
- Obserwacja: Node 22.13.1 arm64 w tej sesji przerywa sandboxowy build i przygotowanie coverage przez allocator. Ten sam kod i zależności przechodzą poza sandboxem. Importy modułów natywnych i minimalna kompilacja PostCSS w sandboxie nie odtwarzają błędu; szczegółowy wyzwalacz nie jest ustalony.
- Dowody: [raport T0 z porównaniem i wynikami](../implementations/prezentacja-projektu-i-demo/etap-1-t0.md), [instrukcja testów](../testing.md). Niezależna kontrola głównego agenta: build z postbuild, check, lint oraz zbiorcze pokrycie 100% linii/instrukcji/funkcji/gałęzi.
- Propozycja: przy tym konkretnym objawie uruchamiać wskazane polecenia poza sandboxem przez dostępny mechanizm uprawnień, bez zmiany aplikacji, lockfile i progów. Nie zakładać, że ten sposób jest potrzebny w każdym środowisku.
- Status: zrealizowany.
- Rozstrzygnięcie: w zakresie T0 wykonano komplet kontroli i zapisano instrukcję. Nie było podstaw do zmiany kodu lub zależności. Wniosek dotyczy sposobu walidacji, nie naprawy systemowego allocatora. Użytkownik zaakceptował etap 1 przed rozpoczęciem etapu 2; status wniosku sam w sobie nie zastępuje takiej akceptacji.

<a id="wniosek-w2"></a>
### W2 — Scenariusz logowania musi sprawdzać docelowy ekran bez ręcznej nawigacji

- Obszar: routing / uwierzytelnianie / E2E.
- Powiązanie: T1, etap 2/10.
- Obserwacja: wcześniejszy scenariusz czekał na Habitikę po logowaniu, a następnie sam otwierał własną tablicę. Taki przebieg pozwalał przejść testom pracy na tablicy mimo niepożądanego startu konta bez integracji.
- Dowody: [scenariusz E2E](../../testing/e2e/scenarios.mjs), [raport etapu 2](../implementations/prezentacja-projektu-i-demo/etap-2-start-konta.md). Testy logowania, rejestracji, Google i routingu sprawdzają konkretny cel `my-tasks`, nie tylko zgodność ze wspólną stałą.
- Propozycja: dla rejestracji i logowania zachować asercję bezpośredniego lądowania na wymaganym ekranie przed rozpoczęciem operacji na nim.
- Status: zrealizowany.
- Rozstrzygnięcie: zmiana wspólnego celu i testów wykonana w T1; pełne API E2E oraz niezależna rejestracja UI potwierdziły wynik. Dalszą realizację wszystkich etapów użytkownik zlecił bez kolejnych bramek akceptacji.

<a id="wniosek-w3"></a>
### W3 — Kliknięcie przycisku w Drawer wymaga zakończonego wejścia panelu

- Obszar: E2E / współdzielony panel zadania.
- Powiązanie: T1, etap 2/10; kontekst dla późniejszej tablicy demo.
- Obserwacja: istnienie pola szczegółów w DOM nie oznacza końca animacji Drawer. Pierwszy E2E zatrzymał się, bo przycisk zamknięcia animowanego panelu był jeszcze poza viewportem.
- Dowody: [waitForDrawer w scenariuszu](../../testing/e2e/scenarios.mjs), [raport etapu 2](../implementations/prezentacja-projektu-i-demo/etap-2-start-konta.md); ponowiony pełny scenariusz przeszedł po sprawdzeniu geometrii i zakończenia animacji.
- Propozycja: przed fizycznym kliknięciem zamknięcia czekać na stabilny panel i widoczny przycisk; nie obchodzić interakcji przez wymuszony lub programowy click.
- Status: zrealizowany.
- Rozstrzygnięcie: helper dodany do wspólnego scenariusza obu repozytoriów. UI panelu nie wymagał zmiany; poprawkę zweryfikowano E2E i testami infrastruktury.


<a id="wniosek-w4"></a>
### W4 — Transport demo w zakresie tras zachowuje istniejące komponenty

- Obszar: demo / wstrzykiwanie zależności / izolacja danych.
- Powiązanie: T2–T3, etap 3; podstawa T4–T6.
- Obserwacja: istniejące usługi tablicy i komponenty można ponownie wykorzystać z lokalnym `HttpBackend`. Osobny provider `AuthService` zwraca tylko znacznik sesji w pamięci, bez zapisu i kasowania prawdziwego storage. Usługi oraz transport są skopowane do drzewa `/demo`.
- Dowody: [trasy demo](../../src/app/demo/demo.routes.ts), [backend pamięciowy](../../src/app/demo/demo-http-backend.ts), testy sąsiednie. Niezależny smoke produkcyjnego buildu bez API: edycja i zapis karty, reset po reload, zachowanie znacznika rzeczywistej sesji, zero zasobów `/api/` w rejestrze sieci; dodatkowo połączenia API były blokowane w przeglądarce.
- Propozycja: rozszerzać lokalne kontrakty domenowe, zachowując ten sam transport i komponenty także w Habitice, timerze i statystykach. Nie zmieniać globalnego adresu API ani sesji konta.
- Status: zrealizowany.
- Rozstrzygnięcie: wybrano i sprawdzono transport w zakresie tras. Nie jest to oddzielny uproszczony widok tablicy; izolacja dotyczy wszystkich pośrednich usług, także tworzonych wewnątrz komponentów.


<a id="wniosek-w5"></a>
### W5 — Test kontraktu handlera wymaga sprawdzenia podłączenia do transportu

- Obszar: demo / statystyki / testy usług.
- Powiązanie: T6–T7, etap 6, runda poprawek 1/2.
- Obserwacja: handler implementował GET/PUT układu, lecz `DemoHttpBackend` nie przekazywał tej ścieżki. Test handlera przechodził, a prawdziwy ekran pokazywał błąd odczytu i blokował personalizację. Raport skupienia pozostawał poprawny; nie było rzeczywistych żądań API.
- Dowody: niezależny smoke czystej publicznej kopii uruchomionej przez `npm start`; alert „Nie udało się odczytać układu…”, tabela 25/22/18 minut i zero zasobów `/api/`. [Transport](../../src/app/demo/demo-http-backend.ts), [handler](../../src/app/demo/demo-habitica-handler.ts).
- Propozycja: dla kluczowego zapisu sprawdzać realną usługę przez cały lokalny transport, a później potwierdzić ją w przeglądarce. Test pojedynczej metody handlera nie sprawdza routingu transportu.
- Status: zrealizowany.
- Rozstrzygnięcie: poprawiono routing i dodano [test realnej usługi przez transport](../../src/app/demo/demo-statistics.integration.spec.ts). Wszystkie metryki pokrycia wynoszą 100%. Czysta kopia pokazuje statystyki bez alertu, z aktywną personalizacją i bez API. Weryfikacja końcowa T7 obejmuje zmianę układu, nawigację i reset po odświeżeniu.


<a id="wniosek-w6"></a>
### W6 — Rozmiar initial wymaga sprawdzenia faktycznych importów

- Obszar: wydajność / routing / biblioteki wykresów.
- Powiązanie: T11–T12, etap 10.
- Obserwacja: po ukończeniu demo initial wynosi 1 607 077 B. Core ApexCharts i Editor.js są już lazy, natomiast globalna rejestracja Chart.js jest jedynym odwołaniem kodu aplikacji do ng2-charts/Chart.js. Ekrany i główny layout są importowane bezpośrednio w routingu.
- Dowody: [raport bazowy i decyzje](../implementations/prezentacja-projektu-i-demo/performance/raport.md), [surowe 12 prób](../implementations/prezentacja-projektu-i-demo/performance/before.json), `app.config.ts` i `app.routes.ts` przed T12. Przeszukanie `src/**/*.ts` nie wykazało użycia BaseChartDirective ani innych konsumentów Chart.js.
- Propozycja: usunąć nieużywaną rejestrację i odroczyć cięższe ekrany. Ostrzeżenia stylów usuwać przez rzeczywiste uporządkowanie komponentów/duplikatów, bez globalnego składowiska CSS i podnoszenia budżetów.
- Status: zrealizowany.
- Rozstrzygnięcie: T12 zweryfikowano tymi samymi 12 próbami, kontrolami i scenariuszami. Initial −61,5%, rzeczywisty JS logowania −52,7%, demo −42,4%, brak obu ostrzeżeń. Kadry desktop są identyczne bajtowo. Istniejącego lazy ApexCharts nie zaliczono jako nowego wyniku.
