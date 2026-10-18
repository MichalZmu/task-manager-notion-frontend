# Statystyki skupienia — czas na zadanie i raport tygodnia

Status: **zaimplementowany lokalnie**  
Data: 2026-10-18

## Cel i zakres

Użytkownik może sprawdzić, ile czasu poświęcił konkretnemu zadaniu, oraz zobaczyć sumę skupienia w wybranym tygodniu z podziałem na dni i zadania. Może przeglądać poprzednie tygodnie i przejść od wyniku zadania do jego zapisanych sesji.

Źródłem czasu są istniejące, zapisane sesje Pomodoro. Zakres obejmuje backendowe agregacje i prezentację na istniejącym ekranie statystyk, z dostępem do czasu zadania również z listy zadań Habitica.

Poza zakresem pierwszej wersji: ręczne dodawanie i poprawianie czasu, raporty miesięczne, porównania okresów, eksport, cele tygodniowe, serie, pomiar czasu dla Notion oraz przebudowa timera. Statystyki nie wyliczają czasu z ukończeń zadań w Habitice.

## Wspólne ustalenia i założenia

### Potwierdzone wymagania

- **U1:** Pokazać czas skupienia dla konkretnego zadania — prośba użytkownika.
- **U2:** Pokazać raport tygodnia z podziałem na dni i możliwością przeglądania poprzednich tygodni — odpowiedź użytkownika z 2026-10-18.
- **U3:** Korzystać wyłącznie z zapisanych sesji Pomodoro; uwzględniać ukończone sesje, także zakończone wcześniej, bez pauz, przerw i anulowanych sesji — odpowiedź użytkownika z 2026-10-18 na pytanie opisujące te reguły.

### Potwierdzony stan kodu

Sprawdzono lokalny stan obu repozytoriów, łącznie z obecnymi zmianami roboczymi. Obecność kodu nie potwierdza wdrożenia funkcji na serwerze.

Repozytoria:

- **FE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend`.
- **BE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion`.

Poniższe ścieżki są względne wobec wskazanego repozytorium:

- **S1:** FE korzysta z Angulara, TypeScript, RxJS i PrimeNG; istniejące wykresy wykorzystują `ng-apexcharts` (`package.json`, `src/app/pages/statistics-page/statistics-page.component.ts`). BE korzysta z Express, TypeScript, Mongoose i Zod (`package.json`).
- **S2:** BE `models/FocusSession.ts` przechowuje właściciela, ID i typ zadania Habitica (`todo` / `daily`), migawkę nazwy, fazę, stan, czas oraz przedziały pracy `segments`. Nie trzeba tworzyć osobnego rejestru czasu na potrzeby tych statystyk.
- **S3:** BE `services/focus-service.ts` udostępnia `focusSummary(owner, day)`. Zlicza ukończone fazy pracy, przycina przedziały do wybranego dnia i przed odczytem rozlicza zakończoną czasowo fazę przez `reconcileFocus`. Uwierzytelniony router `routes/focus.routes.ts` wystawia ten odczyt jako `GET /api/focus/summary?date=YYYY-MM-DD`.
- **S4:** BE `services/focus-clock.ts` ma funkcje `dayBounds`, `warsawDay` i `millisecondsInRange`, obsługujące `Europe/Warsaw` i zmianę czasu. Testy w `services/focus-clock.test.ts` obejmują pauzy, północ, dni 23/25-godzinne i sumowanie przed zaokrągleniem. Testy `services/focus-service.test.ts` sprawdzają m.in. izolację kont i powtórzenia operacji. W ramach planowania nie uruchamiano testów.
- **S5:** FE `src/app/services/productivity.service.ts` zarządza timerem i dziennym podsumowaniem; odświeża je po zmianach sesji oraz chroni stan przed odpowiedziami poprzedniego konta. Kontrakty są w `src/app/models/productivity.model.ts`.
- **S6:** Dashboard `src/app/pages/dashboard/dashboard.component.*` pokazuje dzisiejsze minuty, cel i listę zapisanych faz. Nie prezentuje sum tygodniowych ani sum dla całego zadania.
- **S7:** Ekran `/statistics` istnieje w `src/app/app.routes.ts`; `src/app/pages/statistics-page/statistics-page.component.*` pokazuje obecnie inne statystyki i wykresy. Dostępny jest też osobny ekran statystyk Habitica — nowe skupienie proponuje się umieścić na ogólnym `/statistics`.
- **S8:** `src/app/components/task-list/task-list.component.*` jest wspólną listą. Akcje Habitica są sterowane przez `showHabiticaActions`, a ich obsługa znajduje się w `src/app/pages/habitica-tasks/habitica-tasks.component.*`. Lista ma już akcję „Skup się”.

