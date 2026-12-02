# Rutyny Habitica — plan implementacji

**Status planu:** gotowy do implementacji  
**Data:** 2026-11-28  
**Źródło:** [Rutyny — refinement](../refinements/rutyny-habitica.md), status **doprecyzowany**.

Gotowość oznacza kompletność planu, a nie wykonanie zadań. Plan obejmuje frontend
`task-manager-notion-frontend` i backend `task-manager-notion`.

## Realizacja etapowa — change-delivery

**Bieżący etap:** 3/4 — zaimplementowany, oczekuje na akceptację.  
**Akceptacje człowieka:** etap 1 i etap 2 zaakceptowane 2026-11-29; etap 3 nie został jeszcze przedstawiony.  
**Koder:** `gpt-6-luna`, reasoning `high`; jeden agent naraz.  
**Rundy poprawek bieżącego etapu:** 1/2.

**Rezultat:** T1 i T2 zrealizowane, etap 1 zaakceptowany 2026-11-29. T4 i część
T6 — widok CRUD i demo — są zaimplementowane i sprawdzone; etap 2 został
zaakceptowany 2026-11-29. Etap 3 — T3, T5 i pozostała część T6 — jest
zaimplementowany i sprawdzony, ale oczekuje na akceptację. T7 nie jest rozpoczęte.
[Raport etapu 1](../implementations/rutyny-habitica/etap-1-api.md)
oraz [raport etapu 3](../implementations/rutyny-habitica/etap-3-scoring.md)
zachowują kontrakt i dowody kontroli.

| Etap | Zadania | Działający rezultat i odbiór |
| --- | --- | --- |
| 1 | T1, T2 | API katalogu i dnia oraz CRUD kontenerów w MongoDB. Odbiór przez żądania API i testy: trwałość, kolejność, osobne konta, niedostępne przypisania. Bez nowego UI i bez scoringu. **Zaakceptowany 2026-11-29.** |
| 2 | T4, część T6 | Strona i demo Rutyn: menu, kontenery, wyszukiwarka, kolejność, liczniki i stany błędów. Odbiór desktop/mobile/klawiatura. **Zaakceptowany 2026-11-29.** |
| 3 | T3, T5, pozostała część T6 | **Oczekuje na akceptację.** Odhaczanie we wszystkich kontenerach, trwała ochrona scoringu, synchronizacja i reset dnia, także w demo. Odbiór scenariuszy wykonań, powrotu do karty i niepewnego wyniku. |
| 4 | T7 | Pełny przebieg na izolowanej MongoDB i kontrolowanej Habitica; E2E i końcowy odbiór AC1–AC11 oraz zgodnych wersji obu repozytoriów. |

Etap 1 można ocenić bez interfejsu, przez API i integracje. W etapach UI wykorzystać
`ButtonComponent`, `FormFieldComponent`, wzorzec PrimeNG Dialog, wspólny layout
i tokeny `src/assets/scss/_variables.scss` oraz reguły `docs/best-practices.md`.
Przed udostępnieniem każdego etapu główny agent sprawdza rzeczywisty diff,
raporty pokrycia i adekwatne scenariusze. Rozpoczęcie następnego etapu wymaga
wyraźnej akceptacji bieżącego rezultatu zgodnie ze wskazanym skillem.

## Wymagania wejściowe

- **US1:** Tworzyć i porządkować kontenery istniejących nawyków Habitica.
- **US2:** Wykonywać nawyki w dowolnej kolejności i zapisywać dodatnie wykonania.
- **US3:** Widzieć wspólny dzienny stan nawyku bez ponownego naliczania.
- Strona **Rutyny** (`/routines`) i jej odpowiednik `/demo/routines`; menu zależne
  od włączenia Habitica, prawdziwa strona wymaga zalogowania.
- Kontenery mają nazwę, uporządkowane przypisania i licznik postępu. Dostępne są
  tworzenie, zmiana nazwy, usuwanie, wyszukiwarka nawyków oraz przyciski zmiany
  kolejności. Duplikat w jednym kontenerze jest zabroniony; wiele kontenerów
  może wskazywać ten sam nawyk.
- Stan jest wspólny dla wszystkich kontenerów danego konta i dnia. Odhaczenie
  wysyła jedno **+** do Habitica; brak cofania i ręcznego resetu. Dodatnie
  wykonanie w Habitica jest widoczne po odświeżeniu.
