# Obsługa Daily z Habitiki

Status: **gotowy do implementacji**  
Data: 2026-10-16

## Cel i zakres

Użytkownik może przeglądać Daily z własnego konta Habitica w osobnej zakładce obok To Do, oznaczać je jako wykonane i cofać wykonanie. Domyślnie zakładka Daily pokazuje zadania przypadające na bieżący dzień Habitiki; można przełączyć widok na wszystkie Daily.

Reset i rozpoczęcie nowego dnia pozostają w Habitice. Aplikacja pokazuje stan z jej API; nie wywołuje `cron` ani nie resetuje lokalnie ukończenia o północy.

Poza zakresem: tworzenie i usuwanie Daily, edycja treści i harmonogramów, zmiana trudności Daily, obsługa pozycji checklisty, rozliczanie wczorajszych zadań, nowe mechanizmy historii i synchronizacja z Notion. Istniejąca obsługa To Do zostaje zachowana.

## Wspólne ustalenia i założenia

### Potwierdzone wymagania

- **U1:** Lista Daily, wykonanie i cofanie — odpowiedź użytkownika.
- **U2:** Osobna zakładka Daily obok To Do w obecnym widoku zadań Habitica — odpowiedź użytkownika.
- **U3:** Domyślnie Daily na dziś, z możliwością pokazania wszystkich — odpowiedź użytkownika.
- **U4:** Reset dnia pozostaje w Habitice — odpowiedź użytkownika.

### Potwierdzony stan projektu

Ścieżki poniżej są względne wobec odpowiedniego repozytorium:

- **Frontend:** `task-manager-notion-frontend/task-manager-notion-frontend`; Angular, TypeScript, RxJS i PrimeNG (`package.json`).
- **Backend:** sąsiednie repozytorium `task-manager-notion`; Express, TypeScript i Mongoose (`package.json`).
- Frontend `src/app/services/habitica-tasks.service.ts` pobiera listę z `GET /api/habitica/tasks`, ustawiając na sztywno `type=todos`. Model w `src/app/models/habitica.model.ts` zna już typ `daily` i opcjonalne `isDue`.
- Backend `routes/habitica.routes.ts` akceptuje `type=dailys`. `services/state-service.ts` przekazuje `completed`, `isDue`, tagi i ich nazwy oraz trudność. Nie trzeba projektować osobnego endpointu odczytu Daily.
- `services/habitica.ts` blokuje wykonanie, cofanie i zmianę trudności dla typów innych niż `todo`. Wykonanie i cofanie korzystają z odczytu stanu przed scoringiem i kolejki żądań w pamięci procesu.
- `src/app/pages/habitica-tasks/habitica-tasks.component.*` zapewnia wyszukiwanie, filtry statusu, odświeżanie i obsługę operacji. Wspólny `src/app/components/task-list/task-list.component.*` obsługuje checkbox ukończenia, tagi, daty i zmianę trudności.
- `GET /api/habitica/daily` zwraca podsumowanie statystyczne, a nie listę Daily. `getDailys()` frontendu i model `HabiticaDaily` dotyczą tego podsumowania. Dashboard już je wykorzystuje.
- **Istniejąca blokada techniczna:** serwis frontendu zawiera dwie implementacje `completeTask` z różnymi typami odpowiedzi. Backend i obecne testy serwisu używają `{ id, completed }`, druga implementacja oczekuje `{ task, alreadyCompleted }`. Sprawdzenie `./node_modules/.bin/tsc --noEmit -p tsconfig.app.json` zakończyło się błędami TS2393 dla linii 76 i 163. Usunięcie tej niespójności jest częścią T1, nie zostało wykonane podczas planowania.

### Proponowane wybory implementacyjne