### Proponowane wybory pierwszej wersji

Poniższe założenia są propozycjami implementacyjnymi, a nie osobnymi decyzjami zatwierdzonymi przez użytkownika. Nie pozostawiają pytań blokujących plan.

- **A1 — Zakres zadań:** istniejące To Do i Daily z Habitiki, zgodnie z modelem Pomodoro. Kolejne wystąpienia tego samego Daily sumują się pod tym samym ID. Klucz grupowania obejmuje właściciela, typ i ID zadania; jednakowe nazwy nie łączą różnych zadań.
- **A2 — Okres:** tydzień kalendarzowy od poniedziałku 00:00 do kolejnego poniedziałku 00:00, w `Europe/Warsaw`. Granice traktować jako przedział z początkiem włącznie i końcem wyłącznie. Domyślnie bieżący tydzień; przyciski poprzedniego/następnego tygodnia i powrotu do bieżącego. Nawigacja w przyszłość poza bieżący tydzień jest niedostępna. Bieżący tydzień ma etykietę „w toku”.
- **A3 — Definicja czasu:** tylko `phase=work` i `state=finished`; aktywne i wstrzymane fazy nie zwiększają statystyk do czasu zapisania zakończenia. Automatycznie zakończoną fazę najpierw rozlicza istniejący mechanizm serwera. Wcześniejsze zakończenie daje faktyczny czas pracy, nie zaplanowaną długość. Te reguły zachowują spójność z dashboardem.
- **A4 — Dokładność:** obliczenia na przedziałach w milisekundach, odpowiedzi z czasem w sekundach bez obcinania ułamków przed sumowaniem. Prezentacja np. „1 godz. 20 min”, a dla krótkich wyników również sekundy. Wykres może używać minut ułamkowych. Nie sumować zaokrąglonych wartości wyświetlanych w tabeli.
- **A5 — Czas zadania:** szczegóły pokazują „w wybranym tygodniu” oraz „łącznie od początku zapisów” i historię ukończonych faz. Cały czas obejmuje wszystkie zachowane sesje zadania na koncie, również spoza wybranego tygodnia. Nie oznacza czasu sprzed uruchomienia rejestrowania Pomodoro.
- **A6 — Miejsce w interfejsie:** sekcja „Skupienie” na `/statistics`: suma tygodnia, wykres siedmiu dni i tabela czasu według zadań, malejąco po czasie. Szczegóły zadania dostępne z tej tabeli i przez akcję „Czas skupienia” na liście Habitica. Można wykorzystać parametry widoku na istniejącej trasie; dokładny układ i nazwy nowych kontraktów pozostają wyborem implementacyjnym.
- **A7 — Historia i nazwy:** odczyty czasu korzystają z własnej bazy bez wymogu dostępności Habitiki. Nazwa w podsumowaniu zadania pochodzi z jego najnowszej zapisanej fazy pracy; historia zachowuje migawkę nazwy każdej sesji. Zmiana nazwy, ukończenie lub usunięcie zadania w Habitice nie usuwa czasu. Niedostępne zadanie można nadal otworzyć z raportu historycznego.
- **A8 — Skala i odświeżanie:** agregacje na BE obejmują pełny zakres danych, niezależnie od paginacji szczegółowej historii. Historia zadania jest stronicowana ze stabilną kolejnością: czas zakończenia malejąco i ID jako rozstrzygnięcie remisu. Raport odświeża się po zapisaniu sesji, wejściu na ekran, powrocie do aktywnej karty oraz na żądanie. Nie wymaga odpytywania co sekundę.

