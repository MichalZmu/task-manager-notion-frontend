# Rutyny — lista wielokrotnego wyboru nawyków

Data: 2026-12-02. Zmiana na prośbę użytkownika w polu „Szukaj dostępnych nawyków”.
Powiązanie: T4/T6 w [planie Rutyn](rutyny-habitica.md); nie zmienia statusów
akceptacji wcześniejszych etapów ani nie rozpoczyna T7.

## Etap 1/1 — wybór i dodanie kilku nawyków

Status: **Etap 1/1 — oczekuje na akceptację**. Koder: `gpt-6-luna`, reasoning `high`.
Rundy poprawek: 0/2.
Uwaga użytkownika po odbiorze (2026-12-02): lista jest pusta również w rutynie
bez przypisań. Weryfikacja wykazała błąd adaptera backendu: `!habit.group`
odrzuca także domyślne metadane prywatnego nawyku. Bieżąca drobna poprawka
jest wykonywana samodzielnie wraz z regresją odczytu, przypisania i scoringu;
status akceptacji etapu i licznik rund kodera pozostają bez zmian.
Poprawka adaptera została wykonana i sprawdzona: `check`, `lint`, `build`,
180 testów jednostkowych, 100% czterech metryk całego backendu oraz 16 testów
integracyjnych na izolowanej MongoDB — PASS. Pełne integracje i coverage
ponowiono poza sandboxem po `listen EPERM`.
Główny agent poprawił test połączenia CVA/NgModel, dodał test przycisku
i oczekiwania na potwierdzenie API oraz ustabilizował pusty model wyboru.
Przyczyną samodzielnych poprawek były niewielkie usterki ujawnione podczas
niezależnej weryfikacji; implementacja komponentu pozostała w jednym etapie.

Zastąpić wyszukiwarkę z osobnymi przyciskami dodawania istniejącym PrimeNG
MultiSelect z wyszukiwaniem. Każda rutyna ma niezależne zaznaczenie. Przycisk
„Dodaj wybrane nawyki” dopisuje zaznaczone pozycje jednym żądaniem, zachowując
dotychczasową kolejność i niedostępne przypisania. Dostępne opcje pomijają już
przypisane i niedostępne nawyki. Nie wprowadzać duplikatów.

Kryteria odbioru: wybór co najmniej dwóch pozycji, odznaczenie, wyszukiwanie
bez utraty zaznaczeń, jeden zapis, brak zapisu bez wyboru, blokada w trakcie
zapisu, reset wyboru po sukcesie, zachowanie po błędzie, izolacja między
rutynami i czyszczenie po zmianie konta. Etykieta, klawiatura i szerokość 320 px.

Weryfikacja: jednostki izolujące API i 100% czterech metryk, `npm run check`,
`npm run lint`, `npm run test:coverage`, `npm run build`, aktualizacja i przebieg
demo E2E oraz kontrola widoku.

## Wykorzystany kontekst

- PrimeNG MultiSelect jest używany w formularzu To Do; korzysta z motywu i
  globalnego rozmiaru celu. Wykorzystać ten komponent i istniejące tokeny.
- W1/W2 planu Rutyn: zachować obecny kontrakt i unieważnianie odpowiedzi przy
  zmianie integracji; zmiana dotyczy jedynie lokalnego formularza wyboru.
- W2 planu paska demo: sprawdzić używany lokalnie adres localhost:4200.
- Zastane pliki Rutyn i inne zmiany są niezatwierdzone; zachować ich zachowanie.

## Wyniki weryfikacji

| Kontrola | Wynik |
| --- | --- |
| `npm run check` | PASS — również niezależny przebieg głównego agenta |
| `npm run lint` | PASS — również niezależny przebieg głównego agenta |
| `npm run test:coverage` | PASS — 391 testów Chrome, 2 Node; cały kod: 100% czterech metryk |
| `npm run build` | PASS — również postbuild i kontrola artefaktu |
| `node testing/demo.e2e.mjs` | PASS — aktualny build produkcyjny; wyszukiwanie, dwa zaznaczenia, wspólny zapis, reset, izolacja i pozostałe ekrany demo |
| Widok desktop i 320 px | PASS — ręczny przebieg localhost:4200 oraz sprawdzone zrzuty desktop/mobile; brak przewijania poziomego i panel w granicach ekranu |
| `git diff --check` i `node --check testing/demo.e2e.mjs` | PASS |