- Dzień wynika z preferencji konta Habitica, także godziny rozpoczęcia dnia.
  Odświeżanie następuje po granicy dnia, powrocie do karty i ręcznie.
- Zestawy są osobne dla użytkownika aplikacji i konta Habitica; powrót do
  wcześniej połączonego konta przywraca jego zestaw.
- Niedostępne przypisania pozostają widoczne, można je usunąć i nie wchodzą do
  licznika. Zero dostępnych pozycji daje „Brak dostępnych nawyków”. Błąd odczytu
  nie oznacza usunięcia nawyków.
- Obsługiwane są tylko własne nawyki z włączonym **+**. Poza zakresem pozostają
  zadania grupowe, tworzenie nawyków w Habitica, harmonogramy i nowe statystyki.

### Kryteria źródłowe

| ID | Warunek odbioru |
| --- | --- |
| AC1 | Kontener, nawyki i kolejność zachowują się po odświeżeniu i ponownym logowaniu. |
| AC2 | Dowolna pozycja wysyła **+** i aktualizuje wszystkie jej wystąpienia. |
| AC3 | Dzisiejsze wykonanie bezpośrednio w Habitica zalicza nawyk po odświeżeniu bez dodatkowego **+**. |
| AC4 | Nowy dzień resetuje postęp bez zmiany kontenerów, przypisań i kolejności. |
| AC5 | Podwójne kliknięcie, ponowienie i dwie karty nie naliczają dodatkowego **+** z aplikacji. |
| AC6 | Awaria, usunięty nawyk i zmiana konta nie dają fałszywego odhaczenia ani cudzych danych. |
| AC7 | Zmiana konta przełącza zestaw; powrót przywraca poprzedni. |
| AC8 | Niedostępne pozycje pozostają widoczne, poza licznikiem i z możliwością usunięcia. |
| AC9 | Usuwanie nie zmienia Habitica; wyszukiwarka nie dodaje duplikatu w kontenerze. |
| AC10 | Niepewny zapis pokazuje stan niepotwierdzony i pozwala odczytać stan bez automatycznego kolejnego **+**. |
| AC11 | `/demo/routines` realizuje główny przebieg wyłącznie na danych demonstracyjnych. |

## Sprawdzony kontekst i wcześniejsze wnioski

- **U1 — Integracja backendu.** Express, Mongoose i Zod; routery montowane
  w `api/index.ts`. Klient w `services/habitica.ts` pobiera zadania typu `habits`,
  ale endpoint ukończenia odrzuca typ `habit`. Mapowanie w
  `services/state-service.ts` nie przekazuje historii ani flagi `up`; sam obecny
  DTO listy nie wystarcza do ustalenia dzisiejszego wykonania.
- **U2 — Trwałość operacji.** `services/task-operation.ts` i `TaskOperation`
  zapewniają potwierdzenia To Do/Daily, ale model nie ma konta Habitica i dnia
  w kluczu blokady. Nie wykorzystywać go bezpośrednio jako blokady rutyn ani
  rozszerzać semantyki istniejącego endpointu ukończenia.
- **U3 — Frontend.** Angular 21, sygnały, RxJS i PrimeNG. Routing ekranów jest
  lazy. `UserService.integrationChanges$` sygnalizuje zmianę integracji;
  `AuthService.authChanges$` zmianę sesji. `DayPlanService` daje wzorzec
  unieważniania odpowiedzi i stanu przy zmianie konta, lecz dla rutyn trzeba
  uwzględnić także generację integracji przy niezmienionym JWT.
