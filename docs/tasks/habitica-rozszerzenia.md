# Rozszerzenia Habitiki i wygoda codziennego korzystania

Status: **gotowy do implementacji — pakiet T1, T2, T7, T8**  
Data: 2026-10-16

## Cel i zakres

Rozwinąć integrację Habitica w kierunku wygodniejszej obsługi dnia oraz połączenia zadań z czasem pracy. Użytkownik wybrał te dwa kierunki, Pomodoro oraz synchronizację priorytetów i ustawień przez konto. Szczegółowe reguły pierwszej wersji poniżej są jawnymi propozycjami implementacyjnymi.

Pakiet do implementacji: **T1 „Dzisiaj” + T2 wygodna lista + T7 Pomodoro powiązane z zadaniem + T8 minuty i cel dnia**. Karty T3–T6 zachowano jako pomysły na później; nie należą do tego pakietu. Status gotowości dotyczy kompletności planu, nie wykonania ani zlecenia rozpoczęcia zmian w kodzie.

Plan obejmuje własne zadania użytkownika i istniejącą integrację. Synchronizacja z Notion, obsługa drużyny, ekwipunku, zakupów za prawdziwe pieniądze i automatyczne rozpoczynanie dnia Habitiki wymagają odrębnego zakresu.

## Ustalenia potwierdzone w kodzie

Stan sprawdzono w lokalnych plikach roboczych obu repozytoriów. Nie sprawdzano działania wdrożonej aplikacji ani danych konta Habitica.

Ścieżki FE są względne wobec tego repozytorium; BE wobec sąsiedniego `task-manager-notion`.

- **U1 — Wybór użytkownika:** poprawić wygodę obsługi dnia i połączenie Habitiki z zadaniami oraz czasem pracy (odpowiedzi 1 i 3 na pytanie o priorytet). Następnie użytkownik wybrał Pomodoro i synchronizację priorytetów oraz ustawień przez konto. Nie wybrał kierunku postaci/nagród jako pierwszego pakietu.
- **U2 — Istniejące zachowanie:** FE `src/app/pages/habitica-tasks/habitica-tasks.component.*` zawiera zakładki To Do i Daily, zakres Daily „Na dziś / Wszystkie”, wyszukiwanie nazwy i notatki, statusy, wykonanie, cofanie i ręczne odświeżenie. Zmiana trudności jest dostępna dla To Do. Nie planujemy ponownie tych funkcji.
- **U3 — Wspólna lista:** FE `src/app/components/task-list/task-list.component.*` pokazuje nazwę, tagi, daty i trudność oraz błędy i stan operacji. Lista nie ma obecnie interaktywnej checklisty ani przycisków Habits.
- **U4 — Dashboard:** FE `src/app/pages/dashboard/dashboard.component.*` pokazuje liczniki, cele i aktywność. Cel minut skupienia istnieje w ustawieniach, ale jego aktualny wynik na dashboardzie jest `null` i nie jest śledzony. Nie znaleziono osobnego timera w sprawdzonych stronach i serwisach.
- **U5 — Historia:** FE `src/app/pages/habitica-stats/habitica-stats.component.*` ma już wykres aktywności i kalendarz Daily. Historia jest pobierana z limitem liczby zdarzeń, a nie gwarantowanym zakresem dat; kalendarz wybiera dodatnie zdarzenia i grupuje nazwy. Nie daje to podstaw do obiecywania kompletnej historii, poprawnie rozliczonych cofnięć ani wiarygodnych serii.
- **U6 — Backend integracji:** BE `routes/habitica.routes.ts` przyjmuje odczyt `habits`, `dailys`, `todos`, `rewards`. FE `src/app/models/habitica.model.ts` dopuszcza obecnie zapytania tylko `todos | dailys`. BE `services/state-service.ts` nie przekazuje checklisty, kierunków Habits ani statystyk postaci; BE `services/habitica.ts` obsługuje ukończenie To Do/Daily i trudność To Do. Rozszerzenia wymagają kontraktów specyficznych dla funkcji, nie tylko nowej zakładki.
- **U7 — Moduły:** FE `src/app/config/app-modules.config.ts` włącza Habitikę, wyłącza Notion i kieruje domyślnie do listy zadań Habitica. Dlatego połączenie z Notion nie jest domyślnym pierwszym etapem.
- **U8 — Stos i konwencja:** FE: Angular, TypeScript, RxJS, PrimeNG; BE: Express, TypeScript, Mongoose (`package.json` obu repozytoriów). Plany znajdują się w `docs/tasks`. Starszy `habitica-daily.md` opisuje stan sprzed obecnych lokalnych zmian; niniejszy plan bazuje na aktualnym kodzie.
- **U9 — Luka w zapisie celów:** FE `src/app/services/user.service.ts` wywołuje `GET/PUT /api/user/goals`, a ustawienia i dashboard korzystają z `focusMinutesTarget`. W sprawdzonym BE `routes/user.routes.ts` udostępnia tylko zapis ustawień Habitiki, a `models/User.ts` nie zawiera celów. T8 musi uzupełnić kontrakt i zapis celów; nie można zakładać, że istnieją po stronie serwera.

