# Dziennik postępów zadania Habitica To Do

Status: **doprecyzowany**  
Data: **2026-11-02**

Dokument opisuje uzgodnione zachowanie produktu i kryteria akceptacji. Status oznacza brak blokujących niejasności funkcjonalnych, nie zgodę na wdrożenie ani rozpoczęcie implementacji.

## Problem i cel

Użytkownik pracujący nad większym zadaniem potrzebuje zapisywać częściowe rezultaty i później odtworzyć przebieg pracy. Sam status ukończenia i pojedyncza notatka nie przedstawiają kolejnych postępów w czasie.

Celem jest prywatny dziennik przypisany do konkretnego To Do w Habitice: szybkie dodawanie opisów wykonanej pracy oraz przeglądanie ich na osi czasu.

## Kontekst obecnej aplikacji i materiały

- Szczegóły zadań Habitica są już otwierane z listy w modalu. Modal pokazuje m.in. status, daty, notatkę, trudność i tagi; nie zawiera dziennika postępów.
- Obecna notatka zadania jest osobnym polem. Dziennik dodaje wiele datowanych wpisów i nie zastępuje tej notatki.
- Aplikacja ma już Pomodoro, statystyki czasu pracy i cel minut. Ręcznie podany czas postępu ma od nich pozostać niezależny.
- Materiał wizualny użytkownika: obraz „HABITICA — Details view” z poziomą osią, punktami i kartami zawierającymi datę oraz opis postępu. Stanowi inspirację układu, nie specyfikację wszystkich kontrolek i kolorów.
- Sprawdzony kod: [modal szczegółów](../../src/app/components/task-details/task-details.component.html), [strona zadań Habitica](../../src/app/pages/habitica-tasks/habitica-tasks.component.ts), [model zadania](../../src/app/models/habitica.model.ts).
- Kontekst wcześniejszej zmiany: [szczegóły taska w modalu](../tasks/szczegoly-taska.md).

## User stories

### US1 — Zapisywanie postępu

Jako właściciel konta chcę dopisywać datowane opisy wykonanej pracy przy To Do, opcjonalnie z czasem pracy, aby zachowywać kolejne rezultaty bez konieczności ukończenia całego zadania.

### US2 — Przeglądanie przebiegu pracy

Jako właściciel konta chcę widzieć ostatnie postępy w szczegółach zadania oraz pełną historię na osobnej stronie, aby szybko sprawdzać aktualny stan i prześledzić przebieg większego zadania.

### US3 — Poprawianie dziennika

Jako właściciel konta chcę edytować i usuwać własne wpisy oraz dopisywać pracę z wcześniejszą datą, aby dziennik odpowiadał rzeczywistemu przebiegowi pracy.

## Zakres i zachowanie

### Zadania i prywatność

- Funkcja dotyczy wyłącznie **To Do w Habitice**.
- Dziennik jest prywatny w ramach konta aplikacji. Inny użytkownik nie może odczytywać ani zmieniać jego wpisów.
- Wpisy należą do konkretnego zadania; historia innego To Do nie może pojawić się w jego dzienniku.

### Dane wpisu

| Pole | Reguła |
| --- | --- |
| Data wykonanej pracy | Wymagana; domyślnie dziś. Można wskazać wcześniejszą datę. |
| Opis wykonanej pracy | Wymagany; opisuje konkretny postęp. |
| Czas pracy | Opcjonalny; informacja wyświetlana przy danym wpisie. |

Można zapisać wiele niezależnych wpisów z tą samą datą. Data wykonanej pracy decyduje o przypisaniu wpisu do dnia na osi, również przy dopisywaniu zaległych postępów. Czas nie jest wymagany do zapisania wpisu i nie zmienia statystyk ani celów Pomodoro.

### Szybkie dodawanie i podgląd w modalu

1. Użytkownik otwiera obecne szczegóły To Do z listy zadań.
2. Modal udostępnia akcję **„Dodaj postęp”** oraz podgląd ostatnich wpisów tego zadania.
3. Użytkownik podaje opis, pozostawia dzisiejszą datę lub wybiera wcześniejszą i opcjonalnie wpisuje czas pracy.
4. Po zapisie wpis jest widoczny w historii zadania i odpowiednim podglądzie ostatnich wpisów.
5. Akcja **„Zobacz całą historię”** otwiera osobną stronę historii tego samego To Do.

### Pełna historia

- Osobna strona jednoznacznie wskazuje, którego zadania dotyczy dziennik, i udostępnia pełną historię oraz dodawanie wpisów.
- Historia ma postać osi czasu uporządkowanej według dat wykonanej pracy.
- **Jedna data grupuje wszystkie osobne wpisy z tego dnia.** Każdy wpis zachowuje własny opis, opcjonalny czas i możliwość edycji oraz usunięcia.
- Przy dłuższej historii wszystkie wpisy pozostają osiągalne; podgląd w modalu nie ogranicza zakresu pełnej historii.
- Zapisane wpisy pozostają dostępne po ponownym otwarciu zadania i odświeżeniu aplikacji, dopóki zadanie spełnia regułę dostępności opisaną poniżej.

### Edycja i usuwanie

