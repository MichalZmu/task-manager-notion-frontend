# Dodawanie osobistego To Do w Habitice — plan implementacji

- **Status planu** — gotowy do implementacji
- **Data** — 2026-11-04
- **Źródło** — [refinement dodawania To Do](../refinements/dodawanie-habitica-todo.md), status **doprecyzowany**.

## Wymagania wejściowe

**US1** — Jako użytkownik z połączonym kontem Habitica chcę dodać osobiste To Do i ustawić jego opcje przed zapisem, aby zaplanować zadanie bez opuszczania aplikacji.

- Przycisk **Dodaj To Do** znajduje się w zakładce **To Do** na ekranie **Habitica → Zadania**. Otwiera modal tworzenia osobistego zadania na połączonym koncie.
- Wystarczy tytuł z co najmniej jednym znakiem spoza białych znaków. Domyślna trudność to **Łatwe**. Dostępne poziomy to **Bardzo łatwe**, **Łatwe**, **Średnie** i **Trudne**.
- Opcjonalne pola obejmują notatki, termin kalendarzowy z możliwością wyczyszczenia, wybór wielu istniejących tagów oraz checklistę. W checkliście można dodawać i usuwać pozycje, zmieniać treść i kolejność oraz zaznaczać i odznaczać wykonanie.
- Wybór atrybutu postaci jest dostępny przy automatycznym przydziale punktów według zadań. Alias jest dostępny w trybie deweloperskim Habitiki.
- Potwierdzony zapis tworzy otwarte To Do, zamyka modal i odświeża listę z dotychczasowymi filtrami, wyszukiwaniem i sortowaniem. Błąd zapisu zachowuje formularz i pozwala ponowić próbę. **Anuluj** po zmianach pozwala wrócić do formularza lub potwierdzić odrzucenie.
- Zakres ogranicza się do tworzenia osobistych To Do i przypisywania istniejących tagów. Opcje dostępne wyłącznie przez API, w tym przypomnienia i ustawienie początkowego zwinięcia checklisty zadania, są poza zakresem.

## Ustalenia techniczne

