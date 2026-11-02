# Dziennik postępów Habitica To Do — plan implementacji

Status planu: **gotowy do implementacji**  
Data: **2026-11-02**

Źródło: [refinement dziennika postępów](../refinements/dziennik-postepow-zadania.md), status **doprecyzowany**. Plan obejmuje frontend w bieżącym repozytorium oraz backend w sąsiednim `task-manager-notion`. Gotowość oznacza kompletność planu, nie wykonanie prac.

## Wymagania wejściowe

Cel: umożliwić właścicielowi konta zapisywanie częściowych rezultatów pracy nad większym To Do i przeglądanie ich na osi czasu.

- **US1 — Zapisywanie postępu:** jako właściciel konta chcę dopisywać datowane opisy wykonanej pracy, opcjonalnie z czasem, aby zachowywać rezultaty przed ukończeniem całego zadania.
- **US2 — Przeglądanie przebiegu pracy:** jako właściciel konta chcę widzieć ostatnie wpisy w modalu i pełną historię na osobnej stronie, aby szybko sprawdzać ostatnie postępy i prześledzić przebieg zadania.
- **US3 — Poprawianie dziennika:** jako właściciel konta chcę edytować i usuwać wpisy oraz dopisywać zaległe postępy, aby dziennik odpowiadał wykonanej pracy.

Potwierdzony zakres:

- Wyłącznie To Do w Habitice; dziennik prywatny w ramach konta aplikacji.
- Wpis: wymagana data i opis, opcjonalny czas pracy. Domyślna data to dziś; dozwolone są daty wsteczne i wiele osobnych wpisów tego samego dnia.
- Modal szczegółów: szybkie dodawanie i ostatnie wpisy; przejście do pełnej historii tego samego zadania na osobnej stronie. Na stronie również można dodawać wpisy.
- Oś czasu według dat wykonanej pracy, z jedną grupą dla danego dnia. Wpisy można edytować i usuwać; oba widoki pokazują aktualne dane.
- Zapis trwały, także po odświeżeniu aplikacji. Ręcznie wpisany czas nie zmienia statystyk ani celów Pomodoro.
- Historia dostępna tylko dopóki zadanie istnieje w Habitice. Ukończenie istniejącego To Do nie blokuje odczytu ani edycji; usunięcie blokuje dostęp także przez bezpośredni URL.
- Brak dodatkowej listy dzienników i archiwum. Nie ustalono automatycznego kasowania danych po usunięciu zadania.

Poza zakresem: Daily, nawyki, Notion, współdzielenie, zasilanie statystyk Pomodoro oraz odczyt historii usuniętych zadań. Dziennik nie zastępuje istniejącej notatki zadania.

Kryteria produktowe z zachowaniem identyfikatorów oraz ich pokrycie znajdują się w tabeli na końcu dokumentu.

## Sprawdzony kontekst techniczny

- **U1 — Frontend:** Angular, standalone components, signals/RxJS, PrimeNG; istniejący `src/app/components/task-details/task-details.component.*` jest modalem szczegółów. `src/app/pages/habitica-tasks/habitica-tasks.component.*` wybiera zadanie po ID i integruje ten modal z listami To Do, Daily i Dzisiaj.
- **U2 — Routing:** `src/app/app.routes.ts` umieszcza trasy Habitica w `MainLayoutComponent` pod `AuthGuard`, warunkowo przez `isAppModuleEnabled('habitica')`. Nie ma jeszcze strony dziennika.
- **U3 — Backend:** Express, TypeScript, Mongoose/MongoDB i Zod. `api/index.ts` montuje `statsRouter` z `routes/habitica.routes.ts` pod `/api/habitica`. `middleware/auth.ts` ustala konto z JWT; `User` przechowuje dane integracji Habitica. Nie ma modelu ani endpointów dziennika.
- **U4 — Odczyt zadania:** `services/habitica.ts` ma `getHabiticaHeaders`, wewnętrzny `habiticaRequest` i odczyty pojedynczego `/tasks/:id`. `getFocusTask` dodatkowo odrzuca `completed: true`, dlatego nie nadaje się bezpośrednio do dziennika. Listy z `services/state-service.ts` i filtry frontendu nie stanowią dowodu istnienia ani usunięcia pojedynczego zadania.
- **U5 — Zmiana konta i integracji:** frontend udostępnia `AuthService.authChanges$` oraz `UserService.integrationChanges$`. `HabiticaHistoryService` pokazuje wzorzec unieważniania odczytów; `FocusStatisticsService` ma wzorzec stronicowania. Nowy stan musi reagować na zmianę integracji również bez zmiany JWT.
- **U6 — Daty i prezentacja:** istnieje `src/app/utils/habitica-date.ts` z `warsawDate`; aplikacja posługuje się `Europe/Warsaw`. Modal korzysta z tokenów kolorów i PrimeNG Dialog, ma obsługę fokusu i zamykania.
- **U7 — Weryfikacja:** backend używa `node:test` z `tsx`, ma `npm run check` i `npm test`; dostępny jest wzorzec testów MongoDB przez `mongodb-memory-server`. Frontend używa Jasmine/Karma, ma `npm test`, `npm run build` i automatyczną kontrolę artefaktu po buildzie.

