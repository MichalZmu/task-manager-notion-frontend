# Zarządzanie nawykami Habitica w Rutynach

- Date: 2026-12-14
- Category: feature
- Priority signal: medium — brak zarządzania nawykami przerywa przepływ układania rutyny.
- Risk signal: medium — utworzenie nawyku w Habitica i zapis przypisania w aplikacji mogą powieść się niezależnie.
- Routing: Next: om-auto-write-spec "Zarządzanie nawykami Habitica w Rutynach — brief: .ai/specs/briefs/2026-12-14-zarzadzanie-nawykami-w-rutynach.md"

## Problem

Strona „Rutyny” pozwala tworzyć grupy i przypisywać do nich istniejące nawyki Habitica. Użytkownik nie ma tam pełnej listy własnych nawyków. Gdy podczas układania grupy chce dodać nowy nawyk lub zmienić opis istniejącego, musi przejść do Habitica i wrócić do „Rutyn”.

## Agreed direction

Na stronie „Rutyny” dodaj dostęp do listy własnych nawyków połączonego konta Habitica oraz do formularza dodawania i edycji. Z otwartej grupy udostępnij akcję „Utwórz i przypisz”, która zapisuje nowy nawyk w Habitica i dodaje go do tej grupy. Użytkownik wybrał ten wariant po rozważeniu zakładki w „Zadaniach Habitica” oraz dalszego korzystania z edycji w Habitica. Umiejscowienie funkcji w „Rutynach” pozwala dokończyć układanie grupy w jednym widoku.

Specyfikacja powinna opisać obsługę częściowego zapisu. Gdy nawyk został utworzony, a przypisanie się nie udało, użytkownik powinien widzieć wynik obu operacji i móc ponowić samo przypisanie.

## Resolved unknowns

| Pytanie | Ustalenie |
| --- | --- |
| Gdzie użytkownik zarządza nawykami? | Na stronie „Rutyny”, z poziomu listy nawyków oraz z otwartej grupy przy tworzeniu z przypisaniem. |
| Co obejmuje lista? | Wszystkie własne nawyki połączonego konta Habitica, w tym nieprzypisane i te z wyłączonym `+`. |
| Co można edytować? | Nazwę i opcjonalną notatkę. |
| Co można przypisać do grupy? | Własne nawyki z włączonym `+`, zgodnie z obecną regułą. Nowy nawyk ma domyślnie włączony `+`, więc można od razu przypisać go do otwartej grupy. |

## Non-goals

- Edycja kierunku `+/−`, trudności i tagów.
- Usuwanie nawyków z Habitica.

## Affected areas

- Widok i serwis „Rutyny” w aplikacji frontendowej.
- Integracja Habitica używana przez API rutyn. Obecny odczyt zwraca nawyki kwalifikujące się do przypisania oraz niedostępne pozycje, które już są w grupach.