- **U1 — Backend.** Sąsiednie repozytorium `task-manager-notion` montuje `routes/habitica.routes.ts` pod `/api/habitica`. Istniejące operacje używają JWT, Zod i danych połączenia zapisanych przy użytkowniku. W `services/habitica.ts` są `getHabiticaHeaders`, `habiticaRequest` i `habiticaGetTags`. `services/state-service.ts` wykorzystuje tagi do wzbogacenia listy zadań. Router udostępnia odczyt listy i operacje na istniejących zadaniach.
- **U2 — Frontend.** [Ekran zadań](../../src/app/pages/habitica-tasks/habitica-tasks.component.ts) odpowiada za zakładki, odświeżanie i filtrowanie. `availableTags()` wyprowadza opcje filtra z zadań, więc formularz potrzebuje osobnego odczytu wszystkich tagów konta. [Serwis zadań](../../src/app/services/habitica-tasks.service.ts) utrzymuje pamięć podręczną list z wersjonowaniem odpowiedzi. [Modal szczegółów](../../src/app/components/task-details/task-details.component.html) daje wzorzec PrimeNG Dialog, a ekran listy obsługuje przywrócenie fokusu.
- **U3 — Habitica.** Osobiste zadanie przyjmuje `POST /api/v3/tasks/user`. Odczyt profilu obsługuje projekcję przez `userFields`. Formularz webowy sprawdza `preferences.automaticAllocation === true` i `preferences.allocationMode === 'taskbased'` dla atrybutu oraz `preferences.developerMode` dla aliasu. [Tworzenie zadania](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/tasks.js#L49-L76) · [Odczyt profilu](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/user.js#L60-L88) · [Warunki pól formularza](https://github.com/HabitRPG/habitica/blob/develop/website/client/src/components/tasks/taskModal.vue#L1366-L1368) · [Przydział atrybutu](https://github.com/HabitRPG/habitica/blob/develop/website/client/src/components/tasks/taskModal.vue#L1514-L1519)

## Proponowane wybory techniczne

- **A1 — Kontrakt.** Proponowane uwierzytelnione trasy aplikacji to `GET /api/habitica/tasks/todo-options`, zwracające `tags: { id, name }[]`, `canSetAttribute` i `canSetAlias`, oraz `POST /api/habitica/tasks`, przyjmujące `text` i opcjonalne `notes`, `priority`, `date`, `tags`, `checklist`, `attribute`, `alias`. Serwer ustala właściciela i typ `todo`. Po potwierdzeniu utworzenia zwraca identyfikator zadania z Habitiki. Opcje konta pochodzą z pełnej listy tagów i projekcji trzech pól preferencji. Źródłem trwałości jest Habitica.
- **A2 — Mapowanie.** Poziomy trudności odpowiadają kolejno `0.1`, `1`, `1.5`, `2`. Termin w formularzu i kontrakcie aplikacji to `YYYY-MM-DD`. Zweryfikować zgodność daty zwróconej przez Habitica z odczytem w `Europe/Warsaw` przez istniejące `warsawDate`. Pozycje checklisty przechodzą w jednej operacji tworzenia jako uporządkowane pary `text` i `completed`. Atrybut to `str`, `int`, `per` lub `con`. W przypadku aliasu uwzględnić reguły Habitiki i czytelnie obsłużyć odrzucenie. [Schemat zadania w Habitice](https://github.com/HabitRPG/habitica/blob/develop/website/server/models/task.js#L55-L112)
- **A3 — Stan formularza.** Osobny dialog tworzenia, osadzony na ekranie zadań, z lokalnym szkicem. Ekran i serwis odpowiadają za komunikację z API oraz odświeżanie. W trakcie zapisu jedna próba pozostaje aktywna. Zmiana sesji lub połączenia z Habitica unieważnia szkic i odpowiedzi poprzedniego kontekstu.

## Zadania do implementacji

### T1 — Udostępnić opcje formularza i tworzenie To Do w backendzie

**Cel i pokrycie.** Zapewnić odczyt pełnych opcji z połączonego konta i zapis jednego osobistego To Do. Umożliwia US1-AC2–US1-AC7.

**Realizacja.** Użyć istniejącego routera, uwierzytelniania i klienta Habitiki. Odczytać pełną listę tagów i preferencje potrzebne do dwóch flag. Walidować pola zgodnie z A1–A2. Przy zapisie sprawdzić wybrane tagi i dostępność podanych pól zaawansowanych na aktualnym koncie. Rozróżnić potwierdzone utworzenie, odrzucenie danych oraz brak potwierdzenia zapisu. Błędy przekazywać w postaci nadającej się do wyświetlenia użytkownikowi.

**Odbiór i weryfikacja.** Odczyt zwraca również nieużywany tag i niezależne flagi dostępności pól. Poprawny tytuł bez dodatkowych danych skutkuje jednym żądaniem utworzenia otwartego To Do o trudności Łatwe. Rozszerzony przypadek przesyła wybrane wartości i zachowuje kolejność oraz stany pozycji checklisty. Pusty tytuł, nieistniejący dzień, obcy tag lub niedostępne pole są odrzucane przed operacją tworzenia. Sprawdzić uwierzytelnienie, żądanie do Habitiki i odpowiedzi błędów w testach trasy i serwisu z podstawionym API Habitiki. Uruchomić `npm run check` i odpowiednie testy backendu.

**Zależności.** Zadanie można rozpocząć od razu. Pierwszym krokiem jest ustalenie wspólnego kontraktu dla T1–T3 na podstawie A1.

### T2 — Zbudować modal i wprowadzenie kompletu danych

**Cel i pokrycie.** Przygotować formularz dostępny z przycisku w zakładce To Do. Obejmuje US1-AC1, część formularzową US1-AC2–US1-AC5 oraz US1-AC8.

**Realizacja.** Wykorzystać wzorzec istniejącego dialogu i etykiety trudności. Modal przyjmuje opcje konta i stan zapisu, a ekran obsługuje komunikację w T3. Dodać pole tytułu, notatki, cztery trudności, opcjonalny termin, wybór istniejących tagów, checklistę i dwa niezależne pola warunkowe. Podpiąć akcje zamykania dialogu pod ten sam mechanizm odrzucania zmienionego szkicu i przywrócić fokus do przycisku otwierającego.

**Odbiór i weryfikacja.** Przycisk jest dostępny w zakładce To Do. Formularz startuje z trudnością Łatwe, blokuje wysłanie pustego tytułu i tytułu z samych białych znaków. Na podstawionych opcjach pozwala wybrać kilka tagów, ustawić i wyczyścić datę, wykonać wszystkie operacje checklisty oraz wyświetlić każde pole zaawansowane wyłącznie przy odpowiedniej fladze. Sprawdzić oba wyniki anulowania, ponowne otwarcie po odrzuceniu oraz obsługę przycisku i modalu klawiaturą.

**Zależności.** Uzgodniony kontrakt A1. Można rozwijać z podstawionymi danymi równolegle z T1.

### T3 — Podłączyć zapis i odświeżyć listę z zachowaniem filtrów

**Cel i pokrycie.** Domknąć przepływ od otwarcia formularza do trwałego utworzenia i wyświetlenia zadania. Obejmuje US1-AC6 i US1-AC7 oraz pełny przebieg US1-AC2–US1-AC5.

**Realizacja.** Podłączyć odczyt opcji i zapis przez serwis zadań. Rozróżnić pustą listę tagów od błędu odczytu i umożliwić ponowne pobranie opcji. Po potwierdzeniu utworzenia unieważnić dane listy i wywołać jej istniejący przepływ odczytu, z zachowaniem zapytania, tagu, statusu, opcji **Tylko na dziś** i sortowania. Obsłużyć błąd odświeżenia jako błąd odczytu listy po udanym zapisie. Do unieważniania danych formularza wykorzystać sygnał zmiany konta i `UserService.integrationChanges$`.

**Odbiór i weryfikacja.** Po potwierdzonym zapisie modal się zamyka, a zadanie pojawia się bez ręcznego odświeżenia, gdy pasuje do filtrów. Przy niepasującym zadaniu kryteria filtrowania nadal obowiązują. Przy błędzie zapisu modal pokazuje komunikat i zachowuje wartości do ponowienia. Szybkie podwójne kliknięcie wysyła pojedyncze żądanie, a spóźniona odpowiedź z poprzedniego konta jest ignorowana. Po błędzie odświeżenia ponowienie dotyczy odczytu listy. Sprawdzić scenariusze w testach serwisu i strony oraz wykonać pełny przebieg z testowym kontem Habitica. Uruchomić odpowiednie testy frontendu i `npm run build`.

**Zależności.** T1 i T2.

## Kolejność i ryzyko integracji

Uzgodnić A1, następnie prowadzić T1 i T2 równolegle. T3 łączy oba rezultaty i weryfikuje cały scenariusz.

Po zerwaniu połączenia lub przekroczeniu czasu oczekiwania Habitica mogła utworzyć zadanie przed utratą odpowiedzi. Publiczny kontrakt tworzenia nie dokumentuje klucza idempotencji. W T1 i T3 odróżnić ten przypadek od potwierdzonego odrzucenia, zachować szkic, wyświetlić informację o braku potwierdzenia i pozwolić sprawdzić listę przed ręcznym ponowieniem. Klient nie ponawia operacji tworzenia automatycznie. Zweryfikować oddzielnie błąd odczytu listy po potwierdzonym zapisie oraz utratę odpowiedzi na żądanie zapisu. [Kontrakt tworzenia w Habitice](https://apidoc.habitica.com/#api-Task-CreateUserTasks)

## Pokrycie kryteriów

| Kryterium | Zadania | Weryfikacja po połączeniu |
| --- | --- | --- |
| US1-AC1 | T2 | Otworzyć formularz z zakładki To Do i sprawdzić trudność Łatwe. |
| US1-AC2 | T1, T2, T3 | Sprawdzić brak zapisu dla pustego tytułu i samych białych znaków. Zapisać sam tytuł i odczytać otwarte To Do w Habitice. |
| US1-AC3 | T1, T2, T3 | Zapisać notatkę, trudność, termin i dwa tagi, w tym jeden nieużywany. Porównać wartości po odczycie w Habitice. |
| US1-AC4 | T1, T2, T3 | Edytować, przestawić, zaznaczyć i usunąć wybrane pozycje. Po zapisie porównać tekst, kolejność i stany checklisty. |
| US1-AC5 | T1, T2, T3 | Przełączyć obie preferencje niezależnie. Sprawdzić dostępność pól i odczytać zapisany atrybut oraz alias. |
| US1-AC6 | T3 | Zapisać zadanie z aktywnymi filtrami, wyszukiwaniem i sortowaniem. Sprawdzić osobno zadanie pasujące i niepasujące do widoku. |
| US1-AC7 | T1, T3 | Zasymulować odrzucenie zapisu. Sprawdzić komunikat, zachowanie wpisów i skuteczny zapis po ponowieniu. |
| US1-AC8 | T2 | Zmienić formularz, wybrać Anuluj i wrócić do wpisów. Powtórzyć z potwierdzeniem odrzucenia i sprawdzić brak żądania zapisu. |