## Zadania do implementacji

### T1 — Udostępnij kompletne podsumowanie tygodnia

**Cel i zakres:** rozszerzyć obszar statystyk skupienia BE o odczyt sumy tygodnia, siedmiu dziennych wyników oraz czasu według zadań w tym tygodniu.

**Założenia do implementacji:** U2–U3, S2–S4, A1–A4 i A7–A8. Wykorzystać model sesji, uwierzytelnienie routera i istniejące funkcje czasu. Zwalidować datę wskazującą tydzień i zwrócić jawne daty graniczne oraz strefę raportu. Rozliczyć upłynięty koniec aktywnej fazy przed odczytem. Przyciąć każdy przedział do dni i tygodnia; nie przypisywać całej fazy według daty jej rozpoczęcia ani zakończenia. Zwracać agregaty, bez pobierania całej historii do przeglądarki. Nowy odczyt nie zmienia kontraktu dziennego `/api/focus/summary`. Nazwa nowego endpointu do ustalenia podczas implementacji.

**Kryteria akceptacji:**

- Dla 25 minut pracy w poniedziałek i 40 we wtorek suma tygodnia wynosi 65 minut; odpowiedź zawiera siedem dat, w tym pięć wyników zerowych.
- 25 minut pracy i 5 minut przerwy daje 25 minut; pauzy, fazy anulowane i jeszcze niezakończone nie zwiększają sumy. Wcześniej zakończona praca liczy tylko zapisane przedziały.
- Praca od niedzieli 23:50 do poniedziałku 00:10 daje po 10 minut w dwóch różnych tygodniach. Tydzień zmiany czasu ma prawidłowe granice lokalne.
- Suma dokładnych wartości dni i suma dokładnych wartości zadań są równe dokładnej sumie tygodnia. Dwie fazy po 30 sekund dają razem minutę.
- Różne ID z identyczną nazwą są odrębnymi zadaniami; fazy tego samego Daily z kilku dni dają jeden wynik zadania w tygodniu.
- Wywołanie bez zalogowania jest odrzucane, a żądanie użytkownika nie zwraca danych innego konta. Błędna data daje błąd walidacji. Brak danych daje poprawny raport zerowy, awaria odczytu — błąd.
- Powtórzenie odczytu lub rozliczenie upłyniętej fazy nie dubluje czasu. Dzienny dashboard nadal otrzymuje dotychczasowy kontrakt.

**Zależności i blokady:** brak pytań blokujących; wymaga istniejącego zapisu Pomodoro opisanego w S2–S4. Nie wymaga danych z historii scoringu Habitiki.

**Weryfikacja:** testy agregacji na kontrolowanych przedziałach, granicy tygodnia, przełomu roku i obu zmian czasu; test kontraktu, izolacji kont oraz rozliczenia fazy po zamknięciu karty. Sprawdzić zachowanie istniejącego podsumowania dnia. Przy implementacji ocenić zapytania na reprezentatywnej historii i dodać indeks tylko wtedy, gdy uzasadnia go rzeczywisty sposób odczytu.

### T2 — Udostępnij łączny czas zadania i historię jego sesji

**Cel i zakres:** dodać odczyt czasu konkretnego zadania w wybranym tygodniu, od początku zapisów oraz stronicowaną historię jego ukończonych faz pracy.

**Założenia do implementacji:** U1, U3, S2–S4 i A1–A5, A7–A8. Użyć tego samego sposobu rozliczania czasu co T1. Właściciel wynika z uwierzytelnienia, nie z parametru klienta. Walidować ID i typ zadania oraz parametry historii; stosować ograniczony rozmiar strony. Pełna suma nie może zależeć od liczby pobranych stron. W historii rozróżniać czas całej fazy od części przypadającej na wybrany tydzień, jeśli ten kontekst jest prezentowany.