## Wspólne założenia do implementacji

Poniższe wybory są propozycjami technicznymi mieszczącymi się w wymaganiach, a nie dodatkowymi decyzjami produktowymi. Nazwy nowych plików i endpointów są proponowane; nie opisują obecnego API.

- **A1 — Trwałość i własność:** osobna kolekcja, proponowany model `TaskProgressEntry`. Powiązanie wpisu obejmuje właściciela aplikacji, identyfikator aktualnie podłączonego konta Habitica i ID To Do. Właściciel oraz kontekst integracji pochodzą z serwera. Nie zapisywać wpisów jako `TaskEvent`, `FocusSession` ani zawartości `notes` w Habitice. Nie dodawać procesu automatycznego kasowania dzienników.
- **A2 — Dane:** `workDate` jako data kalendarzowa `YYYY-MM-DD`, `description` jako zwykły tekst wielowierszowy, `durationMinutes` jako opcjonalna dodatnia całkowita liczba minut; puste pole czasu oznacza brak wartości. `createdAt` i `updatedAt` opisują zapis, a nie dzień pracy. Walidacja daty ma wykrywać nieistniejące dni. Domyślne „dziś” wyznaczać według `Europe/Warsaw`; zapisanej daty pracy nie przeliczać przez UTC.
- **A3 — Kontrakt API:** proponowane `GET/POST /api/habitica/tasks/:taskId/progress` oraz `PUT/DELETE /api/habitica/tasks/:taskId/progress/:entryId`. GET zwraca minimalny kontekst zadania (`id`, nazwa, ukończenie), wpisy i `nextCursor`. POST/PUT zwracają potwierdzony wpis; DELETE potwierdza usunięcie. Każda operacja wymaga JWT i aktualnego sprawdzenia dostępności To Do przez Habitica.
- **A4 — Odczyt dłuższej historii:** stronicowanie kursorem po `workDate`, `createdAt` i ID malejąco, z odpowiadającym indeksem poprzedzonym polami własności i zadania. Proponowany podgląd: trzy ostatnie wpisy; strona: początkowo 20 i „Pokaż wcześniejsze”. Oś układa pobrane dni od najstarszego do najnowszego i pozwala wczytać całą historię. Wpisy tego samego dnia, także rozdzielone granicą stron API, muszą trafić do jednej grupy. Zmiana wpisu unieważnia poprzednie kursory i podgląd tego zadania.
- **A5 — Obsługa zapisu:** wspólny formularz na stronie i wewnątrz modalu, bez kolejnego modalu. Zapis z jawnym przyciskiem; nieudany zapis zachowuje wprowadzoną treść i umożliwia ponowienie. Blokada ponownego wysłania w trakcie zapisu oraz identyfikator operacji tworzenia, zachowywany przy ponowieniu, chronią przed przypadkowym duplikatem. Dwa świadomie dodane wpisy, nawet identyczne, pozostają odrębnymi wpisami.
- **A6 — Prezentacja:** wykorzystać istniejące tokeny i komponenty; pozioma oś na komputerze i pionowa na telefonie realizują rekomendację z refinementu. Opisy renderować jako tekst. Układ ma obsługiwać długie opisy i wiele wpisów bez nakładania kart, a wszystkie akcje muszą być dostępne z klawiatury.
- **A7 — Dostępność i odświeżanie:** weryfikować zadanie przy wejściu/ponownym otwarciu, pobieraniu dalszych wpisów, zmianach danych i powrocie do aktywnej karty. Potwierdzony brak zadania blokuje odczyt oraz modyfikacje i usuwa wcześniej wyświetloną historię z widoku. Błąd integracji lub sieci oznacza stan błędu z możliwością ponowienia, a nie informację o usunięciu ani polecenie skasowania danych. Zmiana konta lub integracji czyści widoczny dziennik i szkic oraz unieważnia odpowiedzi wcześniejszego kontekstu. Nie jest potrzebna osobna infrastruktura czasu rzeczywistego.

