# Testy i CI

Wymagane: Node.js 22, npm i Chrome/Chromium. Dla domyślnego środowiska E2E
potrzebny jest działający Docker lub zgodne środowisko obsługiwane przez Testcontainers.
Pierwsze uruchomienie lokalne pobiera oficjalny obraz `mongo:7.0.16` z rejestru
`public.ecr.aws/docker/library`, bez logowania do Docker Hub, oraz przeglądarkę.
CI na Ubuntu 24.04 używa Chrome dostarczonego z obrazem runnera i izolowanej
sesji agent-browser, bez dodatkowego pobierania Chromium i pakietów APT.
Brak Chrome przerywa E2E; nie pomija testów.

## Kontrole lokalne

W każdym repozytorium:

```sh
npm ci
npm run check
npm run lint
npm run test:coverage
npm run build
npm run test:infra
npm run test:secrets
```

Backend dodatkowo: `npm run test:integration`. Te istniejące testy korzystają
z rzeczywistej, tymczasowej MongoDB uruchamianej przez `mongodb-memory-server`.
Nie zostały zastąpione kontenerami.

Przed commitem działa dodatkowo `npm run secrets:check`, który wymaga Gitleaks.
Instalacja i działanie blokad: [ochrona sekretów](security.md).

Frontend zachowuje Jasmine/Karma. Kod startowy i SSR testuje dodatkowo Node.js
Test Runner z tsx i mockami modułów (`--experimental-test-module-mocks`). Backend
używa Node.js Test Runner i tsx. Karma używa ChromeHeadless.
Frontend deklaruje moduły ESM w `package.json`; konfiguracja Karmy pozostaje w `.cjs`.
Na macOS można wskazać przeglądarkę:

```sh
CHROME_BIN='/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' npm run test:coverage
```

## Pokrycie

### Przerwanie Node przez allocator w sandboxie na macOS

Na macOS z Node 22.13.1 arm64 odtworzono przerwanie buildu i przygotowania
testów komunikatem `malloc: pointer being freed was not allocated` (SIGABRT).
Te same polecenia, z tym samym kodem i zależnościami, przechodzą poza sandboxem
wykonania agenta. Sam komunikat nie wskazuje jeszcze konkretnego wadliwego
modułu; importy Tailwinda i jego natywnych zależności oraz minimalna kompilacja
PostCSS nie odtwarzały awarii.

Jeżeli występuje ten konkretny objaw, porównaj wykonanie polecenia w zwykłym
terminalu. W sesji agenta użyj dostępnego mechanizmu uruchomienia wyłącznie
danego `npm run build` lub `npm run test:coverage` poza sandboxem. Nie wymaga to
zmiany konfiguracji aplikacji, globalnego wyłączenia izolacji ani obniżenia
progów. Błąd przerwanego procesu nie jest pozytywnym wynikiem testów.

Wyniki porównania i ograniczenia diagnozy:
[T0 — środowisko kontroli](implementations/prezentacja-projektu-i-demo/etap-1-t0.md).

### Wymagany zakres pomiaru

Próg wynosi **100% linii, instrukcji, funkcji i gałęzi** dla całego istniejącego kodu.
Brak pokrycia choćby jednej instrukcji, funkcji lub gałęzi powoduje błąd CI.

Pomiar backendu (`.c8rc.json`) obejmuje wszystkie katalogi aplikacji, `server.ts`
i skrypty operacyjne, również nieimportowane przez testy. Frontend dopisuje zerowe
liczniki dla nieimportowanych plików `src/**/*.ts`. Wyłączone są testy i deklaracje
typów. Kod startowy oraz moduły wyłączone w interfejsie pozostają w pomiarze.

Pełne dane: `coverage/coverage-final.json` i `coverage/coverage-summary.json`.
Frontend zapisuje dodatkowo raporty przeglądarkowe w `coverage/browser/`, a pomiar
SSR i plików startowych w `coverage/node/`. Raport zbiorczy wybiera pomiar
przeglądarkowy dla modułów współdzielonych, a Node dla plików startowych i SSR;
nie sumuje niezgodnych map instrukcji z V8 i Istanbul.