- **U4 — Jedna nawigacja.** [Wniosek W1](pasek-nawigacji-demo.md#wniosek-w1)
  jest aktualny: aplikacja i demo korzystają z `MainLayoutComponent`
  i `navigation-items.ts`. Demo filtruje dozwolone odnośniki i dodaje `/demo`.
  T4 i T6 rozszerzają te mechanizmy zamiast tworzyć drugą powłokę.
- **U5 — Demo.** [W4](prezentacja-projektu-i-demo.md#wniosek-w4)
  i [W5](prezentacja-projektu-i-demo.md#wniosek-w5) są aktualne:
  `DemoHttpBackend` przechwytuje żądania w zakresie tras. Nowy handler musi być
  podłączony do dispatchera i sprawdzony z rzeczywistym serwisem aplikacji.
- **U6 — Testy.** Oba `AGENTS.md` wymagają 100% wszystkich czterech metryk
  pokrycia, bez zawężania pomiaru. [Instrukcja testów](../testing.md) opisuje
  izolowaną MongoDB, Chrome i znany błąd allocatora na macOS;
  [wniosek W1](prezentacja-projektu-i-demo.md#wniosek-w1) nie jest podstawą do
  pomijania kontroli.
- **U7 — Habitica.** Dodatnie wykonania historii mają `scoredUp`; dzień historii
  uwzględnia `dayStart` i offset konta. `counterUp` może obejmować okres inny niż
  dzień, a `completed` nie jest odpowiednikiem wykonania nawyku.
  [Scoring i historia](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js),
  [offset konta](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/fns/getUtcOffset.js),
  [odczyt zadań z historią](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/tasks.js).

W backendzie nie znaleziono `docs/implementation-notes.md`; wykorzystano kod
i instrukcje tego repozytorium. Wnioski powyżej nie rozszerzają zakresu produktu.

## Proponowane wybory techniczne

Poniższe A1–A5 są wyborami technicznymi planu, a nie dodatkowymi ustaleniami
produktowymi. Nie wymagają ponownego wywiadu produktowego.

### A1 — Osobny kontrakt rutyn

Uwierzytelnione API pod `/api/routines`, `Cache-Control: no-store`:

| Metoda i trasa | Wejście / wynik |
| --- | --- |
| `GET /api/routines` | Kontekst integracji, dzień, kontenery i słownik nawyków ze wspólnym stanem. |
| `POST /api/routines` | `habiticaUserId`, `name`, `habitIds`; zwraca utworzony kontener. |
| `PUT /api/routines/:routineId` | `habiticaUserId`, `name`, uporządkowane `habitIds`; zwraca zapisany kontener. |
| `DELETE /api/routines/:routineId` | Oczekiwane `habiticaUserId`; usuwa wyłącznie kontener w tym kontekście. |
| `POST /api/routines/habits/:habitId/complete` | `habiticaUserId`, `dayId`, `operationId`; zwraca wspólny stan nawyku i dzień. |

DTO dnia zawiera `id`, `startsAt`, `endsAt` w UTC oraz preferencje potrzebne do
opisania dnia. Kontener zawiera `id`, `name`, `habitIds` w kolejności. Słownik
zawiera bieżący tekst nawyku, dostępność i stan `open`, `pending`, `done` lub
`uncertain`. Stan połączenia jest niezależny od dostępności poszczególnych
nawyków. Przy błędzie pobrania katalogu nie oznaczać całego katalogu jako usunięty.
Brak integracji daje jawny stan `missing` bez aktywnego zestawu i akcji zapisu.

Właściciela ustala JWT. Przesłane `habiticaUserId` jest wyłącznie warunkiem
zgodności z aktualną integracją; nigdy źródłem uprawnień. Zmiana konta lub dnia
w trakcie żądania skutkuje konfliktem wymagającym odczytu, bez przypisania
operacji do nowego kontekstu. Błędy rozróżniają walidację, brak uprawnień,
niedostępność integracji, zmianę kontekstu i niepewny wynik wykonania.

### A2 — Dane kontenerów

Osobna kolekcja `Routine`: `owner`, `habiticaUserId`, `name`, uporządkowane
`habitIds` i znaczniki czasu. Odczyt w stabilnej kolejności utworzenia i ID;
porządkowanie kontenerów nie jest nową funkcją. Bez istniejących danych do migracji;
brak rekordów oznacza pusty zestaw. Nazwa po trimowaniu nie może być pusta;
lista identyfikatorów musi być poprawna i bez duplikatów.

Nowo dodane identyfikatory wymagają sprawdzenia typu, własności i flagi `up`.
Istniejące niedostępne przypisania można zachować, przestawić albo usunąć;
walidacja nie może uniemożliwić edycji kontenera przez obecność usuniętego nawyku.
Nazwy dostępnych nawyków pochodzą z bieżącego katalogu; brakującą pozycję można
oznaczyć neutralnie jako „Niedostępny nawyk”, zachowując jej ID i miejsce.

### A3 — Dzień i źródło wykonania

Backend pobiera preferencje konta i surową historię własnych nawyków. Wylicza
bieżący przedział dnia oraz dodatnie wykonanie `scoredUp > 0` w tym przedziale,
zgodnie z semantyką Habitica. Nie używa `warsawDate`, strefy przeglądarki,
`completed`, `value` ani samego `counterUp`. Uwzględnia znaki offsetów, granicę
`dayStart`, miesiąca i roku. Offset ma być interpretowany tak jak w Habitica;
nie dopisywać samodzielnie reguł DST niewynikających z preferencji konta.

### A4 — Trwała ochrona scoringu

Osobna kolekcja dziennego wykonania z unikalnym kluczem
`owner + habiticaUserId + habitId + dayId` oraz trwałymi identyfikatorami prób.
Blokada obejmuje wszystkie kontenery, karty przeglądarki i procesy backendu.
Indeksy muszą istnieć przed udostępnieniem zapisu. To nie jest blokada w pamięci.

Pod blokadą ponownie odczytać nawyk i kontekst; dzisiejsze wykonanie oznacza
odpowiedź `done` bez scoringu. W innym przypadku wysłać jedno `score/up`.
Odróżnić błąd przed wysłaniem, potwierdzone odrzucenie oraz niepewny wynik po
wysłaniu. Powtórzenie tej samej operacji nie wysyła kolejnego **+**.

Po timeout lub restarcie w trakcie scoringu pozostaje trwały stan `uncertain`
albo nierozstrzygnięty `pending`; nowy `operationId` nie omija blokady dnia.
Późniejszy odczyt potwierdzający dodatnie wykonanie rozstrzyga ją jako `done`.
Brak dowodu wykonania nie uprawnia do automatycznego ponowienia niepewnej próby.
Potwierdzone odrzucenie bez skutku może dopuścić nową próbę; testy muszą wykazać
rozróżnienie od utraty odpowiedzi. Nie wysyłać `score/down`.

### A5 — Wspólny ekran i transport

Nowy `RoutinesService` i lazy strona z komponentami, tokenami i wzorcem dialogu
już używanymi w projekcie. Serwis przechowuje jeden stan nawyku na ID w aktualnym
kontekście, a kontenery są jego projekcjami. Demo używa tej samej strony i usługi
z osobnymi providerami i handlerem w pamięci, resetowanym po przeładowaniu.

## Zadania do implementacji

### T1 — Udostępnić kontekst dnia i katalog nawyków Habitica

**Cel i zakres:** backend; przygotować adapter integracji oraz kontrakt A1/A3,
z których skorzystają odczyt i zapis rutyn. Nie zmieniać znaczenia DTO To Do/Daily.

**Pokrycie:** US2, US3; umożliwia AC2–AC4, AC6 i AC8.

**Założenia do realizacji:** wykorzystać mechanizm nagłówków i obsługi błędów
klienta Habitica. Pobrać tylko potrzebne preferencje oraz nawyki z historią.
Normalizować własność, `up`, zadania grupowe i dzisiejszy stan. Odróżniać
niepoprawne lub niepełne dane zewnętrzne od potwierdzonego braku nawyku.

**Kryteria zadania:** ten sam nawyk ma jeden wyliczony stan niezależnie od liczby
przypisań. Wpis `scoredUp` z poprzedniego dnia nie zalicza bieżącego; dzisiejszy
zalicza nawet przy częstotliwości tygodniowej lub miesięcznej nawyku. Zmiana
wartości lub ujemne wykonanie nie udają dodatniego wykonania. Obcy, grupowy lub
wyłącznie ujemny nawyk nie trafia do katalogu wyboru.

**Weryfikacja:** jednostki adaptera i czystych obliczeń z zamrożonym czasem oraz
podstawionym HTTP; przed/na/po `dayStart`, oba znaki offsetu, granice roku,
brak historii, wadliwa odpowiedź, brak integracji i błędy HTTP. Cztery metryki
zmienianego kodu po 100%.

**Zależności:** brak. Pierwszym rezultatem jest kontrakt A1 dla T2–T6.

### T2 — Zapisać i udostępnić kontenery rozdzielone między kontami

**Cel i zakres:** backend; kolekcja A2, uwierzytelnione CRUD oraz odczyt łączący
kontenery z katalogiem T1. Wyłącznie lokalne przypisania, bez edycji Habitica.

**Pokrycie:** US1, US3; AC1, AC6–AC9; część odczytowa AC3 i AC4.

**Założenia do realizacji:** wszystkie filtry odczytu i mutacji obejmują właściciela
i aktualne konto Habitica. Sprawdzać oczekiwany kontekst również przy tworzeniu,
aby spóźnione żądanie nie utworzyło kontenera na innym koncie. Użyć A1/A2;
zachować przypisania niedostępnych nawyków i ich kolejność.

**Kryteria zadania:** zapis nazwy i kolejności daje te same dane po kolejnym
odczycie. Konto B nie widzi ani nie zmienia zestawu A; ponowne połączenie A
przywraca jego rekordy. Walidacja odrzuca pustą nazwę, duplikaty i nowo dodany
niedozwolony nawyk. Usunięta pozycja nie blokuje zmiany nazwy, kolejności ani
usunięcia przypisania. CRUD nie wywołuje kasowania lub modyfikacji w Habitica.

**Weryfikacja:** jednostki routera i serwisu z izolacją bazy/HTTP; integracje
MongoDB dla CRUD, indeksów, dwóch użytkowników, dwóch kont Habitica, zmiany
integracji i powrotu. Błąd całego katalogu nie zastępuje dostępności wpisów
wartością „usunięte”.

**Zależności:** T1.

### T3 — Zapisywać jedno dzienne wykonanie z trwałą ochroną ponowień

**Cel i zakres:** backend; endpoint `complete`, model i indeksy A4 oraz
rozstrzyganie stanu przy odczycie. Nie zmieniać istniejących operacji To Do/Daily.

**Pokrycie:** US2, US3; AC2, AC3, AC5, AC6 i AC10.

**Założenia do realizacji:** przed scoringiem sprawdzić przypisanie do rutyny,
własność, flagę `up`, aktualne konto i dzień. Zamrozić kontekst operacji;
nie mieszać nagłówków jednego konta z zapisem wyniku drugiego. Dzień przysłany
przez klienta jest sprawdzany przez serwer. Przy starym dniu zwrócić konflikt
bez wykonania. Stan `done`/`pending`/`uncertain` dołączyć do odczytu T2.

**Kryteria zadania:** dwa jednoczesne żądania, także z różnymi identyfikatorami
operacji, wywołują najwyżej jedno **+**. Ponowienie po restarcie zachowuje
ochronę. Dzisiejsze wykonanie z Habitica zwraca `done` bez kolejnego scoringu.
Utrata odpowiedzi i błąd lokalnego zapisu po zewnętrznym wykonaniu nie pozwalają
obejść ochrony nowym `operationId`. Późniejsze potwierdzenie historii rozstrzyga
wynik bez **+**; nierozstrzygnięty wynik pozostaje niepotwierdzony. Następny
dzień ma osobny klucz. Nigdy nie jest wysyłane **−**.

**Weryfikacja:** jednostki wszystkich przejść i błędów, w tym awaria przed
scoringiem, po wysłaniu, po potwierdzeniu i przed utrwaleniem wyniku. Integracje
na izolowanej MongoDB z dwoma niezależnymi wywołaniami usługi i kontrolowanym
HTTP potwierdzają indeksy, trwałość blokady oraz rzeczywistą liczbę żądań **+**.
Zachować regresje istniejących endpointów ukończenia.

**Zależności:** T1 i T2.

### T4 — Dodać stronę Rutyny i pełne zarządzanie kontenerami

**Cel i zakres:** frontend; lazy routing, wspólna nawigacja oraz odczyt i CRUD
przez `RoutinesService`. Obsłużyć komputer, mobile i klawiaturę.

**Pokrycie:** US1; AC1, AC6–AC9; przygotowuje widok dla AC2 i AC4.

**Założenia do realizacji:** użyć A5 i aktualnych komponentów przycisków,
formularzy oraz dialogu PrimeNG. Pozycja menu przy Zadaniach Habitica;
bez zmiany ekranu startowego. Formularz zachowuje wpisy po odrzuconym zapisie;
nie usuwa widocznej pozycji przed potwierdzeniem API. Pusta nazwa blokuje zapis.
Wyszukiwarka działa na dostępnych dodatnich nawykach, pomija już przypisane
w bieżącym kontenerze i nie ukrywa ich z innych kontenerów.

**Kryteria zadania:** wejście z menu i bezpośrednim URL, CRUD, przestawianie
przyciskami, etykiety i fokus działają. Kontener pokazuje kolejność oraz
niedostępne przypisania; licznik pomija te pozycje. Brak kontenerów, brak
nawyków i brak integracji mają odrębne komunikaty. Brak odczytu nie jest
prezentowany jako pusta lista. Wyłączony moduł Habitica usuwa trasę i odnośnik.

**Weryfikacja:** jednostki serwisu, strony, formularzy, routingu i nawigacji
z HttpTestingController; poprawne i odrzucone zapisy, szukanie, duplikaty,
skrajne pozycje kolejności, same niedostępne nawyki i przywracanie fokusu.
Odbiór układu desktop i mobile, bez poziomego przewijania strony.

**Zależności:** kontrakt T1; zakończenie i odbiór wymagają T2.

### T5 — Połączyć odhaczanie, synchronizację i zmianę dnia

**Cel i zakres:** frontend; podłączyć wykonania T3 i domknąć współdzielenie
stanu, cykl życia sesji, integracji i dnia.

**Pokrycie:** US2, US3; AC2–AC7 i AC10.

**Założenia do realizacji:** A5, sygnały sesji i integracji oraz generacja
żądań. Zmiana integracji przy tym samym JWT czyści stary stan i unieważnia
odpowiedzi tak samo jak zmiana sesji. Jeden `pending` na nawyk blokuje wszystkie
jego wystąpienia. Stan po potwierdzeniu jest `done` i nie pozwala na odznaczenie.
Odświeżać przez `visibilitychange` po powrocie do widocznej karty, fokus,
ręczne polecenie i timer oparty o serwerowe `endsAt`; scalać pokrywające się
wyzwalacze. Nie wykonywać API i timerów przeglądarkowych podczas SSR.

**Kryteria zadania:** odhaczenie ostatniej pozycji przed pierwszą jest możliwe;
wszystkie wystąpienia i liczniki zmieniają się po potwierdzeniu. Ręczny odczyt
uwzględnia wykonanie w Habitica. Granica dnia odświeża stan bez **+** i bez
zmiany kontenerów. Konflikt dnia lub konta wymaga nowego odczytu i nie ponawia
scoringu automatycznie. `uncertain` pokazuje komunikat oraz akcję odczytu,
a nie fałszywy sukces. Późna odpowiedź ze starego kontekstu nie aktualizuje UI.

**Weryfikacja:** jednostki z kontrolą zegara, widoczności, fokusu i HTTP;
podwójne kliknięcie, wiele kontenerów, dwa powroty do karty, zmiana integracji
bez zmiany tokena, wylogowanie, koniec dnia w trakcie żądania, zniszczenie
widoku i gałąź SSR. Niepewny zapis jest sprawdzany oddzielnie od błędu odczytu
po potwierdzonym wykonaniu.

**Zależności:** T3 i T4.

### T6 — Uruchomić te same Rutyny w izolowanym demo

**Cel i zakres:** frontend/demo; provider serwisu, pamięciowy stan rutyn
i nawyków, handler kontraktu A1, dispatch w `DemoHttpBackend`, trasa i menu.

**Pokrycie:** US1–US3; AC11, demonstracja AC2, AC8 i AC9.

**Założenia do realizacji:** U4/U5 i A5. Ten sam komponent strony; przykładowe
kontenery i wspólny dodatni nawyk pokazują współdzielenie stanu. Dodanie seeda
nawyków typu `habit` nie może zmienić zestawu To Do/Daily ani istniejących
asercji historii. Stan pozostaje w pamięci zakresu demo i resetuje się po reload.

**Kryteria zadania:** `/demo/routines` pozwala wykonać CRUD, wyszukiwanie,
przestawianie i wspólne odhaczenie. Menu desktop i mobile prowadzi do tej
trasy, zachowując prefiks. Brak rzeczywistych połączeń API i odczytu/zapisu
prawdziwej sesji. Nawigacja między ekranami zachowuje stan demo; pełne
odświeżenie przywraca seed.

**Weryfikacja:** jednostki store/handlera oraz test rzeczywistego
`RoutinesService` przez `DemoHttpBackend`, w tym mutacje. Rozszerzyć istniejący
`testing/demo.e2e.mjs`: scenariusz Rutyn z blokadą sieci API, resetem i kontrolą
nienaruszonej prawdziwej sesji. Sprawdzić regresje obecnych ekranów demo.

**Zależności:** kontrakt T1, strona T4 i zachowanie T5.

### T7 — Potwierdzić cały przepływ na pełnym API i zgodnych wersjach repozytoriów

**Cel i zakres:** domknąć weryfikację zachowań zależnych od obu repozytoriów;
rozszerzyć istniejący harness E2E, bez tworzenia nowej infrastruktury testowej.
Testy jednostkowe i integracje należą już do T1–T6.

**Pokrycie:** US1–US3; AC1–AC10 w połączonym systemie, AC11 przez demo T6.

**Założenia do realizacji:** izolowana MongoDB, pełne API i kontrolowane
odpowiedzi Habitica zgodnie z `docs/testing.md`. Wspólny kontrolowany stan
Habitica musi umożliwiać policzenie **+**, symulację wykonania zewnętrznego
i utraty odpowiedzi. Nie korzystać z produkcyjnego konta ani kluczy.

**Kryteria zadania:** utworzyć dwa kontenery ze wspólnym nawykiem, przestawić
pozycje, odhaczyć i porównać wszystkie wystąpienia. Sprawdzić reload i ponowne
logowanie, zewnętrzne wykonanie, dwie karty i dokładną liczbę **+**, niedostępny
nawyk poza licznikiem, niepewny wynik, zmianę dnia oraz przełączenie A → B → A.
Osobny użytkownik nie może odczytać ani zmienić tych danych. Test granicy dnia
korzysta z kontrolowanego czasu i preferencji; nie czeka do rzeczywistej północy.

**Weryfikacja:** wymagane kontrole w obu repozytoriach: `npm run check`,
`npm run lint`, `npm run test:coverage`, `npm run build`; backend także
`npm run test:integration`. Uruchomić pełny `npm run test:e2e` oraz
frontendowe `npm run test:demo`; przy zmianie harnessu również `npm run test:infra`.
Zachować 100% wszystkich metryk i pomiar całego kodu. Odbiór UI na desktopie
i mobile obejmuje klawiaturę, fokus, menu i komunikaty błędów. Zapisać wyniki
oraz SHA obu repozytoriów. W realizacji dostosować przypięte wersje
`.github/e2e-companion.json` do kompatybilnych commitów, nie do ruchomego `main`.

**Zależności:** T2, T3, T5 i T6; harness można przygotowywać po T1.

## Kolejność i zależności

1. **T1** ustala kontrakt i semantykę dnia.
2. **T2** i **T4** można prowadzić niezależnie na tym kontrakcie; odbiór T4
   wymaga działającego T2.
3. **T3** wykorzystuje T1/T2, następnie **T5** łączy scoring z gotowym widokiem.
4. **T6** wykorzystuje wspólny widok i zachowanie T4/T5. Handler można
   przygotować wcześniej na kontrakcie T1.
5. **T7** potwierdza połączony system i zgodność wersji.

To zależności prac, nie polecenie uruchamiania dodatkowych agentów. Każde zadanie
obejmuje własne testy i wymagane pokrycie; dopiero T7 potwierdza kryteria
wymagające współpracy frontend–backend–MongoDB.

## Pokrycie wymagań i odbiór po połączeniu

| Kryterium | Zadania | Dowód odbioru |
| --- | --- | --- |
| AC1 | T2, T4, T7 | CRUD i kolejność po reload oraz ponownym logowaniu; odczyt z bazy. |
| AC2 | T1, T3–T5, T7 | Dowolna pozycja w dwóch kontenerach; jedno **+**, oba wystąpienia odhaczone. |
| AC3 | T1–T3, T5, T7 | Zewnętrzne wykonanie, odświeżenie i brak nowego **+**. |
| AC4 | T1, T2, T5, T7 | Kontrolowana granica dnia; nowy postęp i niezmieniona struktura. |
| AC5 | T3, T5, T7 | Dwie karty, równoległe procesy i ponowienie po awarii; licznik żądań **+**. |
| AC6 | T1–T5, T7 | Błędy API, usunięcie, zmiana konta i obcy użytkownik; brak fałszywego sukcesu. |
| AC7 | T2, T4, T5, T7 | Przełączenie kont A → B → A, także przy niezmienionym JWT. |
| AC8 | T1, T2, T4, T6, T7 | Niedostępna pozycja, osobny licznik i usunięcie przypisania. |
| AC9 | T2, T4, T6, T7 | Brak duplikatu; usunięcie lokalne bez mutacji Habitica. |
| AC10 | T3, T5, T7 | Utrata odpowiedzi i ponowny odczyt; trwała blokada nowego **+**. |
| AC11 | T6, T7 | Rzeczywisty serwis przez transport demo oraz E2E z blokadą API. |

## Konkretne ryzyka i granice

- **Niepewny wynik zewnętrznej operacji:** MongoDB i Habitica nie uczestniczą
  we wspólnej transakcji. T3/A4 preferuje brak automatycznego dodatkowego **+**;
  w niejednoznacznym przypadku akcja pozostaje zablokowana na ten dzień do
  potwierdzenia historii. Nie deklarować gwarancji cofnięcia lub bezpiecznego
  ponowienia każdej awarii.
- **Bezpośrednia równoczesna akcja w Habitica:** aplikacja może blokować tylko
  własne żądania. Wykonanie w Habitica pomiędzy ostatnim odczytem a scoringiem
  nie jest objęte AC5; to uzgodniona granica, nie blokada implementacji.
- **Zmiana dnia lub preferencji w trakcie operacji:** T1/T3/T5 zachowują
  kontekst i żądają odświeżenia; nie przepisują wyniku na nowy dzień.
- **Wersje obu repozytoriów:** sam frontend bez nowego API nie potwierdza
  funkcji; odbiór wymaga T7 i kompatybilnych SHA.
- **Zastany stan backendu:** przy przygotowaniu planu zastano zmianę
  `testing/e2e/scenarios.mjs` i nieśledzony `.DS_Store`. Nie zmieniono ich.
  Przed T7 odczytać bieżące scenariusze i zachować pracę użytkownika.

Nie ma otwartych pytań produktowych blokujących rozpoczęcie T1. Szczegóły A1–A5
są jawnie proponowanym rozwiązaniem technicznym w granicach refinementu.

## Wnioski z implementacji

<a id="wniosek-w1"></a>
### W1 — Historia Habitica używa liczbowych dat wykonania

- Obszar: integracja Habitica / granica dnia / testy kontraktu.
- Powiązanie: T1, etap 1/4.
- Obserwacja: daty `history[].date` są znacznikami czasu w milisekundach.
  Adapter akceptujący wyłącznie tekst ISO odrzuci poprawną historię z API.
- Dowody: [schemat Habitica](https://github.com/HabitRPG/habitica/blob/develop/website/server/models/task.js)
  opisuje datę jako Number; [scoring](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js)
  zapisuje `Number(new Date())`. Sprawdzono źródła podczas etapu 1.
- Propozycja: używać realistycznych liczbowych dat w adapterze i testach granicy
  dnia, zamiast budować fixture wyłącznie z dat ISO.
- Status: zrealizowany.
- Rozstrzygnięcie: adapter i jednostki korzystają z liczbowych dat. Główny
  agent uzupełnił i uruchomił test dokładnego początku i końca dnia, poprzedniego
  dnia, ujemnego wykonania oraz ignorowania licznika tygodniowego. Pełny pomiar
  backendu: 100% wszystkich czterech metryk. [Raport etapu 1](../implementations/rutyny-habitica/etap-1-api.md).

<a id="wniosek-w2"></a>
### W2 — Katalog i kontenery muszą używać jednego kontekstu integracji

- Obszar: rutyny / izolacja kont / odczyt asynchroniczny.
- Powiązanie: T1, T2, etap 1/4; kontekst dla T5.
- Obserwacja: osobne odczyty użytkownika przed i wewnątrz adaptera mogą dać
  różne konta Habitica przy tym samym właścicielu aplikacji. Ponowne sprawdzenie
  konta wyłącznie wewnątrz adaptera nie chroni dalszego odczytu kontenerów.
- Dowody: niezależny test z kontrolowaną sekwencją odpowiedzi użytkownika
  odtworzył wynik z identyfikatorem integracji B i kontenerem A. Błąd potwierdzono
  na pierwszej wersji `services/routines.ts`; dane i HTTP były podstawione.
- Propozycja: wiązać cały odczyt z kontekstem adaptera i sprawdzać jego aktualność
  również po zapytaniu do MongoDB; przy zmianie zwracać konflikt zamiast mieszać
  dane. Dodać trwały test regresji w jednostkach serwisu.
- Status: zrealizowany.
- Rozstrzygnięcie: odczyt kontenerów używa identyfikatora z potwierdzonego
  kontekstu adaptera; po odczycie bazy ponownie sprawdza konto. Trwały test
  `routine read follows the captured integration account and rejects a switch
  during storage read` oraz niezależna reprodukcja głównego agenta przechodzą.
  Integracje potwierdzają A → B → A i izolację właścicieli. [Raport etapu 1](../implementations/rutyny-habitica/etap-1-api.md).