## Propozycje i wspólne założenia

| Zadanie | Efekt odczuwalny dla użytkownika | Proponowany priorytet |
| --- | --- | --- |
| T1 — Dzisiaj | Otwieram jeden ekran i wiem, od czego zacząć | Pierwszy pakiet |
| T2 — Własny widok listy | Mam pod ręką swoje filtry i układ na każdym urządzeniu | Pierwszy pakiet |
| T3 — Postać i postęp | Widzę, że wykonanie zadania rozwija postać | Pomysł na później |
| T4 — Habits | Szybko zapisuję np. szklankę wody lub czytanie | Pomysł na później |
| T5 — Checklisty | Wykonuję małe kroki wewnątrz większego zadania | Pomysł na później |
| T6 — Własne nagrody | Widzę konkretną nagrodę, na którą zbieram złoto | Pomysł na później |
| T7 — Pomodoro przy zadaniu | Zaczynam pracę jednym przyciskiem i mam zapisany czas | Pierwszy pakiet |
| T8 — Czas i cel dnia | Widzę dzisiejsze minuty pracy i postęp celu | Pierwszy pakiet |

- **A1 — Propozycja zakresu zgodna z U1:** pierwszy pakiet obejmuje T1, T2, T7 i T8. Postać, Habits, checklisty i nagrody pozostają osobnymi rozszerzeniami.
- **A2 — Propozycja:** Habitica pozostaje źródłem prawdy o zadaniach, wyniku scoringu i statystykach. Widok „Dzisiaj” nie uruchamia `cron`; zachowuje obecny podział odpowiedzialności Daily. Dzień kalendarzowy terminu To Do i bieżący cykl Daily muszą mieć osobne znaczenie.
- **A3 — Wymaganie użytkownika i proponowana realizacja:** priorytety i ustawienia listy zapisujemy przez uwierzytelnione API w bazie, przypisane do konta aplikacji. Odczyt przy wejściu i odzyskaniu aktywności karty pobiera bieżący stan. W pierwszej wersji brak synchronizacji na żywo przez WebSocket. Zapis przesyła zmienione pola, by filtr nie nadpisywał równocześnie priorytetów; przy konflikcie tego samego pola obowiązuje ostatni zaakceptowany zapis. Zmiana konta czyści stan poprzedniego użytkownika.
- **A4 — Propozycja dla przyszłego T3:** informacja o sukcesie jest krótka, nie blokuje pracy i pojawia się po potwierdzeniu operacji. Animacje uwzględniają ograniczenie ruchu; dźwięk jest domyślnie wyłączony. Pełna grafika awatara nie jest wymagana w pierwszej wersji tego rozszerzenia.
- **A5 — Propozycja:** wykorzystujemy istniejące komponenty i style. Ponawianie zapisów uwzględnia semantykę danej operacji: ponowne kliknięcie Habits lub nagrody może oznaczać kolejny rzeczywisty scoring, a nie ustawienie stanu ukończenia.
- **A6 — Propozycja Pomodoro:** domyślnie 25 minut pracy i 5 minut przerwy. Użytkownik może zapisać własne długości przez konto: praca 1–120 minut, przerwa 1–60 minut. Rozpoczęcie kolejnej fazy wymaga kliknięcia; bez automatycznego zaliczania zadań i bez długiej przerwy w pierwszej wersji. Po pracy dostępne są osobne akcje „Rozpocznij przerwę”, „Kolejna sesja” oraz „Oznacz zadanie jako wykonane”.
- **A7 — Propozycja trwałości:** jedna aktywna sesja na konto. Czas opiera się na danych serwera i znacznikach czasu, a nie liczbie wywołań timera przeglądarki. Przełączanie stron, uśpienie i zamknięcie karty nie są pauzą. Faza kończy się najpóźniej po zaplanowanym czasie; powrót odtwarza stan. Pauza jest jawna i nie nalicza minut. Zmiana długości Pomodoro dotyczy dopiero następnej fazy.
- **A8 — Propozycja rozliczania:** do celu wliczamy wyłącznie zapisany czas faz pracy, z pominięciem pauz i przerw. Wcześniejsze zakończenie zapisuje przepracowaną część; anulowanie odrzuca bieżącą fazę. Sesja może dotyczyć To Do albo Daily; zapis czasu nie oznacza potwierdzenia wykonania zadania. Dzienny raport używa `Europe/Warsaw`, zgodnie z obecną aplikacją, i dzieli czas pracy na dni przy północy. Nie wymaga przebudowy historii webhooków Habitiki.