## Tymczasowa aplikacja i agent-browser

Zainstaluj zależności w obu repozytoriach. Ustaw jawnie ich ścieżki, szczególnie
gdy checkouty nie są katalogami sąsiednimi:

```sh
export E2E_BACKEND_DIR='/pełna/ścieżka/do/task-manager-notion'
export E2E_FRONTEND_DIR='/pełna/ścieżka/do/task-manager-notion-frontend'
npx --no-install agent-browser install
npm run test:e2e
```

`npm run test:env` pozostawia środowisko uruchomione i wypisuje jego URL. Można
otworzyć go przez `npx --no-install agent-browser open ADRES`. Ctrl+C sprząta zasoby.
`AGENT_BROWSER_EXECUTABLE_PATH` pozwala użyć istniejącej przeglądarki.

Na izolowanych runnerach bez działającego sandboxu Chrome (np. Ubuntu 24.04
z ograniczeniami AppArmor) uruchom `E2E_BROWSER_NO_SANDBOX=1 npm run test:e2e`.
Workflow CI ustawia tę zmienną wyłącznie w kroku pełnego E2E. Harness przekazuje
wtedy `--no-sandbox` oraz `--disable-dev-shm-usage` przez `AGENT_BROWSER_ARGS`
jako argumenty rozdzielone przecinkiem. Domyślnie sandbox pozostaje włączony.

Domyślnie baza działa przez Testcontainers jako jednoelementowy replica set,
umożliwiający transakcje. Każdy przebieg ma nową bazę i sekret JWT. Aplikacja używa
pełnego API, prawdziwego logowania hasłem, indeksów i zapisu danych.
Frontend jest budowany z kopii źródeł w katalogu tymczasowym; konfiguracja lokalna
i pliki środowiskowe użytkownika nie są zmieniane. Proxy obsługuje API pod tym samym
originem, a porty są przydzielane dynamicznie.

Backend E2E blokuje połączenia HTTP do usług zewnętrznych. Habitica ma
kontrolowane odpowiedzi. Google OAuth pozostaje niedostępne w tym środowisku;
przebieg obejmuje rejestrację i logowanie hasłem, nie zewnętrzne okno Google.

Gdy Docker jest niedostępny, **jawny** wariant diagnostyczny
`npm run test:e2e -- --memory` albo `npm run test:env -- --memory` uruchamia
MongoDB 7.0.16 z replica set przez istniejące zależności backendu. Nie jest to
automatyczny fallback; CI zawsze używa Testcontainers.

Scenariusz przeglądarkowy ma asercje i kod wyjścia. Obejmuje rejestrację, logowanie,
utworzenie i przeniesienie karty, zapis po odświeżeniu, priorytety, pauzę/wznowienie
i zakończenie Pomodoro oraz izolację dwóch kont. Nie wymaga modelu AI ani jego klucza.

Wyniki w `test-results/e2e/`: log API, testowane SHA, URL środowiska, wynik i zrzuty
ekranu. Katalog jest ignorowany przez Git i przesyłany jako artefakt CI na 14 dni.

## Samodzielne demo bez backendu

```sh
npm ci
npm start
# http://localhost:4200/demo
```

Demo jest lokalnym stanem w pamięci, wspólnym dla jego ekranów i resetowanym
przez pełne odświeżenie. Nie wymaga prywatnego API, bazy, konta ani kluczy integracji.

Osobny test przeglądarkowy produkcyjnego artefaktu:

```sh
npm run test:demo
```

