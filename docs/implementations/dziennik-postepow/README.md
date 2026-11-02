# Dziennik postępów To Do

Status: **zaimplementowany**, 2026-11-02. Zmiana obejmuje frontend oraz sąsiedni backend `task-manager-notion`.

## Dostępne zachowanie

- W szczegółach To Do znajduje się sekcja „Postępy prac”, trzy ostatnie wpisy i formularz „Dodaj postęp”. Daily nie udostępnia dziennika.
- „Zobacz całą historię” prowadzi do `/habitica-tasks/:taskId/progress`. Strona działa również po bezpośrednim wejściu i odświeżeniu.
- Wpis zawiera datę pracy, wielowierszowy opis i opcjonalny czas w minutach. Domyślna data to dziś w `Europe/Warsaw`; można dodawać wpisy z wcześniejszych dni.
- Wiele wpisów jednego dnia trafia do wspólnej grupy. Na komputerze karty mają poziomą oś, a na telefonie pionową. Kolejne strony historii są dostępne przez „Pokaż wcześniejsze wpisy”.
- Wpisy można edytować i usuwać. Zapis z datą wcześniejszą niż najnowsza strona danych pozostaje widoczny na pełnej osi; podgląd w modalu nadal pokazuje ostatnie wpisy.
- Czas wpisany przy postępie nie zasila Pomodoro, celów ani statystyk wykonania zadań.
- Ukończone To Do zachowuje dziennik. Potwierdzony brak zadania w Habitice blokuje dostęp także przez URL; błędy integracji mają oddzielny stan. Nie powstaje archiwum ani automatyczny proces kasowania danych.

## Integracja

Frontend korzysta ze wspólnych komponentów `TaskProgressComponent`, `ProgressEntryFormComponent` i `ProgressTimelineComponent` oraz stanu `TaskProgressService`. Rozszerzono obecny modal PrimeNG Dialog i użyto istniejących tokenów. Dopasowano też tło modalu do tokenów aplikacji, aby systemowy ciemny motyw PrimeNG nie obniżał kontrastu tekstu.

Backend zapisuje wpisy w `TaskProgressEntry`. Każdy odczyt i zapis wymaga JWT, sprawdzenia zadania w Habitice i filtrowania po właścicielu, kontekście integracji oraz ID zadania. Identyfikator operacji tworzenia z unikalnym indeksem zapobiega duplikatom przy ponowieniu tego samego zapisu.

| Endpoint | Dane |
| --- | --- |
| `GET /api/habitica/tasks/:taskId/progress` | `limit`, opcjonalny `cursor`; odpowiedź: `task`, `entries`, `nextCursor`. |
| `POST /api/habitica/tasks/:taskId/progress` | `workDate`, `description`, opcjonalne `durationMinutes`, `operationId`; odpowiedź: `entry`. |
| `PUT /api/habitica/tasks/:taskId/progress/:entryId` | `workDate`, `description`, opcjonalne `durationMinutes`; `null` usuwa czas; odpowiedź: `entry`. |
| `DELETE /api/habitica/tasks/:taskId/progress/:entryId` | Odpowiedź: `id` usuniętego wpisu. |

Nowa kolekcja i indeksy nie wymagają migracji istniejących wpisów. Funkcja wymaga uruchomienia zmienionego backendu razem z frontendem.

## Weryfikacja

- 69 testów backendu, w tym nowe przypadki ukończonego/obcego zadania, walidacji i błędów Habitiki.
- Test API na izolowanej MongoDB: CRUD, trwałość, ponowienie zapisu, izolacja kont, stronicowanie wspólnej daty oraz zablokowanie wszystkich operacji po usunięciu zadania. Dane pozostają w bazie, a sesje Pomodoro nie są tworzone.
- 125 testów frontendu; obejmują formularz, zapis i ponowienie, edycję daty/czasu, usuwanie, grupowanie stron, zmianę konta/integracji i bezpośrednią trasę ukończonego zadania.
- Po końcowej poprawce widoczności zaległego wpisu i odświeżania przy fokusie ponownie przeszło 7 testów komponentu/strony oraz build.
- Kontrola typów backendu, build produkcyjny frontendu i sprawdzenie artefaktu. Build zachowuje wcześniejsze ostrzeżenia budżetu stylów dashboardu i tabeli; nowe komponenty mieszczą się w budżecie.
- Podgląd w przeglądarce przy 1280 px i 390 px: oś, modal, formularz, zapis i obsługa fokusu; na telefonie brak poziomego przepełnienia strony.

Testy API używają atrap Habitiki i tymczasowej bazy. Podgląd wizualny korzystał z przykładowych danych. Tymczasowa trasa podglądu została usunięta z kodu.

Materiały: [widok komputerowy](desktop.jpg), [telefon](mobile.jpg), [formularz w modalu](modal.jpg), [refinement](../../refinements/dziennik-postepow-zadania.md), [plan](../../tasks/dziennik-postepow-zadania.md).