## Zadania — pakiet T1, T2, T7, T8 oraz zachowane pomysły T3–T6

### T1 — Dodaj widok „Dzisiaj” z Daily i wybranymi To Do

**Cel i zakres:** umożliwić pracę nad bieżącym dniem na jednym ekranie. Dodać sekcje Daily na bieżący dzień Habitiki, To Do z dzisiejszym terminem, zaległe To Do oraz maksymalnie trzy ręcznie przypięte priorytety. Priorytety są skrótami do istniejących To Do, a nie nowymi kopiami zadań.

**Założenia do implementacji:** A2–A3. Wykorzystać istniejący serwis list, komponent wiersza i potwierdzane operacje ukończenia. Uzgodnić datę To Do z regułą używaną przez `TaskListComponent`, która obecnie stosuje `Europe/Warsaw`; nie filtrować To Do przez `isDue`. Przy braku `isDue` Daily pokazać informację o nieznanym stanie zgodnie z obecną listą. Wspólny wynik operacji unieważnia odpowiednie listy i podsumowania. Proponowane miejsce: dodatkowy tryb na stronie zadań, bez zmiany domyślnej trasy przed oceną wygody.

**Kryteria akceptacji:**

- Daily na dziś i To Do na dziś są widoczne razem, z jednoznacznym oznaczeniem typu; zaległe To Do mają osobną sekcję.
- Przypięcie zadania bez daty nie zmienia jego terminu w Habitice. Ponowne otwarcie aplikacji i wejście na drugim urządzeniu pobierają zapisane priorytety właściwego konta.
- Ukończenie aktualizuje wszystkie wystąpienia tego zadania, a cofnięcie przywraca potwierdzony stan. Zadanie usunięte w Habitice znika z przypięć po odświeżeniu.
- Zero Daily na dziś daje neutralny komunikat, a nie „0% porażki”. Błąd jednego źródła nie udaje pustej listy i nie blokuje poprawnie odczytanego drugiego źródła.
- Brak daty To Do, termin dzisiaj i termin wczoraj są rozróżniane także przy granicy doby. Daily zachowuje istniejące ograniczenia operacji.

**Zależności i blokady:** brak otwartych decyzji. T1 wprowadza uwierzytelniony zapis i odczyt priorytetów na koncie według A3; kolejne zadania rozszerzają ten mechanizm. T2/T3 nie są warunkami T1.

**Weryfikacja:** scenariusze list mieszanych, przypinania, wykonania i cofnięcia; testy rozdzielenia dat To Do i `isDue` Daily, częściowego błędu oraz izolacji odczytu/zapisu preferencji kont. Kontrola na dwóch urządzeniach lub sesjach przeglądarki, wąskim ekranie i klawiaturą.

### T2 — Dodaj filtry tagów i zapamiętane ustawienia listy

**Cel i zakres:** szybciej wracać do własnego kontekstu, np. „Dom” albo „Praca”. Dodać filtr tagu, sortowanie To Do i zapamiętywanie ustawień oddzielnie dla To Do/Daily. Ujednolicić nowe i dotykane etykiety w języku polskim.

