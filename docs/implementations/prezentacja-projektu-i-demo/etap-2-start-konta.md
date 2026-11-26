# Etap 2/10 — start konta na własnej tablicy (T1)

- Realizacja i testy: 2026-11-24. Aktualizacja raportu i podglądu: 2026-11-25.
- Status: **zakończony**. Użytkownik 2026-11-25 zlecił wszystkie pozostałe etapy bez kolejnych zatrzymań do akceptacji.
- Plan: [prezentacja projektu i demo](../../tasks/prezentacja-projektu-i-demo.md), T1 / US2-AC1–US2-AC4.
- Koder: `gpt-6-luna`, reasoning `high`, świeży kontekst. Rundy poprawek: **1/2**.
- Bazowe SHA: frontend `a8afc4f98a7a29be93d1690e12909f398b872f11`, backend `1f85d89a291551538c9ec8de77a8b395f1a03e49`. Sprawdzono lokalne zmiany opisane poniżej, bez commita i publikacji.

## Zachowanie

Wspólny `defaultAppRoute()` zwraca `my-tasks`. Rejestracja z sesją, logowanie
hasłem i Google oraz domyślne wejście zalogowanego użytkownika prowadzą na
własną tablicę. Wynik nie zależy od flag modułów. Adres Habitiki i wyłączenie
Notion zachowują dotychczasowe znaczenie.

Tablica bez kolumn korzysta z istniejącego komunikatu „Dodaj pierwszą
kolumnę”. Po utworzeniu pustych kolumn pojawia się krótka wskazówka:
„Dodaj pierwsze zadanie przyciskiem «Dodaj zadanie» w wybranej kolumnie”.
Znika po utworzeniu pierwszej aktywnej karty, wraca po archiwizacji ostatniej.
Ładowanie i błąd nie pokazują wskazówki pustego stanu; archiwum zachowuje własny
komunikat. Nie dodano trwałych flag onboardingu.

Użyto istniejących klas `.empty-state`, `.card` i `.board-hint`, przycisków
`appButton` oraz istniejących tokenów. Nie zmieniano CSS ani komponentów
współdzielonych.

## Zakres zmian

- [Konfiguracja startu](../../../src/app/config/app-modules.config.ts).
- [Szablon tablicy](../../../src/app/pages/my-tasks/my-tasks.component.html).
- Testy jednostkowe: konfiguracja tras, wejście do aplikacji, logowanie,
  rejestracja, Google oraz rzeczywisty DOM pustych stanów tablicy.
- [Scenariusz E2E](../../../testing/e2e/scenarios.mjs), zsynchronizowany także
  w `testing/e2e/scenarios.mjs` backendu. Nie zmieniano kodu API.
- Raport, kadry, stan planu i indeks wniosków aktualizowane przez głównego agenta.

## Weryfikacja

### Frontend

| Kontrola | Wynik |
| --- | --- |
| `npm run check` | PASS |
| `npm run lint` | PASS |
| `npm run test:coverage` | PASS; 294/294 testy przeglądarkowe, 2/2 testy Node |
| Zbiorcze pokrycie | 100% linii (3297/3297), instrukcji (3766/3766), funkcji (990/990) i gałęzi (1813/1813) |
| `npm run build` | PASS z dotychczasowymi ostrzeżeniami stylów dashboard/statistics |
| `npm run test:infra` | PASS, 15/15 |
| `npm run test:e2e -- --memory` | PASS, pełne lokalne API i izolowana MongoDB replica set |

Główny agent niezależnie sprawdził rzeczywisty diff, raport pokrycia przez
`node scripts/check-coverage.mjs`, identyczność scenariuszy między repozytoriami,
`git diff --check` i zachowanie w świeżym środowisku przeglądarkowym.

Domyślny wariant E2E nie znalazł działającego runtime Dockera. Użyto jawnego,
udokumentowanego wariantu diagnostycznego `--memory`, nie atrap API. Build
i coverage wykonano poza sandboxem zgodnie z W1. Pierwsza próba E2E zatrzymała
się podczas kliknięcia w animowany panel; po poprawce oczekiwania pełny scenariusz
przeszedł. [Zachowany wynik końcowego E2E](etap-2-e2e-wynik.json).