- **A1:** Początkową zakładką pozostaje To Do. Daily otrzymuje własne ustawienia zakresu „Na dziś / Wszystkie” i statusu „Wszystkie / Otwarte / Wykonane”; domyślnie „Na dziś” oraz wszystkie statusy. Wykonane Daily pozostaje widoczne, chyba że użytkownik wybrał status „Otwarte”.
- **A2:** W widoku wszystkich Daily zadania z `isDue=false` są opisane jako nieprzypadające na bieżący dzień i mają wyłączone operacje wykonania/cofania. W pierwszej wersji operujemy na Daily potwierdzonych jako przypadające na dziś. Brak `isDue` oznacza stan nieznany, a nie automatycznie „na dziś”; taki rekord jest widoczny w „Wszystkie”, z opisem i bez operacji.
- **A3:** Daily pokazuje nazwę, tagi, ukończenie i trudność tylko do odczytu; wyszukiwanie obejmuje nazwę i notatkę. Nie przedstawiamy daty startu harmonogramu jako terminu To Do. Używamy obecnych komponentów i stylów, rozszerzając je tylko tam, gdzie potrzebują trybu Daily.
- **A4:** Źródłem prawdy są `completed` i `isDue` z Habitiki. Odczyt przy wejściu do Daily i ręczne odświeżenie pobierają aktualne dane. Bez cyklicznego odpytywania i bez obietnicy aktualizacji w czasie rzeczywistym. Widok informuje, że rozpoczęcie nowego dnia odbywa się w Habitice.
- **A5:** Wykorzystujemy istniejące uwierzytelnione endpointy `/complete` i `/uncomplete`, rozszerzone o Daily. Habits i Rewards pozostają odrzucane. Zmiana trudności zachowuje obecne ograniczenie do To Do.
- **A6:** Daily grupowe wymagające osobnego zatwierdzania lub interpretacji stanu per przypisany użytkownik nie dostają w tej wersji pełnej obsługi. Kontrakt odczytu musi umożliwić ich rozpoznanie i pokazanie bez aktywnej operacji, zamiast zgłaszać niepotwierdzone ukończenie.

### Źródła zasad API

Sprawdzone 2026-10-16 w oficjalnym repozytorium Habitiki:

- [Kontroler Tasks](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/tasks.js): lista używa `type=dailys`; scoring odbywa się przez `/tasks/:taskId/score/:direction`. Odpowiedź scoringu nie jest pełnym zadaniem, więc wymaga odrębnego potwierdzenia stanu.
- [Logika scoreTask](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js): wykonanie i cofnięcie Daily zmieniają również serię i historię. Nie zastępujemy scoringu lokalnym checkboxem ani edycją samego `completed`.
- [Kontroler Cron](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/cron.js): rozpoczęcie dnia może od razu zastosować skutki niewykonanych Daily; pozostaje poza zakresem zgodnie z U4.

## Zadania do implementacji

### T1 — Udostępnij spójny kontrakt danych Daily i operacji ukończenia

**Cel i zakres:** umożliwić frontendowi pobieranie To Do albo Daily oraz usunąć istniejącą niespójność kontraktu ukończenia.

**Założenia do implementacji:**

- W serwisie frontendu wprowadzić jawny wybór pojedynczego typu `todos | dailys`, zachowując dotychczasowy domyślny odczyt To Do i dotychczasowych odbiorców, w tym dashboard. Typ jest częścią klucza cache.
- Ujednolicić `completeTask` i `reopenTask` wokół backendowego `{ id, completed }`; usunąć drugą implementację i nieużywany kontrakt, po sprawdzeniu odwołań.
- W modelach i mapowaniu danych zachować różnicę pomiędzy typem zapytania `dailys` a typem rekordu `daily`. Nie mylić listy z podsumowaniem `/daily`.
- Zweryfikować `isDue` na rzeczywistej odpowiedzi i w aktualnej logice Habitiki, w tym przed i po rozpoczęciu dnia w oficjalnym kliencie. Jeśli potrzebne są dodatkowe dane użytkownika, pozyskać je po stronie backendu; nie wyliczać harmonogramów samodzielnie w przeglądarce. Brak pola obsłużyć zgodnie z A2.
- Przekazać minimalną informację potrzebną do zablokowania nieobsługiwanych Daily grupowych zgodnie z A6.

**Kryteria akceptacji:**

- Zapytanie o Daily trafia do `GET /api/habitica/tasks?type=dailys`; dotychczasowe wywołania nadal pobierają To Do.
- Odpowiedzi i cache dla obu typów nie mieszają się; `completed=false`, `isDue=false` i brak `isDue` zachowują swoje znaczenie.
- Jest jedna implementacja `completeTask`, zgodna z odpowiedzią backendu; znika błąd kompilacji TS2393.
- Można rozpoznać rekordy grupowe wyłączone z operacji. Tagom i trudnościom To Do nie zmienia się znaczenie.

**Zależności i blokady:** brak. Jest to warunek rozpoczęcia weryfikacji kolejnych zadań.