## Zadania do implementacji

### T1 — Dodać weryfikowany odczyt To Do dostępnego dla dziennika

**Cel i zakres:** przygotować po stronie backendu odczyt pojedynczego To Do, który sprawdza kontekst konta, obsługuje zadania ukończone i rozróżnia brak zadania od awarii. To zależność wszystkich operacji dziennika, również przy bezpośrednim wejściu na stronę.

**Pokrywane wymagania:** umożliwia US1-AC1, US2-AC4, US2-AC5 oraz US3-AC4; pełny odbiór tych kryteriów wymaga T2 i odpowiedniego widoku.

**Założenia do implementacji:** U3–U4, A3 i A7. W `services/habitica.ts` wykorzystać istniejące nagłówki integracji i odczyt pojedynczego zadania; dodać funkcję przeznaczoną dla dziennika. Zachować reguły `getFocusTask` dla Pomodoro. Sprawdzać ID, typ `todo` i uprawniony kontekst konta Habitica. Zwracać tylko dane potrzebne dziennikowi, bez kluczy integracji.

**Kryteria akceptacji zadania:**

- Odczyt własnego istniejącego To Do działa dla `completed: false` i `completed: true`; nie akceptuje Daily ani innego typu zadania.
- Obce/niedostępne zadanie nie udostępnia danych dziennika. Kontrola nie opiera się na aktualnej liście ani jej filtrach.
- Potwierdzony brak jest odróżnialny od timeoutu, limitu zapytań, błędu serwera i błędnych danych integracji. Zewnętrzne 401 Habitiki nie jest traktowane jako wygaśnięcie JWT aplikacji.
- Pomodoro zachowuje dotychczasową blokadę startu dla ukończonego zadania.

**Zależności i blokady:** brak poprzedników i pytań blokujących. Nie wymaga nowych uprawnień ani nowej integracji.

**Weryfikacja:** testy odczytu ze stubem `fetch` i danych `User`: otwarte/ukończone To Do, zły typ, obce konto, 404, 429, timeout i błąd integracji; istniejące testy Habitica/Pomodoro dla zachowania dotychczasowych reguł.

### T2 — Dodać trwały zapis i chronione API wpisów postępu

**Cel i zakres:** utworzyć model, walidację, serwis i trasy odczytu, dodawania, edycji oraz usuwania wpisów. Podłączyć trasy pod istniejące `/api/habitica`. Dostarczyć kompletny kontrakt dla obu widoków.

**Pokrywane wymagania:** backend dla US1-AC1–US1-AC6, US2-AC2–US2-AC5 i US3-AC1–US3-AC4.

**Założenia do implementacji:** U3 i A1–A5, A7. Proponowane nowe pliki: `models/TaskProgressEntry.ts`, serwis i kontrakt w `services/`, router w `routes/`. Każdy odczyt i zapis filtruje właściciela, kontekst integracji oraz zadanie; edycja/usuwanie dodatkowo ID wpisu. Parametry identyfikatorów i dane wejściowe sprawdzać przez Zod. Wpisy nie mają unikalności po dacie ani opisie. Własny identyfikator operacji tworzenia ma ograniczenie unikalności w bazie, aby ponowienie nie tworzyło duplikatu.

**Kryteria akceptacji zadania:**