### Wspólny scenariusz i backend

Pełny scenariusz potwierdził rejestrację i powracające logowanie prosto na
`/my-tasks`, utworzenie kolumny i karty bez Habitiki, zapis i ponowny odczyt
tytułu szczegółów, trwałość przeniesienia po odświeżeniu, priorytety i Pomodoro,
powrót wskazówki po archiwizacji oraz izolację dwóch kont i archiwum.
Google potwierdzają testy jednostkowe z podstawioną usługą; rzeczywistego OAuth
nie uruchamiano w E2E.

Główny agent wykonał wymagane kontrole backendu po synchronizacji scenariusza:
`check`, `lint`, `build`, `test:coverage` (151/151, 100% czterech metryk),
`test:integration` (15/15) oraz `test:infra` (15/15). Po końcowej korekcie
synchronizacji z animacją powtórzono adekwatne testy infrastruktury: 15/15.

### Niezależny przegląd UI głównego agenta

Na drugim, świeżym środowisku testowym z fikcyjnym kontem sprawdzono:

1. Rejestracja kończy się adresem `/my-tasks` i komunikatem o pierwszej kolumnie.
2. Przy 390 px otwarcie formularza klawiszem Enter przenosi fokus do nazwy
   kolumny. Zapis Enterem pokazuje wskazówkę pierwszego zadania i widoczny fokus.
3. Dodanie zadania i zamknięcie szczegółów klawiaturą przy 320 px usuwa
   wskazówkę. Archiwizacja przez menu (End, Enter) przywraca ją.
4. Brak alertów błędów w sprawdzonych stanach i brak poziomego przepełnienia
   całej strony przy 390 i 320 px. Tablica wielu kolumn zachowuje własne
   zamierzone przewijanie.
5. Obejrzano kadry 1280 × 900 i 390 × 844. Wskazówka ma kolor
   `rgb(71, 85, 105)` na tle `rgb(240, 242, 245)`, kontrast **6,76:1**.

Nie wykonywano ponownie pełnego audytu innych ekranów ani rzeczywistego
zewnętrznego logowania Google. Dwa wcześniejsze ostrzeżenia stylów pozostają
do T12 / etapu 10. Tytuł HTML i README należą do etapu 9.

## Kadry do odbioru

Kadry pokazują fikcyjne dane. Pierwsze dwa pochodzą z pełnego E2E, kolejne dwa
z niezależnego przeglądu głównego agenta. Fokus po utworzeniu kolumny pozostaje
na przycisku dodawania kolumny zgodnie z istniejącym zachowaniem.

- [Brak kolumn — desktop](etap-2-brak-kolumn-desktop.png).
- [Brak kolumn — telefon](etap-2-brak-kolumn-mobile.png).
- [Pusta kolumna i nowa wskazówka — desktop](etap-2-puste-kolumny-desktop.png).
- [Pusta kolumna i nowa wskazówka — telefon](etap-2-puste-kolumny-mobile.png).

## Jak obejrzeć

Na czas odbioru pozostawiono izolowane środowisko:
[podgląd lokalny](http://127.0.0.1:49499). Można utworzyć fikcyjne konto i sprawdzić
rejestrację, pustą tablicę oraz dodanie pierwszej kolumny i zadania. To tymczasowa
baza testowa; lokalny adres nie jest publicznym wdrożeniem i nie jest trwały.
Podgląd odtworzono 25 listopada po zakończeniu działania wcześniejszego środowiska.

Po zakończeniu tej sesji środowisko można odtworzyć przez `npm run test:env -- --memory`
z jawnymi `E2E_BACKEND_DIR` i `E2E_FRONTEND_DIR` zgodnie z [instrukcją testów](../../testing.md).
Ten wariant wymaga lokalnego backendu; samodzielne publiczne demo powstaje w kolejnych etapach.