**Kryteria akceptacji:**

- Zadanie z 20 minutami w poprzednim tygodniu i 35 w bieżącym ma „35 min w wybranym tygodniu” i „55 min łącznie”. Zmiana tygodnia nie zmienia wartości łącznej.
- Zadanie bez zapisanej pracy daje zero i pustą historię. Brak zadania w aktualnej liście Habitiki nie blokuje odczytu jego zachowanej historii.
- Kolejne fazy tego samego zadania sumują się także po zmianie nazwy; historia zachowuje nazwy z sesji. Jednakowa nazwa innego zadania nie zwiększa wyniku.
- Stronicowanie nie gubi ani nie powiela wpisów o takim samym czasie zakończenia. Przy niezmienionych danych suma jest taka sama przed pobraniem kolejnych stron i po nim.
- Obce konto nie może pobrać sesji ani czasu właściciela, również znając ID zadania lub kursor historii. Odczyt nie wywołuje scoringu ani nie wymaga odczytu aktualnego zadania z Habitiki.

**Zależności i blokady:** wspólne reguły czasu z T1. Po uzgodnieniu kontraktów T1 i T2 mogą być rozwijane niezależnie; nie duplikować funkcji agregacji. Brak otwartych decyzji.

**Weryfikacja:** testy sumy tygodniowej i łącznej na tym samym zbiorze, powtarzanego Daily, dwóch identycznych nazw, zmiany nazwy, pustej historii, paginacji i izolacji kont; scenariusz odczytu przy niedostępnej Habitice.

### T3 — Pokaż raport tygodnia na ekranie statystyk

**Cel i zakres:** dodać na `/statistics` sekcję „Skupienie” z wyborem tygodnia, jego sumą, wykresem dni i tabelą czasu według zadań. Wykorzystać istniejące style i bibliotekę wykresów.

**Założenia do implementacji:** U2, S1, S5–S7, A2–A4 i A6–A8. Dodać typy odpowiedzi i stan odczytu raportu. Oddzielić wybór tygodnia i dane raportu od dziennego `summaryDate`/`summary` wykorzystywanego przez dashboard. Stan tygodnia nie może nadpisywać wyniku dzisiejszego celu. Zmiana tygodnia ignoruje spóźnione odpowiedzi poprzedniego żądania; zmiana konta czyści poprzednie dane. Stan skupienia jest niezależny od błędów pozostałych statystyk.

**Kryteria akceptacji:**

- Domyślnie widać bieżący tydzień, jego zakres dat, oznaczenie „w toku” i strefę raportowania. Poprzedni/następny tydzień oraz „Bieżący tydzień” pokazują właściwe dane; nie można przejść za bieżący tydzień.
- Wykres zawiera wszystkie siedem dni, a tabela zadania i ich czas w wybranym tygodniu, malejąco po czasie i ze stabilną kolejnością przy remisie. Czas jest czytelny również powyżej 60 minut.
- Dane wykresu są dostępne także w formie tekstowej lub tabelarycznej; odczyt nie wymaga rozpoznawania koloru ani korzystania z podpowiedzi myszą. Sterowanie działa klawiaturą i na wąskim ekranie.
- Ładowanie, pusty tydzień i błąd z ponowieniem są odrębnymi stanami. Przy błędzie nie pojawia się fałszywy wynik „0 min”. Błąd innych statystyk nie blokuje poprawnie pobranego raportu skupienia.
- Szybka zmiana tygodnia nie pokazuje starszej odpowiedzi pod nowym zakresem dat. Wylogowanie lub przełączenie konta nie pozostawia danych poprzedniego użytkownika.
- Zapis zakończenia fazy i powrót do karty odświeżają wybrany tydzień. Upłynięcie granicy tygodnia aktualizuje etykiety i dostępność nawigacji; pozostawiony historyczny wybór nie jest samoczynnie zastępowany innym okresem.
- Przeglądanie poprzednich tygodni nie zmienia dzisiejszych minut ani dziennego celu na dashboardzie.