- POST zapisuje datę i niepusty opis z czasem lub bez niego; GET odtwarza dane z bazy po nowym żądaniu. Dwa odrębne wpisy tego samego dnia nie nadpisują się.
- Data wsteczna jest zachowana jako dzień pracy; odpowiedzi są stabilnie uporządkowane i stronicowane. Przejście przez wszystkie strony nie pomija wpisów, także przy wspólnej dacie i czasie utworzenia.
- PUT aktualizuje datę, opis i opcjonalny czas; umożliwia również wyczyszczenie czasu. DELETE usuwa tylko wskazany wpis właściwego konta i zadania.
- Każda operacja korzysta z T1: ukończone To Do jest obsługiwane, usunięte zadanie nie udostępnia wpisów ani możliwości ich zmiany. Brak zadania nie uruchamia kasowania przechowywanej historii.
- Brak JWT i próby odczytu/zmiany cudzego wpisu są odrzucane; dane właściciela i integracji z treści żądania nie wpływają na wybór konta.
- Operacje nie tworzą sesji Pomodoro ani zdarzeń wykonania zadania i nie zmieniają celów, statystyk ani notatki Habitica.

**Zależności i blokady:** T1. Uzgodnić proponowany kontrakt A3 w kodzie i typach przed integracją frontendu; jest to zadanie techniczne, bez potrzeby nowej decyzji produktowej.

**Weryfikacja:** testy API/serwisu dla CRUD, walidacji, daty wstecznej, izolacji dwóch kont i zadań oraz braku zadania. Integracyjny scenariusz na izolowanej MongoDB sprawdza trwałość, indeks identyfikatora operacji, ponowienie tworzenia i kursor. Habitica pozostaje atrapą; sprawdzić także, że dane Pomodoro nie są zmieniane.

### T3 — Przygotować wspólny stan dziennika i formularz wpisu

**Cel i zakres:** dodać typy odpowiedzi, klienta API oraz wspólny formularz tworzenia/edycji, używany przez modal i stronę. Stan ma obsługiwać podgląd, pełną historię, grupowanie dni, odświeżanie po operacjach oraz zmianę konta i zadania.

**Pokrywane wymagania:** wspólna część US1-AC2–US1-AC6, US2-AC2–US2-AC5 i US3-AC1–US3-AC4. Widoczny przebieg użytkownika dostarczają T4 i T5.

**Założenia do implementacji:** U5–U6 i A2–A7. Proponowane nowe modele i serwis w `src/app/models/` i `src/app/services/`, komponent formularza w `src/app/components/`. Wykorzystać `HttpClient`, signals/RxJS, Angular Forms i `warsawDate`. Nie łączyć stanu dziennika ze statystykami skupienia. Wspólny mechanizm unieważniania odczytów ma uwzględniać JWT, zmianę integracji, ID zadania i zmiany wpisów.

**Kryteria akceptacji zadania:**

- Formularz domyślnie podaje dziś, przyjmuje datę wsteczną, opis i opcjonalny czas; tryb edycji wczytuje wszystkie dane wybranego wpisu. Anulowanie nie zmienia zapisanego wpisu.
- Zapisy mają osobny stan oczekiwania i błędu; nieudana operacja nie jest pokazywana jako sukces ani nie usuwa szkicu. Właściwe ponowienie tworzenia używa tego samego identyfikatora operacji.
- Odczyt rozróżnia ładowanie, brak wpisów, błąd pobierania i niedostępne zadanie. Po potwierdzeniu usunięcia zadania wcześniej pobrane wpisy przestają być widoczne.
- Grupy wynikają z `workDate`, nie z czasu utworzenia. Ten sam dzień z kilku stron API ma jedną grupę, a wpis nie jest wyświetlany podwójnie.
- Dodanie, edycja, przeniesienie na inną datę i usunięcie odświeżają dane właściwego zadania w obu trybach. Zmiana konta/integracji czyści dane i formularz; spóźniona odpowiedź wcześniejszego kontekstu ich nie przywraca.

**Zależności i blokady:** kontrakt T2; integracja z rzeczywistym backendem po T2. Sam formularz i typy można przygotować po ustaleniu kontraktu, korzystając z atrap.