**Założenia do implementacji:** A3. Jeden wybrany tag na początek; tag identyfikowany ID, nazwa jest etykietą. Dla To Do: kolejność oryginalna, termin rosnąco albo trudność malejąco, ze stabilną kolejnością przy remisie. Brak terminu trafia za zadania z terminem. Daily zachowuje kolejność źródłową. Nie dopisywać zapamiętanego wyszukiwania, aby stare hasło nie ukrywało zadań po kolejnym wejściu.

**Kryteria akceptacji:** filtr tagu łączy się z istniejącym statusem i zakresem; „Wyczyść filtry” przywraca jawne wartości domyślne; po wejściu widać aktywne filtry. Ustawienia zachowują się osobno dla obu typów i kont oraz są pobierane na drugim urządzeniu. Usunięty tag nie pozostawia niewidocznej blokady wyników. Błąd zapisu preferencji jest widoczny i pozwala nadal filtrować lokalnie bez udawania synchronizacji. Zapis filtra nie nadpisuje priorytetów T1.

**Zależności i blokady:** T1 — wspólny mechanizm preferencji konta. Brak otwartych decyzji.

**Weryfikacja:** przejście filtrów i sortowania na danych z brakującą datą oraz powtórzonymi nazwami tagów; kontrola ponownego wejścia, usunięcia tagu i zmiany konta. Proporcjonalne testy reguł sortowania i odczytu preferencji.

### T3 — Pokaż statystyki postaci i efekt wykonania zadania

**Cel i zakres:** kompaktowy panel poziomu, HP, MP, XP i złota, aktualizowany po scoringu. Po potwierdzonym wykonaniu zadania wyświetlić subtelny efekt sukcesu, a po potwierdzonym awansie — komunikat o nowym poziomie.

**Założenia do implementacji:** A4. BE korzysta z istniejącego mechanizmu nagłówków Habitiki i udostępnia minimalny odczyt statystyk bieżącego użytkownika; nazwa nowego endpointu pozostaje decyzją implementacyjną. Użyć oficjalnego odczytu `/user` i odpowiedzi scoringu, sprawdzając potrzebne pola i progi. Nie przekazywać pełnego profilu ani tokena do FE. Zachować potwierdzenie ukończenia To Do/Daily po scoringu. Błąd odczytu statystyk po udanym ukończeniu daje osobny stan nieaktualnych statystyk, bez ponownego scoringu.

**Kryteria akceptacji:**

- Panel pokazuje wartości z konta Habitica; odświeżenie i powrót do ekranu umożliwiają aktualizację po operacji w innym kliencie.
- Wykonanie i cofnięcie zadania aktualizują panel; błąd scoringu nie wyświetla sukcesu ani awansu.
- Awans działa także wtedy, gdy XP po osiągnięciu kolejnego poziomu jest liczbowo niższe. Brak pola/progu nie powoduje wymyślonej wartości paska.
- W pierwszej wersji komunikat potwierdza wykonanie i pokazuje aktualne statystyki; nie przypisuje arbitralnego „+15 XP” pojedynczej operacji na podstawie różnicy odczytów, którą mogły zmienić inne klienty.
- Ograniczenie ruchu usuwa dodatkową animację, a czytelny komunikat pozostaje dostępny. Nie pojawiają się blokujące okna po każdym kliknięciu.

**Zależności i blokady:** poza pierwszym pakietem; wymaga wybrania tego rozszerzenia w przyszłości. Weryfikacja dokładnego kontraktu statystyk i progów jest częścią zadania. T1 nie jest warunkiem — panel może działać przy obecnej liście.

**Weryfikacja:** test kontraktu BE bez ujawniania danych konta; scenariusze wykonania, cofnięcia, awansu, nieudanej operacji i niedostępnych statystyk. Kontrola trybu ograniczonego ruchu.

### T4 — Dodaj Habits z właściwymi przyciskami „+” i „−”

**Cel i zakres:** obsłużyć powtarzalne zachowania bez przechodzenia do oficjalnego klienta, np. „szklanka wody” albo „10 minut czytania”. Osobna zakładka Habits, odczyt istniejących nawyków i scoring dozwolonych kierunków.

**Założenia do implementacji:** rozszerzyć FE o `habits` i mapowanie BE o `up`, `down` oraz potrzebne liczniki. Habit nie otrzymuje checkboxa ukończenia. Kierunek „−” jest negatywnym scoringiem, nie funkcją cofnięcia „+”. BE weryfikuje właściciela, typ i dozwolony kierunek. W trakcie zapisu blokować przyciski danego nawyku. Po niejednoznacznym błędzie odpowiedzi nie ponawiać automatycznie operacji; odświeżyć dane i wskazać niepewny wynik. Nie deklarować pełnej ochrony przed duplikacją bez gwarancji po stronie zewnętrznego API.