**Zależności i blokady:** T1. T2 nie jest wymagane do pokazania raportu; przejścia do szczegółów dostarcza T4.

**Weryfikacja:** testy stanu odczytu, zmiany tygodnia, spóźnionej odpowiedzi i resetu konta; ręczne przejście na danych pustych i z zapisami, klawiaturą i na małym ekranie. Kontrola powrotu do dashboardu i jego dzisiejszego celu.

### T4 — Otwieraj czas i sesje konkretnego zadania

**Cel i zakres:** udostępnić szczegóły skupienia zadania z tabeli tygodniowej oraz z listy zadań Habitica. Pokazać czas w wybranym tygodniu, łączny czas i historię sesji.

**Założenia do implementacji:** U1, S5, S7–S8 i A1, A5–A8. Przekazywać stabilne ID i typ zadania. Zachować kontekst tygodnia przy wejściu z raportu; wejście z listy domyślnie wybiera bieżący tydzień. Dla akcji na wspólnej liście ograniczyć dostępność do zadań Habitica. Sam odczyt czasu nie wymaga, aby zadanie nadal kwalifikowało się do uruchomienia kolejnego Pomodoro. Nie dodawać osobnego żądania o statystyki dla każdego wiersza listy.

**Kryteria akceptacji:**

- Kliknięcie zadania w raporcie otwiera jego wynik tygodniowy i łączny oraz historię z datą, czasem trwania i migawką nazwy. Można pobrać dalsze sesje bez zmiany pełnej sumy.
- Akcja „Czas skupienia” przy To Do lub Daily otwiera ten sam widok dla odpowiedniego ID i typu, także dla zadania z zerowym czasem. Nie uruchamia timera i nie oznacza zadania jako wykonanego.
- Ukończone lub usunięte w Habitice zadanie pozostaje dostępne z raportu, jeśli ma zapisaną historię. Czas łączny jest opisany jako „od początku zapisów”.
- W sesji przecinającej tydzień UI jasno odróżnia pełny czas fazy od czasu zaliczonego do tygodnia. Wynik tygodniowy odpowiada pozycji zadania w raporcie T3.
- Po zmianie zadania lub konta spóźniona odpowiedź nie nadpisuje bieżących szczegółów. Ładowanie, brak sesji i błąd z ponowieniem mają osobne komunikaty.
- Powrót do raportu zachowuje wybrany tydzień; przejście i powrót działają klawiaturą z czytelnym fokusem. Widok mieści się na wąskim ekranie.

**Zależności i blokady:** T2 i T3; istniejąca integracja listy Habitica opisana w S8. Brak pytań blokujących.

**Weryfikacja:** ręczna ścieżka: zapisz dwie sesje jednego zadania w różnych tygodniach → sprawdź raport → otwórz szczegóły → przejdź z listy → sprawdź czas łączny i historię. Powtórzyć dla Daily, zerowego czasu i zadania usuniętego w Habitice. Testy powiązania właściwego ID/typu oraz reakcji na nieaktualną odpowiedź. Na koniec kompilacja FE/BE i odpowiednie testy zmienionych obszarów.

## Kolejność i zależności

1. T1 i T2: uzgodnić wspólne reguły i kontrakty; dostarczyć agregaty tygodnia oraz odczyt zadania. Żadne nie zależy od ukończenia drugiego.
2. T3 po T1: dostarczyć raport tygodnia jako samodzielny rezultat.
3. T4 po T2 i T3: połączyć raport, listę zadań i szczegóły.

Zależności: `T1 → T3 → T4` oraz `T2 → T4`. Nie tworzą cyklu.

## Otwarte pytania i konkretne ryzyka

Brak pytań blokujących. Użytkownik wybrał zakres raportów i źródło czasu; pozostałe wybory opisano jawnie jako A1–A8.

