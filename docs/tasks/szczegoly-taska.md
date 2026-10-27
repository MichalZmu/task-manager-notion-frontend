# Szczegóły taska w modalu

Status planu: **gotowy do implementacji**.

## Cel i zakres

Usunąć ustawianie trudności z list Habitica i udostępnić je w szczegółach zadania otwieranych z wiersza. Zmiana obejmuje To Do, Daily i sekcje widoku Dzisiaj. Nie obejmuje edycji nazwy, opisu, terminów ani zmian API.

## Ustalenia i założenia

- U1: Użytkownik zlecił projekt i implementację modalu oraz przeniesienie ustawiania trudności z listy do szczegółów.
- U2: `TaskListComponent` jest wspólny dla To Do, Daily i Dzisiaj. W stanie wyjściowym zawierał edytowalne gwiazdki.
- U3: `HabiticaTasksComponent.changeDifficulty` obsługuje zapis, blokowanie równoległych operacji i błędy. Mapowanie poziomów 1–4 na priorytety Habitica wynosi 0.1, 1, 1.5, 2. Daily mają trudność tylko do odczytu.
- U4: Model `HabiticaTask` zawiera nazwę, notatki, status, daty i tagi. Projekt używa Angular, PrimeNG Dialog i tokenów w `src/assets/scss/_variables.scss`.
- A1: Modal prezentuje nazwę, typ, status, opis/notatki, daty i tagi. Edytowana jest wyłącznie trudność To Do; ograniczenie Daily pozostaje zgodne z U3.
- A2: Wybór poziomu zapisuje się od razu przez istniejący serwis. Do potwierdzenia pozostaje widoczna poprzednia wartość; błąd umożliwia ponowienie wyboru.
- A3: Kliknięcie wiersza otwiera szczegóły. Przyciski ukończenia, przypięcia i skupienia zachowują osobne działanie. Otwieranie działa także Enterem i spacją.
- A4: Modal używa istniejących kolorów i PrimeNG Dialog: pułapka fokusu, Escape, zamknięcie przyciskiem lub tłem, przywrócenie fokusu i układ mobilny.

## Zadania do implementacji

### T1 — Uprościć listę i podłączyć otwieranie szczegółów

- **Cel i zakres:** usunąć kontrolkę trudności i jej zdarzenia z `TaskListComponent`; dodać zdarzenie otwierania szczegółów we wszystkich instancjach listy Habitica.
- **Założenia:** U2, A3; pozostawić blokadę ukończenia w czasie zapisu trudności oraz dotychczasowe akcje wiersza.
- **Kryteria akceptacji:** lista nie udostępnia ustawiania trudności; kliknięcie treści i wolnej powierzchni wiersza otwiera właściwe zadanie; osobne akcje nie otwierają modalu; Enter/spacja otwierają szczegóły.
- **Zależności:** brak; integracja z T2.
- **Weryfikacja:** scenariusze interakcji w istniejącym zestawie testów strony oraz przegląd w przeglądarce.

### T2 — Zaprojektować i wdrożyć modal szczegółów z zapisem trudności

- **Cel i zakres:** nowy komponent szczegółów Habitica z sekcjami informacji, notatki i trudności; integracja z istniejącym stanem i serwisem strony.
- **Założenia:** U3–U4, A1–A4. Przechowywać identyfikator wybranego zadania, odczytywać aktualne dane niezależnie od sortowania i filtrowania. Zamknąć szczegóły po zmianie konta lub widoku. Puste i nieprawidłowe dane pokazywać jako brak informacji. Notatki renderować jako tekst.
- **Kryteria akceptacji:** modal pokazuje właściwe dane To Do/Daily; cztery opisane poziomy trudności są dostępne wyłącznie dla To Do; zapis używa istniejącego mapowania; podczas zapisu nie można wysłać kolejnego wyboru ani ukończyć tego zadania; błąd zachowuje potwierdzoną wartość i pozwala ponowić; ponowne otwarcie pokazuje aktualną wartość; Dzisiaj zachowuje spójność zadania występującego w kilku sekcjach.
- **Kryteria dostępności:** modal ma nazwę i etykietę zamknięcia, zatrzymuje fokus, zamyka się przez Escape/tło/przycisk i oddaje fokus do wywołującego elementu; na wąskim ekranie treść przewija się bez poziomego przepełnienia.
- **Zależności:** T1 do integracji; brak blokujących pytań.
- **Weryfikacja:** testy zapisu, błędu, ponownego otwarcia, Daily, Dzisiaj i zmiany konta; build produkcyjny; podgląd desktop/mobile.

## Kolejność i ryzyka

T1 → T2 → wspólna weryfikacja. Backend nie wymaga zmian. Istniejący podgląd `/__habitica-daily-preview` umożliwia weryfikację UI bez zmian danych konta. Rzeczywisty zapis do Habitica jest objęty istniejącym kontraktem serwisu; testy frontendowe korzystają z atrap odpowiedzi API.

## Realizacja i weryfikacja — 26.10.2026

T1 i T2 zaimplementowane. Nowy `TaskDetailsComponent` wykorzystuje PrimeNG Dialog i tokeny projektu. Lista emituje otwarcie szczegółów; zapis trudności pozostaje w istniejącej logice strony i serwisie.

- Wszystkie 118 testów zakończyło się powodzeniem, w tym zapis i błąd trudności, ponowne otwarcie po zapisie, zmiana konta, Daily, filtrowanie oraz powtórzenia taska w Dzisiaj.
- Build produkcyjny i kontrola artefaktu zakończyły się powodzeniem. Pozostają wcześniejsze ostrzeżenia budżetu stylów tabeli i dashboardu.
- W przeglądarce sprawdzono wygląd desktop oraz ramkę o szerokości 390 px, zmianę poziomu klawiaturą, otwieranie Enterem/spacją, zamknięcie Escape/tłem oraz powrót fokusu po animacji.

### Uproszczenie wyboru trudności

Po uwadze użytkownika wybór trudności ma postać jednego wiersza „Trudność” z kompaktową listą rozwijaną. Usunięto kafelki, gwiazdki, ramkę i tekst instrukcji. Zakres T2 oraz automatyczny zapis, potwierdzanie wartości i obsługa błędów pozostają aktualne.