**Weryfikacja:** testy serwisu Angular dla parametrów, cache obu typów i odpowiedzi operacji; test mapowania backendu; kontrola przykładowych danych bez ujawniania kluczy API; kompilacja TypeScript.

### T2 — Dodaj zakładkę Daily z filtrowaniem bieżącego dnia

**Cel i zakres:** dostarczyć kompletny odczyt Daily w obecnym widoku `/habitica-tasks`.

**Założenia do implementacji:** U2–U4, A1–A4 i A6. Wykorzystać `HabiticaTasksComponent` i `TaskListComponent`. Dodać przełącznik To Do / Daily oraz zakres Daily „Na dziś / Wszystkie”. Przełączenie typu nie może podmienić listy spóźnioną odpowiedzią poprzedniego żądania. Operacje Daily włączyć dopiero wraz z T3.

**Kryteria akceptacji:**

- Po wejściu do Daily domyślnie widać rekordy `isDue=true`, także wykonane. „Wszystkie” pokazuje również Daily nieprzypadające na dziś i rekordy o nieznanym statusie terminu, z odpowiednim opisem.
- Wyszukiwanie i filtr wykonania działają łącznie z zakresem dnia. Stan filtrów Daily nie zmienia filtrów To Do.
- Jest rozróżnienie pustej listy, braku wyników filtrowania, ładowania i błędu z ponowieniem pobrania.
- Daily nie mają edytowalnej trudności ani daty sugerującej termin To Do. Nieobsługiwane zadania grupowe mają wyjaśnienie i nieaktywne operacje.
- Zakładki i filtry są dostępne z klawiatury, mają czytelny stan aktywny i mieszczą się na wąskim ekranie.

**Zależności i blokady:** T1.

**Weryfikacja:** testy komponentu dla zestawu Daily: na dziś otwarte, na dziś wykonane, poza dzisiejszym harmonogramem, brak `isDue`, zadanie grupowe; ręczna kontrola zakładek, filtrów i widoku mobilnego.

### T3 — Obsłuż wykonanie i cofanie Daily przez Habitikę

**Cel i zakres:** zmiana stanu Daily z interfejsu z potwierdzeniem przez backend oraz obsługą błędów i ponowień.

**Założenia do implementacji:**

- Rozszerzyć istniejący mechanizm ukończenia w `services/habitica.ts` o `daily`, zgodnie z A2, A5 i A6. Backend sprawdza typ, bieżący stan oraz dostępność operacji; sama blokada w interfejsie nie wystarcza.
- Zachować odczyt przed zapisem, pomijanie scoringu przy już osiągniętym stanie i serializowanie operacji dla pary użytkownik–zadanie. Wykonanie używa `score/up`, cofanie `score/down`.
- Po scoringu potwierdzić aktualny stan zadania przed zwróceniem sukcesu. Jeśli nie da się go potwierdzić, UI nie zgłasza ukończenia; ponowienie zaczyna od aktualnego odczytu.
- W trakcie żądania blokować ponowne kliknięcie dla danego zadania. Aktualizować potwierdzony stan, czyścić właściwy cache i zachować istniejący komunikat z akcją cofnięcia.
- Operacja uruchomiona w jednej zakładce nie może zmienić wiersza lub komunikatu innego typu po przełączeniu widoku.

**Kryteria akceptacji:**

- Otwarte Daily na dziś można wykonać; odpowiednie Daily wykonane można przywrócić. Ponowne pobranie oraz oficjalny klient Habitiki potwierdzają wynik.
- Ponowienie po utracie odpowiedzi, w obrębie tego samego dnia Habitiki, nie powoduje kolejnego scoringu zadania już będącego w żądanym stanie. Równoległe kliknięcia obsługiwane przez ten sam proces backendu nie dublują operacji.
- Błąd odczytu, scoringu lub potwierdzenia nie daje fałszywego sukcesu. Użytkownik dostaje komunikat i może ponowić próbę.
- Nieobsługiwany typ, Daily grupowe z A6 oraz zadanie niekwalifikujące się według A2 są blokowane także przez backend. Używane są dane uwierzytelnionego użytkownika.
- Wykonanie/cofnięcie i zmiana trudności To Do nadal działają. API zmiany trudności nie zaczyna akceptować Daily.

**Zależności i blokady:** T1; podłączenie interfejsu wymaga T2.