Uruchamia tylko statyczny frontend, blokuje połączenia do API i sprawdza tablicę,
Habitikę, Pomodoro, statystyki, personalizację, reset, dwie niezależne przeglądarki,
zachowanie znacznika sesji oraz wejścia z logowania/rejestracji. Wyniki i screenshoty:
`test-results/demo/`. Pełne E2E opisane wyżej dodatkowo sprawdza wejście do demo
i powrót do rzeczywiście zalogowanego konta, bez zmiany jego danych i sesji.
Test demo nie zastępuje pełnego E2E ani testów jednostkowych.

Powtarzalny lokalny pomiar produkcyjnego ładowania (po `npm run build`):

```sh
node testing/measure-loading.mjs before
# po optymalizacji i kolejnym buildzie:
node testing/measure-loading.mjs after
```

Każdy wariant wykonuje trzy próby dla logowania i demo, na desktopie i w mobilnym
viewport. Osobne sesje i `Cache-Control: no-store` ograniczają wpływ cache.
Surowe wyniki zapisuje w `docs/implementations/prezentacja-projektu-i-demo/performance/`.

## Powiązanie dwóch repozytoriów

Każde repozytorium uruchamia swój PR wraz z wersją drugiego repozytorium wskazaną
pełnym SHA w `.github/e2e-companion.json`. Aktualizacja tej wersji wymaga jawnej
zmiany pliku; nie pobieramy pływającego `main`. Oba SHA trafiają do `versions.json`.

Backend jest prywatny. Domyślny `GITHUB_TOKEN` frontendu ma dostęp tylko do
repozytorium frontendu, więc nie wystarcza do checkoutu backendu. W repozytorium
frontendu skonfiguruj **Settings → Secrets and variables → Actions → New repository
secret** o nazwie `E2E_COMPANION_TOKEN`. Wartością powinien być fine-grained PAT
właściciela mającego dostęp do backendu, ograniczony do repozytorium
`MichalZmu/task-manager-notion` z uprawnieniem **Contents: Read-only**.
Token twórz w ustawieniach konta GitHub: **Developer settings → Personal access
tokens → Fine-grained tokens**. Nie zapisuj wartości tokena w repozytorium ani logach.

Workflow przekazuje ten sekret wyłącznie do sprawdzenia obecności i checkoutu
backendu; `persist-credentials: false` usuwa poświadczenia po pobraniu kodu.
Brak sekretu przerywa E2E z instrukcją konfiguracji przed próbą pobrania backendu.
Wygasły token lub brak dostępu do repozytorium wymagają aktualizacji sekretu.
Po dodaniu sekretu ponów nieudany job; po zmianie workflow najpierw wypchnij poprawkę.

PR z forków oraz Dependabot nie otrzymują tego sekretu i nie uruchomią pełnego E2E
z prywatnym backendem. Kontrole jakości i testy jednostkowe działają niezależnie.
E2E dla przejrzanych zmian można uruchomić przez `workflow_dispatch` na gałęzi
w tym repozytorium. Workflow pozostaje przy `pull_request` i nie używa
`pull_request_target` do wykonywania kodu PR z dostępem do sekretów.

Harness `testing/e2e/` jest identyczny w obu repozytoriach, dzięki czemu CI może działać
niezależnie także z wersją pomocniczą sprzed dodania harnessu. Zmiany tego katalogu
należy synchronizować w obu repozytoriach. Wspólne testy harnessu są w
`testing/environment.test.mjs`; pozostałe pliki `testing/` są właściwe dla repozytorium.

Workflow uruchamia osobne kontrole typów, ESLint, builda, infrastruktury,
testów jednostkowych i E2E; backend dodatkowo integracje. Starsze przebiegi tego
samego PR są anulowane. Workflow ma tylko uprawnienie `contents: read` i nie wdraża
aplikacji. Wymagane statusy blokujące merge trzeba ustawić w regułach gałęzi GitHub.

Automatyczny deploy produkcyjny działa w osobnym workflow `deploy.yml` po pełnym
sukcesie CI dla `push` na `main`. Szczegóły: [wdrażanie](deployment.md).