**Weryfikacja:** testy klienta HTTP i formularza dla braku czasu, edycji/wyczyszczenia czasu, błędu i ponowienia, stronicowania z podzielonym dniem, przeniesienia daty oraz unieważniania po zmianie konta/integracji bez zmiany tokenu. Sprawdzić domyślną datę przy granicy dnia warszawskiego.

### T4 — Udostępnić szybkie wpisy i ostatnie postępy w modalu

**Cel i zakres:** rozszerzyć istniejący `TaskDetailsComponent` i integrację z `HabiticaTasksComponent` o sekcję postępów To Do: podgląd ostatnich wpisów, formularz i przejście do pełnej historii. Udostępnić edycję/usuwanie wpisów pokazanych w podglądzie przez mechanizmy z T3.

**Pokrywane wymagania:** US1-AC1–US1-AC6, US2-AC1, US2-AC4–US2-AC5 oraz US3-AC1–US3-AC4 w podglądzie modalu.

**Założenia do implementacji:** U1, U6 i A4–A7. Zachować aktualne informacje zadania, notatkę i zmianę trudności. Nową sekcję podłączyć we wszystkich miejscach otwierających szczegóły To Do, również w Dzisiaj. Daily nie ma formularza ani sekcji dziennika. Przycisk pełnej historii kieruje do zadania wybranego po ID, niezależnie od filtrowania listy.

**Kryteria akceptacji zadania:**

- W otwartym i ukończonym istniejącym To Do można dodać postęp bez opuszczania modalu; po zapisie właściwy podgląd jest aktualny. Wpis z datą wsteczną jest dostępny w pełnej historii, nawet jeżeli nie mieści się w podglądzie ostatnich wpisów.
- Podgląd pokazuje ostatnie wpisy z datą, opisem i opcjonalnym czasem; edycja i usunięcie dotyczą wybranego wpisu.
- „Zobacz całą historię” otwiera stronę właściwego To Do. Działające przejście odbiera się po połączeniu z T5.
- Daily nie pobiera danych dziennika. Filtrowanie listy nie jest interpretowane jako usunięcie zadania.
- Po ponownym otwarciu modal pobiera aktualne dane; zmiana konta lub integracji nie pozostawia danych poprzedniego kontekstu.
- Zamykanie i powrót fokusu, klawiatura, układ na telefonie oraz dotychczasowe akcje trudności/ukończenia działają także z nową sekcją.

**Zależności i blokady:** T3, działający backend T2 do odbioru; T5 do weryfikacji przejścia na pełną historię. T5 nie jest poprzednikiem implementacji samego modalu.

**Weryfikacja:** rozszerzyć istniejące testy strony Habitica o zapis, edycję, usuwanie, brak dziennika dla Daily, Dzisiaj i zmianę konta/integracji. Przejść modal na komputerze i telefonie, także klawiaturą, oraz sprawdzić istniejące zachowanie wyboru trudności i zamykania.

### T5 — Zbudować stronę pełnej historii z osią czasu

**Cel i zakres:** dodać stronę historii pojedynczego To Do, responsywną oś pogrupowaną według dnia oraz operacje dodawania, edycji i usuwania. Zapewnić wejście z modalu i bezpośredniego adresu, bez osobnej listy dzienników.

**Pokrywane wymagania:** US1-AC2–US1-AC6, US2-AC1–US2-AC5 oraz US3-AC1–US3-AC4 w pełnej historii.

**Założenia do implementacji:** U2 i A3–A7. Proponowana trasa `habitica-tasks/:taskId/progress` w obecnej grupie Habitica, pod istniejącą ochroną logowania. Proponowany komponent strony w `src/app/pages/task-progress/`. Dane zadania i wpisów pobierać po ID z API T2; stan wcześniejszej listy ani otwartego modalu nie jest wymagany. Wykorzystać formularz i stan T3. Widok zawiera nazwę zadania i powrót do listy zadań Habitica.

**Kryteria akceptacji zadania:**

