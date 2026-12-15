# Work Dashboard

**Od zaplanowanego zadania do mierzalnego czasu skupienia.**

Work Dashboard łączy własną tablicę zadań, szczegóły z edytorem blokowym, sesje
Pomodoro i raporty skupienia. Powstał, aby przejść od listy rzeczy do zrobienia
do pracy nad konkretnym zadaniem i sprawdzenia, na co rzeczywiście poszedł czas.
Habitica jest opcjonalnym źródłem zadań; własna tablica działa także bez integracji.

[**Zobacz demo bez konta**](https://task-manager-notion-frontend.vercel.app/demo)
· [Case study techniczne](docs/portfolio/ochrona-edytowanej-karty.md)
· [Galeria desktop i mobile](docs/portfolio/README.md)

![Work Dashboard — tablica zadań i Pomodoro na przykładowych danych](docs/portfolio/screenshots/01-tablica-desktop.png)

## Co można zrobić

- Organizować własne kolumny i karty, przenosić zadania oraz korzystać z archiwum.
- Edytować tytuł, bloki tekstu, listy i obrazy; planować termin, priorytet, estymatę oraz tagi.
- Uruchamiać Pomodoro przy zadaniu, wstrzymywać i wznawiać sesję oraz zapisywać czas pracy.
- Przeglądać raporty skupienia, historię aktywności i dostosowywać układ statystyk.
- Po połączeniu Habitiki pracować z To Do i Daily. **Moduł Notion jest obecnie wyłączony**.

Po rejestracji i logowaniu punktem startowym jest własna tablica. Jej pusty stan
prowadzi do dodania pierwszej kolumny i zadania, bez konfiguracji Habitiki.

## Demo lokalnie — tylko publiczny frontend

Wymagane: **Node.js 22** i npm. Nie potrzebujesz backendu, MongoDB, konta aplikacji,
kluczy Habitiki ani innych sekretów.

```sh
git clone https://github.com/MichalZmu/task-manager-notion-frontend.git
cd task-manager-notion-frontend
npm ci
npm start
```

Otwórz [localhost:4200/demo](http://localhost:4200/demo).

Demo obejmuje tablicę ze szczegółami kart, fikcyjną Habitikę, Pomodoro i statystyki.
Możesz zmieniać przykładowe dane, przechodzić między ekranami i zobaczyć czas
zakończonej sesji w raporcie. **Odświeżenie strony przywraca zestaw początkowy**.
Operacje działają w pamięci przeglądarki i nie trafiają na prawdziwe konto ani do
zewnętrznych integracji. Osobne okna nie współdzielą danych demo.

W aplikacji do demo prowadzi też przycisk **Zobacz demo** na logowaniu i rejestracji.

## Mój zakres prac

Odpowiadam za **frontend, backend, UX/UI, testy i wdrożenie**. Projekt obejmuje
projektowanie przepływów i responsywnego interfejsu, integracje API, model danych,
obsługę zapisu i konfliktów, testy oraz konfigurację publikacji.

Interfejs korzysta z Angulara i PrimeNG; edytor z Editor.js, a wykresy z gotowych
bibliotek. Własna logika produktu obejmuje tablicę, planowanie, powiązanie zadań
z sesjami skupienia i ich statystykami.

## Architektura i decyzje techniczne

| Obszar        | Rozwiązanie i jego rola                                                                                                                                                            |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frontend      | Angular 21, TypeScript, standalone components, Signals i RxJS. PrimeNG oraz wspólne tokeny SCSS zapewniają spójny interfejs.                                                       |
| Widoki i dane | Strony korzystają z usług domenowych; HTTP, cache i reakcje na zmianę konta pozostają poza szablonami. Cięższe części są ładowane na żądanie.                                      |
| Pełne API     | Osobny backend Node.js/Express i MongoDB. Obsługuje konta, trwałość zadań, wersjonowany zapis treści, sesje skupienia i integrację Habitica. Backend nie jest wymagany do demo.    |
| Demo          | Oddzielny kontekst usług i transport w pamięci pod `/demo`. Istniejące komponenty oraz kontrakty danych pracują na lokalnych przykładach, bez podmieniania prawdziwej sesji konta. |
| Edytor        | Editor.js ładowany na żądanie, lokalny szkic i rozróżnienie edycji od zapisu potwierdzonego przez API.                                                                             |
| Wdrożenie     | Statyczny frontend na Vercel; CI sprawdza jakość, pokrycie i E2E przed osobnym workflow publikacji. [Szczegóły](docs/deployment.md).                                               |

Szczególnie istotne decyzje:

- **Ochrona szkicu przy awarii.** Nieudany zapis pozostawia panel i wpisaną treść;
  spóźniona odpowiedź przenoszenia karty nie cofa nowszego tytułu.
  [Problem, rozwiązanie i kompromis](docs/portfolio/ochrona-edytowanej-karty.md).
- **Izolacja kontekstu konta.** Odpowiedzi z poprzedniego kontekstu nie mogą
  zmieniać bieżącego edytora. Demo ma własny stan zamiast zapisywania fikcyjnego
  tokena jako sesji użytkownika.
- **Testowanie rzeczywistej kolejności zdarzeń.** Testy sterują odpowiedziami API,
  aby odtworzyć błąd i opóźnienie deterministycznie. Pełne E2E korzysta z izolowanej
  MongoDB i API; jednostki izolują usługi zewnętrzne.

Pomiar z 25 listopada 2026: initial spadł z **1,61 MB do 619 kB**; rzeczywiście
pobrany JS przy logowaniu zmniejszył się o około 53%, a przy wejściu do demo o 42%.
Cięższe ekrany są ładowane na żądanie; usunięto nieużywaną globalną rejestrację
Chart.js. [Warunki, surowe próbki i ograniczenia pomiaru](docs/implementations/prezentacja-projektu-i-demo/performance/raport.md).

## Testy i build

Projekt wymaga **100% pokrycia linii, instrukcji, funkcji i gałęzi**. Pomiar obejmuje
wszystkie źródła, także nieimportowane w testach. Poza procentem ważne są scenariusze:
błąd zapisu, spóźniona odpowiedź, przełączenie konta i praca bez skonfigurowanej integracji.

```sh
npm run check
npm run lint
npm run test:coverage
npm run build
```

Testy jednostkowe frontendu używają Jasmine/Karma oraz Node Test Runner. Coverage
wymaga Chrome/Chromium. Instrukcje środowiska i diagnostyka macOS są w
[docs/testing.md](docs/testing.md).

**Pełne E2E** uruchamia się poleceniem:

```sh
npm run test:e2e
```

Samodzielny test demo bez backendu: `npm run test:demo`.

Pełne E2E wymaga lokalnego backendu, jego zależności i izolowanej MongoDB
(domyślnie Testcontainers/Docker), a ścieżki repozytoriów ustawia się przez
`E2E_BACKEND_DIR` i `E2E_FRONTEND_DIR`. Backend jest prywatny, dlatego pełne E2E
nie jest warunkiem uruchomienia publicznego demo. Nie używaj produkcyjnej bazy
ani sekretów. Szczegóły oraz jawny wariant diagnostyczny `--memory`:
[pełna instrukcja testów](docs/testing.md).

## Integracje i pełna aplikacja

- **Habitica:** opcjonalna konfiguracja własnego konta w ustawieniach pełnej aplikacji.
  Demo symuluje zadania i działania, bez połączenia z prawdziwą usługą.
- **Notion:** moduł wyłączony w konfiguracji aplikacji; nazwa techniczna repozytorium
  pochodzi z wcześniejszego zakresu projektu.
- **Google:** metoda logowania do pełnej aplikacji; demo jej nie wymaga.

Pełna aplikacja korzysta z backendu określonego w plikach środowiskowych.
Konfigurację publikacji opisuje [docs/deployment.md](docs/deployment.md).
Domyślny tryb portfolio wyłącza publiczne dokumenty i ich akceptację. Aby je włączyć,
ustaw `publicDocumentsEnabled` we frontendzie i zgodne `PUBLIC_DOCUMENTS_ENABLED=true`
w backendzie oraz uzupełnij adresy w `src/app/config/public-documents.ts`.