- Właściciel konta może zmienić datę, opis i opcjonalny czas istniejącego wpisu.
- Zmiana daty przenosi wpis do odpowiedniej grupy dnia na osi.
- Usunięcie dotyczy wybranego wpisu, bez usuwania pozostałych wpisów z tego samego dnia.
- Podgląd i pełna historia przedstawiają aktualne dane po dodaniu, edycji lub usunięciu wpisu.

### Dostępność po ukończeniu lub usunięciu zadania

- Historia jest dostępna **tylko dopóki zadanie istnieje w Habitice**.
- Ukończenie To Do samo w sobie nie blokuje dziennika ani jego edycji, jeżeli zadanie nadal istnieje i jest dostępne dla właściciela konta.
- Po usunięciu zadania w Habitice jego dziennik nie jest dostępny w aplikacji, również przez bezpośrednie wejście na stronę historii.
- Nie powstaje dodatkowa lista „Dzienniki zadań” ani archiwum historii zadań usuniętych.
- Brak zadania w aktualnie przefiltrowanej liście lub chwilowy błąd pobierania nie oznaczają potwierdzenia jego usunięcia.
- Powyższa decyzja dotyczy dostępności dziennika w produkcie; nie ustala automatycznego, trwałego kasowania wpisów z magazynu danych.

### Poza zakresem

- Daily, nawyki i zadania Notion.
- Współdzielenie dziennika lub dopisywanie postępów przez inne osoby.
- Doliczanie ręcznie podanego czasu do statystyk i celu minut Pomodoro.
- Osobna lista dzienników oraz dostęp do historii po usunięciu zadania w Habitice.

## Kryteria akceptacji

### US1 — Zapisywanie postępu

- **US1-AC1:** W szczegółach istniejącego To Do właściciel konta może uruchomić dodawanie postępu; funkcja nie jest dostępna dla Daily ani zadań Notion.
- **US1-AC2:** Nowy wpis ma domyślnie dzisiejszą datę. Użytkownik może zapisać datę i opis bez podawania czasu. Bez daty lub opisu wpis nie jest zapisywany.
- **US1-AC3:** Użytkownik może dodać do wpisu czas pracy. Czas pojawia się przy wpisie, a statystyki i cele Pomodoro pozostają bez zmian.
- **US1-AC4:** Dwa wpisy tego samego To Do z tą samą datą są zapisywane jako osobne wpisy. Dodanie kolejnego nie zastępuje wcześniejszego.
- **US1-AC5:** Wpis z datą wcześniejszą niż dziś pojawia się pod wskazaną datą wykonanej pracy, a nie pod datą jego wprowadzenia.
- **US1-AC6:** Po ponownym otwarciu szczegółów i odświeżeniu aplikacji zapisany wpis pozostaje dostępny przy właściwym zadaniu, jeśli zadanie nadal istnieje w Habitice.

### US2 — Przeglądanie przebiegu pracy

- **US2-AC1:** Modal pokazuje ostatnie wpisy wybranego To Do i udostępnia przejście do jego pełnej historii na osobnej stronie.
- **US2-AC2:** Pełna historia obejmuje wszystkie wpisy zadania, uporządkowane według dat wykonanej pracy i zgrupowane pod jedną datą dla każdego dnia. Każdy wpis pokazuje opis oraz czas, jeżeli go podano.
- **US2-AC3:** Na stronie pełnej historii można dodać wpis do tego samego zadania; nowy wpis jest uwzględniany również w podglądzie w modalu.
- **US2-AC4:** Wpisy innego zadania lub innego konta nie pojawiają się w dzienniku. Inne konto nie może odczytać historii również przez bezpośredni adres strony.
- **US2-AC5:** Ukończone, nadal istniejące To Do zachowuje dostęp do dziennika i operacji na wpisach. Po potwierdzonym usunięciu zadania historia nie jest dostępna, także z wcześniej otwartego adresu strony. Nie powstaje dodatkowa lista dzienników.

### US3 — Poprawianie dziennika

- **US3-AC1:** Właściciel konta może zmienić opis, datę i opcjonalny czas wpisu; po zapisie oba widoki historii prezentują aktualne dane.
- **US3-AC2:** Po zmianie daty wpis pojawia się pod nową datą i nie jest już widoczny w poprzedniej grupie dnia.
- **US3-AC3:** Po usunięciu wybranego wpisu znika on z historii i podglądu w modalu. Inne wpisy tego samego dnia pozostają dostępne.
- **US3-AC4:** Inne konto nie może edytować ani usuwać wpisów właściciela dziennika.

## Szczegóły prezentacji do ustalenia podczas projektowania

Nie blokują dekompozycji funkcji i nie zmieniają uzgodnionych reguł:

- Rekomendowany układ na komputerze: pozioma oś z kartami dni inspirowana załącznikiem, z możliwością dotarcia do dalszych dat. Na telefonie rekomendowana jest oś pionowa dla czytelności.
- Dokładna liczba ostatnich wpisów pokazywanych w modalu, wygląd formularza, sposób wpisywania czasu i rozmieszczenie akcji edycji oraz usuwania pozostają do projektu UI.

Nie pozostały blokujące pytania funkcjonalne. Dokument nie zawiera planu technicznego ani zadań implementacyjnych.
