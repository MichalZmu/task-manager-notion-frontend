# Rutyny — kontenery nawyków z Habitica

**Status:** doprecyzowany  
**Data:** 2026-11-28

## Problem i cel

Użytkownik chce grupować istniejące nawyki z Habitica w uporządkowane zestawy,
np. „Nawyki poranne”, i wykonywać je bez przechodzenia między aplikacjami.
Rutyny pokazują dzisiejszy postęp oraz zapisują dodatnie wykonania w Habitica.

## User stories

- **US1:** Jako użytkownik z połączonym kontem Habitica chcę tworzyć i porządkować
  kontenery nawyków, aby przygotować własne rutyny.
- **US2:** Jako użytkownik chcę odhaczać nawyki w dowolnej kolejności, aby realizować
  rutynę i zapisywać wykonania w Habitica.
- **US3:** Jako użytkownik chcę widzieć wspólny dzienny stan nawyków, aby unikać
  ponownego naliczania tego samego wykonania.

## Zakres i zachowanie

### Organizowanie rutyn

Strona **Rutyny** (`/routines`) jest dostępna z menu dla zalogowanego użytkownika
przy włączonym module Habitica.

Użytkownik może tworzyć kontenery, zmieniać ich nazwy i usuwać je. W kontenerze
może wyszukiwać i dodawać istniejące nawyki, usuwać przypisania oraz zmieniać
kolejność przyciskami **W górę** i **W dół**, również z klawiatury.

Ten sam nawyk może występować w kilku kontenerach, ale tylko raz w każdym z nich.
Usunięcie przypisania lub kontenera nie usuwa nawyku z Habitica.

Kontenery i kolejność pozycji są zapisywane na koncie użytkownika. Każde
połączone konto Habitica ma osobny zestaw rutyn. Po zmianie konta widoczny jest
jego zestaw; powrót do poprzedniego przywraca wcześniejsze kontenery.

### Wykonywanie i postęp

Każdy kontener pokazuje nazwę, uporządkowaną listę oraz postęp, np. „2 z 4”.
Kolejność nie blokuje wykonywania dalszych pozycji.

Odhaczenie zapisuje jedno dodatnie wykonanie **+** w Habitica. W trakcie zapisu
ponowne kliknięcie jest blokowane we wszystkich kontenerach zawierających ten
nawyk. Po potwierdzeniu wykonania nawyk zostaje odhaczony wszędzie.

Dodatnie wykonanie bezpośrednio w Habitica również zalicza nawyk po odświeżeniu
danych. Pierwsza wersja nie pozwala cofać odhaczeń ani ręcznie resetować dnia.

Dzienny postęp resetuje się zgodnie ze strefą i godziną rozpoczęcia dnia na
koncie Habitica. Zawartość i kolejność kontenerów pozostają zachowane. Dane
odświeżają się po zmianie dnia, powrocie do karty oraz użyciu **Odśwież**.

### Niedostępność i błędy

Usunięty lub niedostępny nawyk pozostaje na liście z odpowiednim oznaczeniem
i możliwością usunięcia przypisania. Nie wlicza się do postępu: kontener może
pokazywać „2 z 3” oraz „1 niedostępny”. Przy braku dostępnych pozycji pokazuje
„Brak dostępnych nawyków”.

Błąd odczytu nie oznacza, że nawyki zostały usunięte. Widok obsługuje ładowanie,
pustą listę, brak integracji i błędy połączenia.

Niepotwierdzony zapis nie jest prezentowany jako wykonanie. Aplikacja ponownie
odczytuje stan i nie wysyła automatycznie kolejnego **+**, jeśli wynik poprzedniej
operacji pozostaje niepewny.

## Kryteria akceptacji

- **AC1:** Utworzenie kontenera, dodanie kilku nawyków i zmiana ich kolejności
  zachowują się po odświeżeniu oraz ponownym zalogowaniu.
- **AC2:** Odhaczenie dowolnej pozycji zapisuje **+** w Habitica i aktualizuje
  wszystkie kontenery zawierające ten nawyk.
- **AC3:** Dzisiejsze dodatnie wykonanie bezpośrednio w Habitica jest widoczne po
  odświeżeniu, bez dodatkowego naliczenia.
- **AC4:** Nowy dzień Habitica zeruje dzienny postęp, zachowując kontenery,
  przypisania i kolejność.
- **AC5:** Podwójne kliknięcie, ponowienie żądania i równoczesne działanie dwóch
  kart nie powodują dodatkowego **+** z aplikacji.
- **AC6:** Awaria, usunięty nawyk i zmiana połączonego konta nie powodują
  fałszywego odhaczenia ani ujawnienia cudzych danych.
- **AC7:** Zmiana konta Habitica przełącza zestaw rutyn; ponowne połączenie
  poprzedniego konta przywraca jego zestaw.
- **AC8:** Niedostępne pozycje pozostają widoczne, są pomijane w liczniku i można
  usunąć ich przypisania.
- **AC9:** Usunięcie kontenera lub przypisania nie zmienia nawyku w Habitica;
  wyszukiwarka nie pozwala dodać duplikatu do tego samego kontenera.
- **AC10:** Niepewny wynik zapisu pokazuje stan niepotwierdzony i umożliwia
  ponowny odczyt bez automatycznego powtarzania **+**.
- **AC11:** Wariant `/demo/routines` pozwala przejść główny scenariusz wyłącznie
  na danych demonstracyjnych.

## Ograniczenia i weryfikacja

Pierwsza wersja obsługuje własne nawyki z włączonym **+**. Nawyki wyłącznie
ujemne i zadania grupowe są niedostępne do wyboru. Zakres nie obejmuje tworzenia
nawyków w Habitica, harmonogramów kontenerów ani dodatkowych statystyk.
Równoczesne działania bezpośrednio w Habitica pozostają poza blokadą aplikacji.

Wymagane są testy jednostkowe ze 100% pokryciem linii, instrukcji, funkcji i gałęzi
zmienianego kodu, integracje na izolowanej MongoDB oraz E2E głównego przebiegu.
Weryfikacja obejmuje granicę dnia, niestandardową godzinę rozpoczęcia, błędy
integracji, równoczesne żądania i izolację kont. Obowiązują kontrole wskazane
w `AGENTS.md` obu repozytoriów i [instrukcji testów](../testing.md).

Nie pozostały blokujące pytania produktowe. Status „doprecyzowany” nie oznacza
rozpoczęcia implementacji.

## Materiały i pochodzenie

- Ustalenia rozmowy z 2026-11-28, w tym osobne zestawy dla kont Habitica
  i pomijanie niedostępnych pozycji w liczniku. Identyfikatory US1–US3
  i AC1–AC11 zachowano z końcowego refinementu w rozmowie.
- [Mechanika wykonań i dziennej historii Habitica](https://github.com/HabitRPG/habitica/blob/develop/website/common/script/ops/scoreTask.js).
- [Dekompozycja zadań](../tasks/rutyny-habitica.md).