**Kryteria akceptacji:** widać tylko dozwolone przyciski; kolejne świadome kliknięcia po zakończeniu operacji mogą zaliczać kolejne powtórzenia; podwójne kliknięcie podczas żądania nie wysyła drugiego żądania z tego widoku. Nie ma akcji „Cofnij” sugerującej, że ujemny scoring jest odwróceniem dodatniego. Wynik jest zgodny z Habitiką; nieudana lub niepewna odpowiedź jest czytelna. Istniejące To Do i Daily nadal korzystają ze swoich reguł.

**Zależności i blokady:** poza pierwszym pakietem; wymaga przyszłego wyboru Habits. T3 opcjonalnie pokazuje efekt na postaci. Tworzenie/edycja Habits poza zakresem tego zadania.

**Weryfikacja:** nawyki dodatnie, ujemne i dwukierunkowe; wielokrotne użycie, podwójne kliknięcie i utrata odpowiedzi. Test walidacji kierunku także po stronie BE.

### T5 — Obsłuż checklisty wewnątrz To Do i Daily

**Cel i zakres:** rozwinąć zadanie i wykonać jego małe kroki, np. „Trening → rozgrzewka, ćwiczenia, rozciąganie”. W pierwszej wersji tylko istniejące pozycje checklisty.

**Założenia do implementacji:** rozszerzyć model i mapowanie BE o ID, treść i stan pozycji. Oficjalne API oferuje zarówno przełączenie pozycji, jak i aktualizację jej docelowego `completed`; preferować ustawianie docelowego stanu po zweryfikowaniu ograniczeń API. Wykorzystać obecny wiersz listy jako punkt rozwijania szczegółów. Nie kończyć automatycznie całego zadania po ostatniej pozycji. Uwzględnić blokady Daily i zadań grupowych przy ustalaniu dostępności zapisu. Scoring całego zadania jest osobną operacją.

**Kryteria akceptacji:** rozwinięcie pokazuje np. „2/4 kroki”; po zmianie i ponownym pobraniu stan odpowiada Habitice. Błąd zapisu nie udaje wykonania pozycji. Zmiana checklisty nie wysyła scoringu całego zadania. Można osobno wykonać zadanie ze częściowo ukończoną checklistą zgodnie z zasadami Habitiki. Równoległe żądania nie nadpisują nowszego stanu starszą odpowiedzią; rozwijanie i pozycje są dostępne klawiaturą.

**Zależności i blokady:** poza pierwszym pakietem; wymaga przyszłego wyboru checklist. Dokładne ograniczenia zapisu w Daily i grupach do potwierdzenia w implementacji. Niezależne od T1–T4.

**Weryfikacja:** To Do i Daily z pustą, częściową i pełną checklistą; ponowienie ustawienia tego samego stanu; błąd API oraz osobne ukończenie zadania. Kontrola zachowania w oficjalnym kliencie.

### T6 — Udostępnij własne nagrody i cel oszczędzania złota

**Cel i zakres:** pokazać własne nagrody już skonfigurowane w Habitice, np. „wieczór z grą za 30 złota”, ich koszt i możliwość wykupienia. Pozwolić wyróżnić jedną nagrodę jako cel, z informacją, ile złota jeszcze brakuje.

**Założenia do implementacji:** nowe kontrakty FE/BE dla `rewards`, odczyt aktualnego złota i scoring nagrody zgodny z API Habitiki. Utworzenie i edycja nagród zostają w oficjalnym kliencie w pierwszej wersji. Wyróżnienie celu korzysta z A3. Nagrody nie mają semantyki ukończenia To Do. Kliknięcie jawnie informuje o koszcie; operacja wymaga świadomego uruchomienia, a BE sprawdza typ i wynik API. Nie stosować automatycznych ponowień po utracie odpowiedzi.