- Wejście z modalu, otwarcie bezpośredniego URL i odświeżenie strony pokazują dziennik właściwego To Do, także ukończonego, o ile nadal istnieje.
- Pełna historia pozwala dotrzeć do wszystkich wpisów. Kolejne wczytanie scala wpisy tego samego dnia w jedną grupę; oś pokazuje właściwe daty, opisy i opcjonalny czas.
- Dodanie jest dostępne także bez wpisów. Edycja daty przenosi wpis między grupami; usunięcie jednego wpisu zachowuje inne z tego dnia. Powrót do modalu pokazuje aktualny podgląd.
- Niedostępne zadanie nie pokazuje zapisanej wcześniej historii ani formularzy, a błąd integracji ma oddzielny stan umożliwiający ponowienie. Nie powstaje archiwum ani dodatkowa pozycja z listą dzienników.
- Dłuższe opisy i grupy wielu wpisów są czytelne na komputerze i telefonie. Formularze i akcje osi są dostępne z klawiatury; przewijanie osi nie powoduje przepełnienia całej strony.
- Działanie strony nie zależy od widoczności zadania w filtrach listy; zmiana konta lub integracji unieważnia dane, również po wcześniejszym wejściu z bezpośredniego adresu.

**Zależności i blokady:** T3 i T2 do pełnej integracji. Odbiór przejścia modal → strona → modal razem z T4.

**Weryfikacja:** testy routingu i komponentu dla bezpośredniego adresu, zmiany ID, dziennika pustego/ukończonego/usuniętego zadania, błędu integracji i kolejnych stron wpisów. W przeglądarce przejść dodanie → edycję daty/opisu/czasu → usunięcie → ponowne otwarcie modalu, przy szerokościach komputerowej i około 390 px.

## Kolejność i zależności

1. **T1 → T2:** odczyt uprawnionego, istniejącego zadania, następnie model i API dziennika.
2. **T3:** po ustaleniu kontraktu w T2 można przygotowywać formularz i klienta na atrapach; odbiór integracji wymaga zakończonego T2.
3. **T4 i T5:** mogą powstawać niezależnie po T3. Przejście między widokami i ich spójność odbiera się po zakończeniu obu.

Po połączeniu zadań wykonać jeden scenariusz obejmujący oba repozytoria: dwa wpisy jednego dnia, wpis z datą wsteczną, wpis z czasem i bez czasu, zmianę daty, usunięcie jednego wpisu, odświeżenie strony oraz powrót do modalu. Następnie sprawdzić ukończone i usunięte To Do, obce konto i błąd Habitiki. Skontrolować, że wynik Pomodoro i cel minut nie uległy zmianie.

Końcowa kontrola implementacji: odpowiednie testy backendu i `npm run check`; odpowiednie testy frontendowe przez `npm test -- --watch=false --browsers=ChromeHeadless` oraz `npm run build` z istniejącym sprawdzeniem artefaktu. Są to warunki odbioru planowanych zmian, nie wykonane już kontrole implementacji.

## Pokrycie kryteriów produktowych

Wiersz wskazuje łączny rezultat powiązanych zadań; ukończenie samej warstwy backendowej albo formularza nie spełnia jeszcze kryterium widocznego dla użytkownika.

