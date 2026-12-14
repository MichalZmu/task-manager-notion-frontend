# Zarządzanie nawykami Habitica w Rutynach

Extends: docs/refinements/rutyny-habitica.md

## 📝 TLDR

W „Rutynach” użytkownik z połączonym kontem Habitica będzie mógł przeglądać własne nawyki, tworzyć nowe i edytować ich nazwę oraz opcjonalną notatkę. Akcja „Utwórz i przypisz” na karcie grupy pozwoli zrobić oba kroki w jednym formularzu. Po zapisaniu nawyku w Habitica przypisanie będzie można ponowić niezależnie.

## 📝 Problem Statement

Obecny ekran pokazuje grupy, a wybór nawyków przy dodawaniu obejmuje pozycje kwalifikujące się do przypisania. Brakuje listy wszystkich własnych nawyków oraz akcji zapisu ich treści. Gdy w trakcie układania grupy użytkownik chce dodać nowy nawyk lub poprawić nazwę istniejącego, przechodzi do Habitica i wraca do Rutyn. [Uzgodniony brief](briefs/2026-12-14-zarzadzanie-nawykami-w-rutynach.md).

## 📝 Proposed Solution

Przycisk „Zarządzaj nawykami” na stronie Rutyn otwiera listę własnych nawyków połączonego konta, również tych bez przypisania lub z wyłączonym `+`. Lista prowadzi do formularza „Dodaj nawyk” i „Edytuj”. Akcja „Utwórz i przypisz” na karcie grupy otwiera ten sam formularz z nazwą grupy w kontekście zapisu. Tworzenie z listy pozostawia nawyk bez grupy.