**Kryteria akceptacji:** koszt i saldo pochodzą z Habitiki; przy niewystarczającym saldzie zakup jest niedostępny, a odmowa API odświeża informację. Po zakupie aktualizuje się saldo, bez lokalnego naliczania własnej waluty. W trakcie żądania nie da się przypadkowo kupić drugi raz. Niepewny wynik nie daje komunikatu o pewnym zakupie ani przycisku automatycznego ponowienia. Kolejny świadomy zakup tej samej nagrody pozostaje możliwy. Usunięcie wybranego celu w Habitice czyści nieaktualne wyróżnienie.

**Zależności i blokady:** poza pierwszym pakietem; wymaga przyszłego wyboru nagród. T3 dla wspólnego odczytu statystyk; T1/A3 dla zapisu wyróżnionego celu przez konto.

**Weryfikacja:** dostępna nagroda, za mało złota, zmiana salda w innym kliencie, podwójne kliknięcie i utrata odpowiedzi. Test rozdzielenia zakupu od ukończenia zadania.

### T7 — Uruchamiaj Pomodoro przy zadaniu i zachowuj sesję na koncie

**Cel i zakres:** przy istniejącym To Do lub dostępnym Daily uruchomić Pomodoro, widzieć aktywne zadanie i pozostały czas, pauzować, wznawiać, kończyć wcześniej lub anulować fazę. Zapewnić zapis sesji na backendzie, odtworzenie po ponownym wejściu i dostęp z drugiego urządzenia.

**Założenia do implementacji:** U1, A3 oraz A6–A8. Wykorzystać uwierzytelnienie i obecny identyfikator użytkownika aplikacji. Nowe sesje przechowują właściciela, ID i typ zadania Habitica, migawkę nazwy, fazę, stan, zaplanowaną długość oraz przedziały pracy/pauzy. Nazwy modeli i endpointów są decyzją implementacyjną — obecnie ich nie ma. Baza wymusza jedną aktywną sesję na konto; zmiany używają wersji/stanu i identyfikatora operacji, tak aby powtórzony start/stop nie tworzył duplikatu. Zakończenie fazy jest wyliczalne z zapisanych czasów także bez otwartej karty i nie wymaga zadania cyklicznego. Utrata połączenia pokazuje brak potwierdzenia; potwierdzony stan odzyskujemy z serwera. Odliczanie na ekranie jest prezentacją, nie źródłem zapisanego czasu.

Odczyt sesji, rozpoczęcie kolejnej fazy i odczyt podsumowania T8 rozliczają upłynięty koniec fazy dokładnie raz, z czasem końca równym zaplanowanemu terminowi. Dzięki temu zamknięcie karty nie wymaga działającego timera w tle i nie pomija ukończonej pracy po powrocie do dashboardu.

**Kryteria akceptacji:**

- „Skup się” przy zadaniu rozpoczyna fazę pracy, pokazując jego nazwę i czas. Aktywny timer pozostaje dostępny po przejściu między listą a dashboardem.
- Początkowo praca trwa 25 minut, przerwa 5 minut; własne długości zapisują się na koncie. Aktualizacja ustawień nie zmienia już rozpoczętej fazy.
- Pauza zatrzymuje naliczanie. Wznowienie zachowuje pozostały czas; wcześniejsze zakończenie zapisuje tylko przepracowaną część. Anulowanie nie zwiększa sumy pracy.
- Po zamknięciu i otwarciu karty sesja odpowiada czasowi serwera, nie zaczyna od nowa i nie trwa ponad zaplanowaną długość. Rozpoczęcie przerwy i kolejnej fazy pracy wymaga kliknięcia.
- Drugie urządzenie po wejściu/odzyskaniu aktywności pokazuje tę samą sesję. Jednoczesne próby startu lub zakończenia nie tworzą drugiej aktywnej sesji ani podwójnego zapisu czasu; konflikt odświeża stan i jest wyjaśniony.
- Zakończenie Pomodoro nie punktuje Habitiki. Osobna akcja wykonania korzysta z obecnego endpointu i jego ograniczeń; awaria Habitiki nie usuwa już zapisanego czasu. Usunięcie zadania poza aplikacją nie usuwa historii sesji i uniemożliwia jego wykonanie.
- Akcje wymagają zalogowania i działają tylko na sesjach właściciela. Timer nie emituje odczytu każdej sekundy przez czytnik ekranu; kluczowe zmiany stanu mają dostępny komunikat. Powiadomienia systemowe nie są wymagane.