| Kryterium źródłowe i wymagany rezultat | Zadania | Weryfikacja całości |
| --- | --- | --- |
| US1-AC1 — Dodawanie w szczegółach istniejącego To Do; brak funkcji dla Daily/Notion. | T1, T2, T4 | To Do i Daily w modalu; odrzucenie złego typu przez API. |
| US1-AC2 — Domyślnie dziś, wymagane data i opis, zapis bez czasu. | T2, T3, T4, T5 | Walidacja API i formularza; zapis z obu widoków. |
| US1-AC3 — Opcjonalny czas widoczny przy wpisie, bez wpływu na Pomodoro. | T2, T3, T4, T5 | Zapis i prezentacja czasu; porównanie statystyk/celu przed i po. |
| US1-AC4 — Wiele osobnych wpisów tego samego dnia, bez zastępowania wcześniejszych. | T2, T3, T4, T5 | Dwa świadome zapisy i jedna grupa dnia z dwoma wpisami. |
| US1-AC5 — Data wsteczna decyduje o miejscu wpisu w historii. | T2, T3, T4, T5 | Zapis zaległej pracy; kontrola grupy po odświeżeniu strony. |
| US1-AC6 — Trwałość po ponownym otwarciu i odświeżeniu, jeśli zadanie nadal istnieje. | T2, T3, T4, T5 | Odczyt z bazy i otwarcie obu widoków od nowa. |
| US2-AC1 — Ostatnie wpisy w modalu i przejście do osobnej strony pełnej historii. | T4, T5 | Przejście z modalu właściwego zadania, również ukończonego. |
| US2-AC2 — Wszystkie wpisy, kolejność według dat pracy, grupowanie dnia, opis i opcjonalny czas. | T2, T3, T5 | Wiele stron danych, w tym dzień podzielony kursorem i wpis bez czasu. |
| US2-AC3 — Dodawanie na stronie i aktualny podgląd w modalu. | T2, T3, T4, T5 | Zapis ze strony → powrót do modalu → kontrola danych. |
| US2-AC4 — Izolacja zadań i kont, również przy bezpośrednim adresie. | T1, T2, T3, T4, T5 | Próby odczytu drugim kontem i zmiana zadania/konta przy opóźnionej odpowiedzi. |
| US2-AC5 — Ukończone istniejące To Do obsługiwane; usunięte niedostępne także przez URL; bez listy dzienników. | T1, T2, T3, T4, T5 | Ukończenie, odczyt i zapis; następnie potwierdzony brak zadania i bezpośrednie wejście. |
| US3-AC1 — Edycja daty, opisu i opcjonalnego czasu widoczna w obu widokach. | T2, T3, T4, T5 | Edycja wszystkich pól, także wyczyszczenie czasu; ponowne otwarcie. |
| US3-AC2 — Zmieniona data przenosi wpis i usuwa go z poprzedniej grupy. | T2, T3, T4, T5 | Edycja daty między dniami po wczytaniu kilku stron historii. |
| US3-AC3 — Usunięcie pojedynczego wpisu z obu widoków, pozostawienie innych z tego dnia. | T2, T3, T4, T5 | Usunięcie jednego z dwóch wpisów tego samego dnia i odświeżenie. |
| US3-AC4 — Inne konto nie edytuje ani nie usuwa cudzych wpisów. | T1, T2, T3, T4, T5 | Żądania PUT/DELETE obcego konta i zmiana konta w otwartym widoku. |

## Ryzyka i granice wykonania

- **Dostępność Habitiki:** reguła dostępu tylko do istniejącego zadania wymaga sprawdzenia po stronie integracji; awaria lub limit zapytań mogą czasowo blokować dziennik. T1 i T3 rozróżniają ten stan od usunięcia; nie dodawać odczytu archiwalnego omijającego tę kontrolę.
- **Ukończone zadania:** bezpośrednie użycie `getFocusTask` złamałoby US2-AC5. T1 rozwiązuje tę zależność bez zmiany reguł Pomodoro.
- **Zmiana integracji i opóźnione odpowiedzi:** sama kontrola JWT nie wystarcza. T2 izoluje dane w bazie, a T3 unieważnia stan również po `integrationChanges$`.
- **Dni na granicy stron:** nie scalać wyłącznie całych gotowych kart. T3 i T5 grupują wpisy po dacie po połączeniu danych, aby nie dublować dnia ani nie gubić wpisów po edycji.

Brak otwartych pytań blokujących implementację. Szczegóły wyglądu formularza i osi można dopracować w T4/T5 w granicach A6, bez zmiany zakresu. Dokument refinementu pozostaje bez zmian.

## Realizacja — 2026-11-02

T1–T5 zaimplementowane w obu repozytoriach. Dziennik ma trwałe API, wspólny formularz, podgląd w modalu oraz osobną stronę z responsywną osią czasu. Zweryfikowano 69 testów backendu, test API na tymczasowej MongoDB, 125 testów frontendu, kontrolę typów, build i widok komputerowy/mobilny.

Opis gotowego zachowania, kontrakt API, granice weryfikacji oraz zrzuty znajdują się w [dokumencie implementacji](../implementations/dziennik-postepow/README.md).