- **Granice okresu:** przypisanie całej sesji według `endedAt` da błędne tygodnie. T1/T2 muszą liczyć przecięcia zapisanych przedziałów; T3/T4 prezentują ten sam wynik.
- **Dostępna historia:** można pokazać tylko faktycznie zachowane sesje. Nie ma podstaw do odtwarzania skupienia sprzed zapisu Pomodoro z historii wykonania zadań. T4 wyjaśnia zakres czasu łącznego.
- **Wspólny serwis FE:** użycie dziennego stanu dashboardu jako stanu raportu może podmienić dzisiejszy wynik danymi historycznymi. T3 wymaga oddzielnego stanu i weryfikacji tej ścieżki.
- **Objętość danych:** pobranie tylko pierwszej strony sesji nie może zaniżać sum. T1/T2 agregują pełne dane na BE, a stronicowanie dotyczy wyłącznie szczegółowej historii.
- **Stan roboczy projektu:** plan opiera się na lokalnym kodzie Pomodoro. Przed implementacją potwierdzić, że odpowiednie zmiany są dostępne w gałęzi wykonawczej; istniejące zmiany użytkownika należy zachować.

## Kontrola kompletności

U1 pokrywają T2 i T4; U2 — T1 i T3; U3 — reguły oraz kryteria T1/T2, wykorzystywane przez T3/T4. Każde zadanie określa rezultat, zachowanie, kryteria akceptacji, zależności i weryfikację. Plan nie wymaga nowego źródła danych ani przebudowy timera. Pierwotny status gotowości dotyczył kompletności planu; stan wykonania opisano poniżej.


## Wykonanie — 2026-10-18

Zaimplementowano T1–T4 w obu repozytoriach.

- BE: uwierzytelnione `GET /api/focus/week?date=YYYY-MM-DD` oraz `GET /api/focus/task?date=YYYY-MM-DD&taskId=UUID&taskType=todo|daily&limit=20&cursor=...`. `weekEnd` jest datą wyłączną. Historia obejmuje wszystkie ukończone sesje zadania; `seconds` oznacza część tygodniową, `totalSeconds` pełny czas. Kursor jest nieprzezroczysty dla klienta.
- Agregaty są liczone na serwerze z pełnego zakresu zapisanych przedziałów, strumieniowo, niezależnie od stron historii. Dodano indeks dla odczytów konkretnego zadania i stabilnego sortowania historii. Odczyty nie wymagają połączenia z Habitiką.
- FE: niezależna sekcja skupienia na `/statistics`, siedem dni wykresu i wartości tekstowych, wybór tygodnia, stany ładowania/pustki/błędu, szczegóły i stronicowanie. Parametry widoku to `week`, `taskId`, `taskType`. Akcja „Czas skupienia” jest dostępna na listach Habitica, również przy ukończonych zadaniach.
- Odświeżanie po zapisaniu ukończonej fazy, wejściu na ekran, powrocie do karty i ręcznie. Zmiana tygodnia kalendarzowego zachowuje historyczny wybór. Spóźnione odczyty i zmiana konta są obsłużone bez nadpisywania dziennego podsumowania dashboardu.

Weryfikacja: 53 testy FE w Chrome Headless, 19 testów BE (nowe statystyki i istniejące Pomodoro), kontrola typów BE oraz `npm run build` FE. Podgląd na kontrolowanych danych przy 1280 i 390 px: raport, pusty tydzień, szczegóły, stronicowanie, nawigacja klawiaturą i akcja na wspólnej liście. Tymczasowe dane i trasa podglądu zostały usunięte.

Ograniczenia weryfikacji: testy BE wykorzystują atrapę repozytorium, bez rzeczywistej instancji MongoDB ani pomiaru wydajności na historii produkcyjnej. Nie wykonano zapisu sesji na koncie użytkownika. Kompilacja produkcyjna zatrzymała się na pobraniu istniejącej czcionki Roboto z Google Fonts (błąd TLS); zwykła kompilacja przechodzi. Wdrożenie nie było częścią tej zmiany.