Łączny raport: linie 4206/4206, instrukcje 4913/4913, funkcje 1278/1278,
gałęzie 2503/2503. Nie zmieniano progów ani zakresu pomiaru.
Build i coverage wykonano poza sandboxem po przerwaniu Node kodem 134;
demo wymagało wyjścia poza sandbox z powodu `listen EPERM` na localhost.
Wcześniejszy błąd testu animowanej listy poprawiono; test jednostkowy sprawdza
rzeczywiste połączenie CVA/NgModel i przycisku, a demo rzeczywiste kliknięcia.
Test demo kieruje fokus do pola filtra przed Escape i czeka na usunięcie panelu,
aby nie klikać przycisku przez zamykającą się warstwę. Końcowy przebieg: PASS.

Do oceny człowieka: [demo Rutyn](http://localhost:4200/demo/routines), rozwinięcie
listy „Szukaj dostępnych nawyków”, wybór kilku pozycji i „Dodaj wybrane nawyki”.
Do próby kilku pozycji w demo można utworzyć pustą rutynę. Zmiana dotyczy
frontendu; nie uruchamiano pełnego E2E backendu i MongoDB z zadania T7.
Zrzuty: `test-results/demo/routines-multiselect.png` i
`test-results/demo/routines-multiselect-mobile.png`.

## Wnioski z implementacji

<a id="wniosek-w1"></a>
### W1 — Stabilna pusta tablica w modelu wielokrotnego wyboru

- Obszar: formularze / Angular / PrimeNG MultiSelect.
- Powiązanie: T4/T6, etap 1/1 tej zmiany.
- Obserwacja: fallback `?? []` w metodzie używanej przez `[ngModel]` tworzy nową
  referencję przy każdej detekcji zmian. NgModel planuje asynchroniczną
  aktualizację modelu, a kontrolka może wyzwolić kolejną detekcję.
- Dowody: `selectedHabits` w komponencie Rutyn; początkowy test demo nie
  kończył oczekiwania na widok. Po zastosowaniu stałej pustej tablicy test
  jednostkowy z `fixture.whenStable()` oraz pełny zestaw 391 testów przeglądarki
  zakończyły się poprawnie. Demo potwierdza działający widok i zapis dwóch pozycji.
- Propozycja: zwracać stabilną pustą tablicę i testować ustabilizowanie formularza
  oraz zdarzenia CVA/NgModel. Nie rozbudowywać innych formularzy w tym zadaniu.
- Status: zrealizowany.
- Rozstrzygnięcie: `emptySelection` jest stałą referencją, a aktualizacje
  zaznaczeń są osobne dla każdej rutyny. Pełne pokrycie pozostaje 100%.

<a id="wniosek-w2"></a>
### W2 — Puste metadane group nie oznaczają zadania grupowego

- Obszar: rutyny / adapter Habitica / realistyczne odpowiedzi API.
- Powiązanie: T1/T4/T5, uwaga użytkownika do etapu 1/1 tej zmiany.
- Obserwacja: backend odrzucał każdy obiekt `group` przez `!habit.group`,
  włącznie z `{}` i domyślnymi metadanymi `assignedUsers: []`, `completedBy: {}`.
  Dlatego katalog mógł być pusty również przy rutynie bez przypisań.
- Dowody: [schemat Habitica](https://github.com/HabitRPG/habitica/blob/develop/website/server/models/task.js)
  zachowuje puste obiekty (`minimize: false`), a identyfikator zadania grupowego
  znajduje się w `group.id`. Dwa nowe testy w backendowym
  `services/routines-habitica.test.ts` przed poprawką odtworzyły pominięcie
  trzech prywatnych pozycji i odrzucenie scoringu. Dotychczasowy test wręcz
  wymagał odrzucenia `group: {}` — poprawiono nierealistyczne założenie testu.
- Propozycja: rozpoznawać powiązanie grupowe po `group.id`, zachowując kontrolę
  właściciela, typu i flagi `up`. W jednostkach i integracjach używać także
  domyślnych metadanych zwracanych przez rzeczywisty schemat.
- Status: zrealizowany.
- Rozstrzygnięcie: backendowy `services/routines-habitica.ts` sprawdza
  `!habit.group?.id`. Regresja obejmuje odczyt, przypisania i scoring oraz
  dalsze odrzucanie cudzych, ujemnych i rzeczywiście grupowych nawyków.
  Integracja `services/routines.integration.ts` tworzy pustą rutynę, odczytuje
  dwa prywatne nawyki z metadanymi `group` i przypisuje je jednym zapisem.
  Wszystkie 180 jednostek i 16 integracji backendu przechodzi; pełne pokrycie
  linii, instrukcji, funkcji i gałęzi wynosi 100%. Progi i zakres bez zmian.