**Weryfikacja:** rozszerzenie `services/habitica.test.ts` i istniejących testów Angular o wykonanie, cofnięcie, osiągnięty wcześniej stan, podwójne kliknięcie, utraconą odpowiedź, błąd potwierdzenia i odmowę operacji; kontrolowany scenariusz integracyjny na własnym Daily na dziś.

### T4 — Zapewnij świeżość Daily i zgodność podsumowania dnia

**Cel i zakres:** usunąć nieaktualny stan listy i liczników po operacji oraz po rozpoczęciu dnia w Habitice.

**Założenia do implementacji:**

- Przy wejściu do zakładki Daily oraz ręcznym odświeżeniu pobrać świeżą listę. Potwierdzone dane serwera zastępują lokalne nadpisania; odświeżenie unieważnia również wcześniejszą akcję „Cofnij”, aby nie działała na innym cyklu dnia.
- Po wykonaniu/cofnięciu unieważnić cache list i podsumowania `/daily`. Wejście do dashboardu pobiera aktualne podsumowanie.
- Ujednolicić kwalifikowanie Daily na dziś w liście i `getDailyStats`. Obecne `isDue !== false` w statystykach traktuje brak pola jako zadanie na dziś; zastosować rozstrzygnięcie z T1 i A2.
- Nie resetować danych zegarem przeglądarki, nie uruchamiać `cron` i nie naliczać lokalnie skutków niewykonania. Komunikat opisuje, że dane odpowiadają stanowi Habitiki i że rozpoczęcie dnia odbywa się tam.

**Kryteria akceptacji:**

- Po wykonaniu albo cofnięciu Daily i przejściu do dashboardu licznik wykonanych oraz pozostałych odpowiada świeżym danym Habitiki; Daily spoza bieżącego dnia nie zwiększa dzisiejszej puli.
- Po rozpoczęciu nowego dnia w oficjalnej Habitice ręczne odświeżenie lub ponowne wejście do Daily pokazuje nowy stan. Stare lokalne ukończenie i stara akcja cofnięcia nie przesłaniają go.
- Przejście przez północ bez resetu w Habitice nie powoduje samodzielnego odznaczenia Daily ani wywołania `/cron`.
- Błąd odświeżenia jest widoczny i pozwala ponowić odczyt, bez pozorowania świeżych danych.

**Zależności i blokady:** T1–T3.

**Weryfikacja:** testy cache i podsumowań; symulacja kolejnych odpowiedzi API przed/po zmianie dnia oraz z brakującym `isDue`; ręczna ścieżka Daily → wykonanie → dashboard → cofnięcie → dashboard. Na koniec build frontendu, istniejące testy obszaru Habitica i kompilacja backendu.

## Kolejność i zależności

T1 → T2 → T3 → T4. Po T1 backendową część T3 można realizować niezależnie od budowy widoku T2; połączenie i weryfikacja interfejsu wymagają obu rezultatów.

## Ryzyka i ograniczenia

- Nie ma otwartych decyzji użytkownika blokujących plan. A1–A6 to jawne, proponowane wybory pierwszej wersji.
- Bez rozpoczęcia dnia w Habitice odczyt może nadal odzwierciedlać poprzedni cykl; UI nie może obiecywać samoczynnego resetu ani udawać, że go wykonało. Dokładną interpretację `isDue` potwierdza T1.
- Obecna kolejka operacji jest lokalna dla procesu. Nie daje pełnej ochrony przed jednoczesną zmianą przez kilka instancji backendu i oficjalnego klienta. Nie rozszerzamy zakresu o rozproszoną blokadę; nie deklarujemy gwarancji dokładnie jednego scoringu we wszystkich klientach.
- Zmiana dnia lub zewnętrzna operacja pomiędzy odczytem a scoringiem pozostaje wyścigiem z Habitiką. Odczyt po zapisie i ponowne pobranie ograniczają niespójność, ale nie zapewniają atomowości z zewnętrznym API.
- Ukończenie dotyczy całego Daily. Interakcja z jego checklistą oraz pełna obsługa zadań grupowych wymagają osobnego rozszerzenia zakresu.

## Kontrola kompletności

- U1: T3 i T4; U2: T2; U3: T1, T2 i T4; U4: T1 i T4.
- Kontrakty oraz istniejąca blokada kompilacji: T1. Weryfikacja pozostaje częścią każdego zadania; zależności nie tworzą cyklu.
- Przygotowano wyłącznie plan. Implementacja, commit i publikacja nie zostały rozpoczęte.