**Zależności i blokady:** T1 — priorytety, miejsce akcji w widoku dnia i zapis preferencji konta. T2 nie blokuje T7. Brak pytań blokujących; A6–A8 opisują proponowane reguły pierwszej wersji.

**Weryfikacja:** testy przejść stanów i naliczania czasu z kontrolowanym zegarem, pauzy, wcześniejszego końca, planowanego końca przy zamkniętej karcie, konfliktów i ponowień; test izolacji kont. Ręczna sesja w dwóch kartach/urządzeniach oraz wykonanie zadania po zapisaniu czasu przy działającej i niedostępnej Habitice.

### T8 — Pokaż zapisane minuty pracy i działający cel dzienny

**Cel i zakres:** połączyć sesje Pomodoro z dashboardem i istniejącymi ustawieniami celu minut. Pokazać dzisiejsze minuty, postęp do celu oraz zapisane sesje powiązane z zadaniami. Uzupełnić brakujące API i zapis celów potwierdzone w U9.

**Założenia do implementacji:** dodać uwierzytelnione `GET/PUT /api/user/goals` zgodne z istniejącym `UserService`: odpowiedź zawiera `message` i `goals` z czterema znanymi polami. Zapisać cele na koncie; brak ustawionego celu zwraca `null`. Cel minut: liczba całkowita 1–1440 lub `null`; cele liczby Daily/To Do: dodatnia liczba całkowita lub `null`; regularność: 1–7 lub `null`. Odczyt sum i sesji dotyczy wyłącznie właściciela. Sumować czas ukończonych/zapisanych faz pracy T7 w sekundach, dzieląc przedziały na dni w `Europe/Warsaw`; dopiero wynik do prezentacji zaokrąglić w dół do pełnych minut. Pauzy, przerwy, anulowane i trwające fazy nie zwiększają wyniku. Dla sesji przez północ każda część zasila odpowiedni dzień. Uwzględnić zmiany czasu letniego. Suma wynika z zapisanych sesji, a nie dopisywania minut przy każdym odświeżeniu.

**Kryteria akceptacji:**

- Ustawienie celu minut i pozostałych istniejących celów zapisuje się, wraca po ponownym wejściu oraz na drugim urządzeniu; obce konto nie może ich odczytać ani zmienić. Nieprawidłowe wartości są odrzucane przez backend z czytelnym błędem.
- Po zapisaniu 25 minut pracy i 5 minut przerwy wynik wynosi 25 minut. Sesje 2 × 30 sekund dają razem 1 minutę. Pauza i anulowanie nie zwiększają sumy.
- Zapis fazy aktualizuje dzisiejszy wynik i postęp dashboardu; ponowienie zapisu lub odświeżenie nie dodaje tych samych minut drugi raz.
- Przy celu 90 minut i zapisanych 25 minutach widać „25/90 min” oraz „Zostało 65 min”. Brak celu daje wynik minut i akcję ustawienia celu. Przekroczenie celu pokazuje rzeczywisty wynik, a pasek kończy się na 100%.
- Zapisana praca od 23:50 do 00:10 bez pauz daje po 10 minut w każdym dniu; dzień Daily nie jest używany do rozliczania czasu. Widok podaje strefę raportowania.
- Lista sesji pokazuje nazwę zadania z chwili rozpoczęcia, czas i długość pracy także po późniejszym usunięciu zadania. Odczyt i podsumowanie używają tego samego zakresu dat oraz reguł.
- Awaria odczytu czasu lub celów pokazuje błąd i ponowienie, bez przedstawiania braku danych jako zera pracy. Istniejące pozostałe cele zachowują swoje pola i znaczenie.

**Zależności i blokady:** T7 — trwałe dane sesji. Przygotowanie zapisu celów można rozpocząć niezależnie; pełna weryfikacja wymaga T7. Brak otwartych decyzji.

**Weryfikacja:** test kontraktu celów i dostępu kont, agregacji przedziałów, pauz, przerw, duplikacji i granicy dnia (w tym zmiany czasu). Ręczna ścieżka: ustaw cel → uruchom Pomodoro → zapisz pracę → sprawdź dashboard i drugie urządzenie. Na koniec kompilacja FE/BE oraz odpowiednie testy zmienionych obszarów.

## Kolejność i zależności