Rozważano zakładkę w „Zadaniach Habitica” oraz obecną ścieżkę przez Habitica. Umieszczenie formularza przy grupie usuwa dodatkową nawigację w scenariuszu, który zgłosił użytkownik. Habitica udostępnia osobne akcje listy, tworzenia i edycji zadań oraz ustawienia kierunku nawyku. Loop pokazuje nazwę i notatkę w przepływie edycji, a własne ustawienia częstotliwości rozwiązuje w ramach swojej aplikacji. Proponowany formularz obejmuje dwa pola treści uzgodnione dla Rutyn. [Kontroler zadań Habitica](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/tasks.js), [Loop Habit Tracker](https://github.com/iSoron/uhabits/releases).

## Resolved assumptions (autonomous defaults)

| Pytanie | Przyjęte rozwiązanie | Uzasadnienie | Odwracalność |
| --- | --- | --- | --- |
| Jak podzielić dostawę? | Jedna specyfikacja. Najpierw lista i edycja, potem tworzenie i przypisanie. Tworzenie samodzielne i z grupy korzystają z jednego formularza. | Wczesny etap już umożliwia zarządzanie istniejącymi nawykami, a drugi domyka przepływ z briefu. | Odwracalne etapami. |
| Co robi formularz po niejednoznacznym wyniku tworzenia? | Pokazuje niepotwierdzony wynik i umożliwia ponowne pobranie listy. Nie wysyła automatycznie kolejnego tworzenia. | Ponowienie po zerwaniu połączenia może stworzyć drugi nawyk. Sama zgodność nazw nie potwierdza tożsamości. | Odwracalne w UI, bez nowej trwałej tabeli operacji. |
| Jak długo aplikacja zachowuje stan ponowienia przypisania? | Przez czas otwarcia widoku w tym samym kontekście konta. Po ponownym wejściu zapisany nawyk da się dodać istniejącą akcją „Dodaj nawyki”. | Wystarczą potwierdzone identyfikatory i stan widoku. | Odwracalne, bez zapisów w pamięci trwałej przeglądarki. |
| Jaki kierunek ma tworzony nawyk? | Serwer wysyła `up: true` i `down: false`. | Aktywny `+` umożliwia przypisanie, a formularz nie udostępnia ustawiania kierunku. | Ustawienie dotyczy nowych nawyków tworzonych przez tę funkcję. |

## 📝 Delta

### Capability: routine-habit-management

#### ADDED Requirement: Przegląd własnych nawyków

Lista SHALL obejmować wszystkie własne nawyki połączonego konta Habitica i odróżniać nawyki niedostępne do przypisania z powodu wyłączonego `+`.

##### Scenario: Nawyk spoza grupy
- WHEN osobisty nawyk nie należy do żadnej grupy albo ma wyłączony `+`
- THEN jest widoczny na liście i można go edytować, a wyłączony `+` wyklucza go z wyboru do przypisania

#### ADDED Requirement: Edycja nazwy i notatki

Formularz SHALL zapisać wyłącznie nazwę i opcjonalną notatkę wybranego własnego nawyku.

##### Scenario: Zmiana treści przypisanego nawyku
- WHEN użytkownik zmieni nazwę i wyczyści notatkę nawyku występującego w dwóch grupach
- THEN lista pokazuje nową nazwę i pustą notatkę, obie grupy pokazują nową nazwę pod tym samym identyfikatorem, a stan wykonania i ustawienia Habitica pozostają zachowane

#### ADDED Requirement: Utworzenie własnego nawyku

Aplikacja SHALL tworzyć własny nawyk Habitica z aktywnym `+` po zatwierdzeniu formularza z niepustą nazwą.

##### Scenario: Utworzenie z listy
- WHEN zapis z listy zakończy się potwierdzonym sukcesem
- THEN nowy nawyk pojawia się na liście i w wyborze do grup, bez automatycznego przypisania

##### Scenario: Niepotwierdzony zapis
- WHEN nie można ustalić wyniku żądania tworzenia
- THEN użytkownik widzi komunikat o niepotwierdzonym wyniku i może odświeżyć listę, a aplikacja nie ponawia automatycznie tworzenia

#### ADDED Requirement: Utworzenie z przypisaniem do otwartej grupy

Aplikacja SHALL przypisać potwierdzony identyfikator nowego nawyku do wskazanej grupy i osobno zakomunikować wynik przypisania.

##### Scenario: Oba zapisy zakończone
- WHEN Habitica zwróci identyfikator nowego nawyku i zapis grupy się uda
- THEN nawyk pojawia się na końcu grupy dokładnie raz

##### Scenario: Zapisany nawyk i niepotwierdzone przypisanie
- WHEN zapis nawyku się uda, ale przypisanie nie powiedzie się lub jego wynik pozostanie nieznany
- THEN użytkownik widzi zapisany nawyk na liście, a ponowienie dotyczy tylko przypisania tego identyfikatora do tej grupy

## 📝 Architecture

Frontend rozszerza `RoutinesComponent` i `RoutinesService`, używając dotychczasowych komponentów przycisków, pól i dialogów. Lista ma własny stan ładowania, błędu i pustych danych. Odczyt istniejących grup i dziennego postępu działa niezależnie od odczytu listy. Widok demonstracyjny obsługuje odpowiedniki nowych operacji wyłącznie na danych demo.

Backend rozszerza uwierzytelniony router Rutyn i adapter Habitica. Odczyt listy korzysta z `GET /tasks/user?type=habits` i filtruje typ `habit`, właściciela oraz brak identyfikatora grupy Habitica. Walidacja właściciela, typu i braku grupy obowiązuje również przed edycją. Tworzenie wysyła `POST /tasks/user` z typem `habit` i ustalonym kierunkiem. Edycja wysyła `PUT /tasks/:taskId` wyłącznie z dopuszczonymi polami treści. Nazwy i notatki renderowane są jako tekst. [Implementacja API Habitica](https://github.com/HabitRPG/habitica/blob/develop/website/server/controllers/api-v3/tasks.js).

Przypisanie jest odrębnym, idempotentnym zapisem w bazie aplikacji. Backend najpierw sprawdza właściciela, konto Habitica i grupę. Jeśli ID już występuje w grupie, zwraca sukces bez zmiany kolejności, także gdy nawyk później stracił `+`. Tylko nowe dopisanie wymaga aktualnej kwalifikacji nawyku i atomowego, warunkowego zapisu do bieżącego dokumentu grupy. Jeśli równoległy zapis zdążył dodać to samo ID, potwierdź istniejące przypisanie. Operacja nie zastępuje tablicy całym szkicem z formularza i nie rusza wpisów ukończeń.

## 📝 Data Model

Habitica jest źródłem nazwy, notatki i kierunku nawyku. MongoDB przechowuje przypisania w dotychczasowym `Routine.habitIds`, a historię odhaczeń w `RoutineExecution`. Odpowiedź listy zawiera `id`, `text`, `notes` (pusty tekst dla braku notatki) i `assignable`. Odczyt `GET /api/routines` nadal zwraca obecną reprezentację postępu i niedostępnych przypisań. Zmiana nie wymaga migracji ani lokalnej kopii notatek.

## 📝 API Contracts

| Operacja | Żądanie | Sukces |
| --- | --- | --- |
| `GET /api/routines/habits` | `?habiticaUserId=<oczekiwane konto>` | `200 { habits: HabitSummary[] }` |
| `POST /api/routines/habits` | `{ habiticaUserId, text, notes? }` | `201 { habit: HabitSummary }` |
| `PUT /api/routines/habits/:habitId` | `{ habiticaUserId, text, notes? }`. Pominięta notatka zachowuje aktualną wartość, `""` ją czyści. | `200 { habit: HabitSummary }` |
| `PUT /api/routines/:routineId/habits/:habitId` | `{ habiticaUserId }` | `200 { routine: RoutineItem }`, także dla istniejącego przypisania |

`HabitSummary` odpowiada projekcji z sekcji Data Model. Wymagana nazwa jest przycinana z zewnętrznych spacji. Notatka może być pusta albo wielowierszowa. API odrzuca obce pola i waliduje identyfikatory tak jak istniejący router Rutyn. Właściciel pochodzi z sesji aplikacji. `habiticaUserId` służy wyłącznie do porównania z aktualną integracją właściciela. Backend używa poświadczeń tego konta, sprawdza aktualność kontekstu przed zapisem i ponownie przed zwróceniem wyniku.

Błędy stosują dotychczasowe kody routera dla nieprawidłowych danych, braku integracji, zmiany kontekstu, niedostępności do przypisania i braku rutyny. Nawyk brakujący albo spoza zakresu edycji zwraca ten sam `404 HABIT_NOT_FOUND`. `502 HABIT_CREATE_UNCONFIRMED` oznacza, że wysłano tworzenie, ale skutku nie da się potwierdzić. Gdy połączenie przerywa się wcześniej niż aplikacja odbierze odpowiedź, frontend stosuje ten sam stan niepotwierdzony. Odpowiedzi używają `Cache-Control: no-store` i nie przekazują surowych danych, poświadczeń ani błędów Habitica.

## 📝 UI/UX

Lista „Zarządzaj nawykami” otwiera się w obrębie strony Rutyn i działa również bez utworzonych grup. Każdy wiersz ma nazwę i przycisk „Edytuj” z dostępną nazwą zawierającą nazwę nawyku. Nawyki z wyłączonym `+` nadal można edytować. Przy nich lista pokazuje informację „Nie można przypisać do rutyny”. Formularz używa pól „Nazwa nawyku” i „Notatka (opcjonalnie)”. Przy wejściu z grupy pokazuje jej nazwę i akcję „Utwórz i przypisz”.

Pierwsza akcja zapisu blokuje powtórne zatwierdzenie do otrzymania wyniku. Informacja o zapisie i osobnym przypisaniu jest dostępna dla czytników ekranu. Błąd zachowuje szkic. Po zamknięciu formularza fokus wraca do akcji otwierającej. Na wąskim ekranie formularz i akcje mieszczą się bez przewijania w poziomie. Brak konta korzysta z komunikatu integracji na stronie „Rutyny”.

## 📝 Edge Cases & Failure Scenarios

- **Nawyk istnieje, przypisanie się nie udało.** Pokaż „Nawyk zapisany w Habitica” oraz informację o braku potwierdzenia przypisania. „Ponów przypisanie” wysyła tylko żądanie z tym samym ID. Jeśli grupę usunięto albo ID nadal nie jest przypisane i nawyk przestał się kwalifikować, zakończ ponowienie, pokaż powód i pozostaw nawyk na liście, o ile nadal istnieje.
- **Nie wiadomo, czy nawyk powstał.** Zachowaj szkic. Zamiast automatycznego ponowienia udostępnij „Odśwież listę”. Po pomyślnym odświeżeniu użytkownik może wybrać istniejący nawyk w grupie lub świadomie rozpocząć nowy zapis. Nie dopasowuj nawyków po samej nazwie.
- **Edycja nie została potwierdzona.** Zachowaj szkic i przy kolejnym odczycie pokaż stan Habitica. Użytkownik może świadomie ponowić edycję tego samego ID. Jeśli nawyk został usunięty, pokaż błąd braku i odśwież listę.
- **Zmiana konta lub sesji.** Zamknij formularz, usuń lokalny stan ponowienia i odrzuć spóźnioną odpowiedź. Przerwij dalsze kroki starej operacji. Operacja już przyjęta przez Habitica może zapisać zmianę na poprzednim koncie. Po powrocie do tego konta kolejny odczyt pokaże jego aktualny stan.
- **Odświeżenie w trakcie zapisu.** Wynik odczytu rozpoczętego przed udanym zapisem nie zastępuje nowszej treści w UI. Aktualizacja grupy po edycji zmienia nazwę pozycji według ID, a postęp pochodzi nadal z mechanizmu Rutyn. Nieudany odczyt listy ma własne „Spróbuj ponownie”.

## 📝 Risks & Impact Review

Nowe endpointy można wdrożyć przed frontendem. Dotychczasowy klient zachowuje zgodność, a po cofnięciu frontendu zapisane nawyki nadal dostępne są w Habitica. Jedno kliknięcie składa się z dwóch zapisów w różnych systemach, więc ekran musi rozpoznać częściowy sukces bez usuwania zapisanego nawyku. Brak trwałego klucza idempotencji dla tworzenia ogranicza automatyczne odzyskiwanie po niepotwierdzonej odpowiedzi. Nazwy i notatki pozostają danymi prywatnymi połączonego konta oraz są pomijane w logach operacji.

## 📋 Phasing

1. **Lista i edycja.** Użytkownik widzi własne nawyki i edytuje dwie wartości tekstowe ze strony Rutyn. Akcje tworzenia pojawiają się w drugim wydaniu.
2. **Tworzenie i przypisanie.** Użytkownik tworzy nawyk z listy albo przypisuje go w tym samym przepływie z karty grupy.

## 📋 Implementation Plan

1. **API listy i edycji.** Dodaj projekcję i zapis ograniczony do dwóch pól. Jednostkowo sprawdź filtrowanie, zapisywanie i czyszczenie notatki, błędy Habitica, zmianę integracji i izolację kont. Przed podłączeniem GUI potwierdź zgodność istniejącego odczytu, przypisywania i odhaczania.
2. **Lista i formularz edycji.** Podłącz widok i jego odpowiednik demo. Zweryfikuj pustą listę, ładowanie, odświeżanie po błędzie, zachowanie szkicu i rozpropagowanie nazwy do wszystkich grup na podstawie ID.
3. **API tworzenia i przypisania.** Sprawdź dozwolone wartości kontraktu Habitica z mockiem HTTP. Dodaj osobną operację atomowego przypisania i zweryfikuj równoległe duplikaty oraz różne dopisania, brak grupy, zmianę konta i brak `+`. Integracje uruchom na izolowanej MongoDB z atrapą Habitica.
4. **Przepływ tworzenia w UI i demo.** Podłącz akcje z listy i karty grupy. Sprawdź odrębne komunikaty, pojedynczy POST przy powtórzonym kliknięciu, stan niepotwierdzonego tworzenia, ponowienie samego przypisania i wygaszanie stanu przy zmianie konta. E2E przechodzi przez aplikację i pełne API na izolowanej MongoDB, bez produkcyjnych danych i sekretów.
5. **Walidacja i archiwizacja delty.** Przy każdym wydaniu w zmienianych repozytoriach uruchom kontrole z ich `AGENTS.md`, w tym `npm run check`, `npm run lint`, `npm run test:coverage` i `npm run build`. Testami jednostkowymi pokryj 100% dodanych i zmienionych linii, instrukcji, funkcji i gałęzi. W PR implementacyjnym zapisz wymagania i scenariusze w `.ai/specs/capabilities/routine-habit-management.md` z odnośnikiem do tej specyfikacji.