- Proponowana kolejność dostarczania: T1 → T2 → T7 → T8. Najpierw można korzystać z widoku dnia i własnych filtrów, następnie z Pomodoro i rozliczenia celu.
- Zależności techniczne pierwszego pakietu: T1 → T2, T1 → T7 → T8. T2 i T7 są niezależne po T1; zapis celów z T8 można przygotować przed ukończeniem T7.
- T3–T6 nie blokują pierwszego pakietu. Ewentualne przyszłe T6 korzysta z T3 i preferencji T1.

## Pomysły na dalszą rozmowę — poza zakresem kart

- **Rutyny „Rano / Wieczór”:** wyświetlanie Daily w kolejności dopasowanej do pory dnia. Przed planem ustalić, czy używamy tagów Habitiki, czy lokalnych przypisań, i czy chodzi wyłącznie o widok, czy także przypomnienia.
- **Przegląd tygodnia i serie:** wskazanie regularności i postępu. Warunek: ustalenie definicji dnia, pełności źródła historii oraz rozliczenia cofnięć. Obecne limity zdarzeń i dodatnie wpisy kalendarza nie wystarczają do niezawodnych serii.
- **Szybkie dodawanie To Do:** zapis pomysłu bez przechodzenia do Habitiki. Osobny mały zakres, jeśli częstym problemem okaże się tworzenie zadań. Przed planem ustalić minimalne pola i obsługę niepewnej odpowiedzi tworzenia.

## Rozstrzygnięcia i konkretne ograniczenia

- **Q1 — Rozstrzygnięte:** użytkownik wskazał mniej klikania i wygodniejszy dzień oraz połączenie Habitiki z zadaniami i czasem pracy.
- **Q2 — Rozstrzygnięte:** użytkownik wymaga synchronizacji priorytetów i ustawień przez konto.
- **Q3 — Rozstrzygnięte:** użytkownik wybrał Pomodoro zamiast stopera. Konkretne reguły A6–A8 to proponowany zakres pierwszej wersji; nie wymagają kolejnej rundy zatwierdzania planu. Brak pozostałych pytań blokujących pierwszy pakiet.
- **Historia:** BE `/history` w sprawdzonym routerze nie ma `authenticateToken`, a model `TaskEvent` nie przechowuje właściciela; webhook filtruje jedno `HABITICA_USER_ID` z konfiguracji. Rozszerzanie historii do danych per konto wymaga najpierw przypisania właściciela, dostępu i strategii dla starych wpisów. To konkretna zależność przyszłego przeglądu tygodnia; nie wymusza rozszerzania obecnego pakietu o przebudowę historii.
- **Dokładne dzienne wyniki:** BE `getDailyStats` zlicza obecny stan ukończonych To Do, bez filtrowania daty ukończenia. Parametr daty nie robi z tego historycznego podsumowania. W T1 pokazujemy aktualny stan listy i Daily, bez obietnicy liczby „To Do wykonanych dzisiaj”. Dokładny licznik wymaga osobnego źródła danych i zakresu.
- **Równoległe zmiany:** oficjalny klient i kilka instancji aplikacji mogą zmienić te same dane. Odświeżanie i blokada przycisku ograniczają niespójności, lecz nie zapewniają globalnie dokładnie jednego scoringu.

## Źródła zewnętrzne

Sprawdzone 2026-10-16 w oficjalnym kodzie Habitiki; szczegóły kontraktu trzeba ponownie porównać przy implementacji:

- [Kontroler zadań](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/tasks.js) — typy zadań, kierunki Habits, koszt własnej nagrody, scoring zwracający statystyki i operacje checklisty.
- [Kontroler użytkownika](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/user.js) — odczyt `/user` oraz pola statystyk i progów używane przez klienta.
- [Logika scoringu](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js) — Habits naliczane wielokrotnie, wpływ checklisty oraz pobieranie złota za nagrodę.

## Kontrola kompletności

Pierwszy wybrany kierunek U1 pokrywają T1–T2; drugi T7–T8. Wybór Pomodoro pokrywa T7, synchronizację konta T1/T2/T7/T8, a brakujące API celów T8. Karty T3–T6 są wyraźnie poza pierwszym pakietem. Każda karta ma rezultat, kryteria, zależności i weryfikację; zależności nie tworzą cyklu. Użytkownik zatwierdził kierunki, Pomodoro i synchronizację, a pozostałe reguły są oznaczone jako propozycje. Przygotowanie dokumentu nie oznacza rozpoczęcia implementacji.
