# Automatyczne aktualizacje zależności npm

Status planu — gotowy do implementacji. Uruchomienie auto-merge zależy od weryfikacji ustawień GitHuba i pełnego CI na PR-ze Dependabota.

Status dostarczenia — **Etap 1/2 — konfiguracja opublikowana, odbiór pełnego CI oczekuje**. Rundy poprawek kodera — 0/2. Dependabot utworzył PR-y. Po dodaniu sekretu checkout prywatnego backendu przeszedł na PR-ze #5. Pełne CI wymaga ponownego wygenerowania aktualizacji na poprawionym lockfile. Etap 2 rozpoczyna się po potwierdzeniu pełnego CI. [Przebieg CI PR-a #5](https://github.com/MichalZmu/task-manager-notion-frontend/actions/runs/49108151160)

Sprawdzenia etapu 1 — konfiguracja YAML zgodna z zaplanowanym harmonogramem i grupami, `check`, `lint`, `test:coverage` ze 100% pokrycia czterech metryk, `build` z walidacją artefaktu oraz `test:infra` (25/25) zakończone powodzeniem.

## Zakres i kryteria odbioru

Punktem wyjścia jest rekomendacja z rozmowy o cotygodniowych aktualizacjach npm i scalaniu poprawek po CI. Celem jest regularna aktualizacja zależności frontendu przy zachowaniu wymaganych kontroli przed scaleniem do `main`.

- **A1** — Dependabot co tydzień sprawdza aktualizacje i otwiera PR-y z osobnymi grupami `patch` i `minor`. Aktualizacje `major` mają osobne PR-y.
- **A2** — PR Dependabota uruchamia pełne CI, w tym E2E z przypiętą rewizją backendu i izolowaną MongoDB.
- **A3** — Automatyczne scalanie obejmuje wyłącznie zweryfikowane PR-y Dependabota z aktualizacjami npm `patch` i czeka na wszystkie wymagane kontrole. Aktualizacje `minor`, `major` i PR-y z niejednoznacznymi metadanymi wymagają ręcznego przeglądu.

## Stan wyjściowy i założenie zakresu

- **Potwierdzone.** Repozytorium frontendu jest publiczne, a gałęzią domyślną jest `main`. CI uruchamia pełne E2E z przypiętą rewizją prywatnego backendu i izolowaną MongoDB. Odczyt metadanych GitHuba nie potwierdził stanu auto-merge ani wymaganych kontroli. Ich sprawdzenie jest częścią T3. [Repozytorium](https://github.com/MichalZmu/task-manager-notion-frontend) · [CI](../../.github/workflows/ci.yml) · [Środowisko testowe](../testing.md)
- **Założenie.** Pierwsze wdrożenie obejmuje główny pakiet npm frontendu (`/`), który przechodzi obecne CI. Pakiet prototypu w `prototypes/block-editor` i zależności backendu są poza zakresem.

## Etap 1. PR-y Dependabota i pełne CI

### T1. Skonfigurować tygodniowe aktualizacje npm — A1

- Dodać `.github/dependabot.yml` dla ekosystemu `npm` i katalogu `/`. Zdefiniować dwie grupy `update-types` dla `patch` i `minor`. Aktualizacje `major` pozostawić poza grupami.
- Sprawdzić reguły konfiguracji i po jej wejściu na gałąź domyślną zweryfikować log zadania Dependabota. Gdy dostępne są aktualizacje, sprawdzić, czy bot aktualizuje główny manifest i lockfile zgodnie z podziałem. [Dokumentacja opcji Dependabota](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference)

### T2. Potwierdzić dostęp do backendu i pełne CI — A2

- Dodać na GitHubie sekret Dependabota `E2E_COMPANION_TOKEN` z uprawnieniem `Contents: read` ograniczonym do prywatnego repozytorium backendu. Zwykłe PR-y nadal korzystają z sekretu Actions o tej samej nazwie. Checkout backendu używa pełnego SHA z `.github/e2e-companion.json` oraz `persist-credentials: false`. [GitHub Docs — dostęp do sekretów](https://docs.github.com/en/code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions) · [CI](../../.github/workflows/ci.yml)
- Zaktualizować komunikat o brakującym sekrecie w CI i odpowiadające mu testy w `testing/ci.test.mjs`. Sprawdzić oba warianty, z brakującym i ustawionym sekretem, oraz brak wartości sekretu w logach.
- Po T1 uruchomić pełne CI na rzeczywistym PR-ze bota. Warunkiem odbioru jest zielony job E2E i pozytywny wynik pozostałych kontroli na tym samym SHA. W razie braku dostępnych aktualizacji odłożyć ten odbiór do pierwszego PR-a. [Środowisko testowe](../testing.md)

## Etap 2. Automatyczne scalanie aktualizacji patch

### T3. Skonfigurować ochronę main — A3

- Zweryfikować ustawienia GitHuba i włączyć wymagane kontrole dla `main`. Użyć nazw statusów z rzeczywistego przebiegu CI, w tym `Secret protection`, `check`, `lint`, `build`, `test:infra`, `Unit tests and 100% coverage` oraz pełnego E2E. Zachować obowiązujące wymagania dotyczące zatwierdzeń oraz politykę scalania.
- Włączyć opcję repozytorium `Allow auto-merge`. Przed aktywacją workflow sprawdzić dostępność funkcji i sposób autoryzacji wynikające z ustawień repozytorium. Jeśli działa merge queue, zweryfikować obsługę zdarzenia `merge_group` i autoryzację dodania PR-a do kolejki. Brak uprawnień lub wymaganych statusów blokuje aktywację. [GitHub Docs — automatyzacja Dependabota](https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions) · [GitHub Docs — wymagane statusy](https://docs.github.com/en/enterprise-cloud@latest/pull-requests/how-tos/merge-and-close-pull-requests/troubleshooting-required-status-checks)

### T4. Włączyć auto-merge dla kwalifikujących się PR-ów — A3

- Po T2 i T3 dodać osobny workflow dla `pull_request`. Ograniczyć job do autora `dependabot[bot]` i PR-ów do `main` w tym repozytorium. Użyć `dependabot/fetch-metadata` przypiętego do pełnego SHA, z domyślną weryfikacją. Wymagać metadanych głównego pakietu npm i wartości `version-update:semver-patch`. Dla grupy sprawdzana jest najwyższa zmiana SemVer w PR-ze. [Dokumentacja fetch-metadata](https://github.com/dependabot/fetch-metadata)
- Nadać uprawnienia do zapisu wyłącznie jobowi odpowiedzialnemu za scalanie. Job pobiera metadane i zleca natywne auto-merge GitHuba. Nie pobiera ani nie uruchamia kodu z PR-a. Separacja zapewnia, że instalacja paczek i E2E działają w CI z uprawnieniami tylko do odczytu. [GitHub Docs — konfiguracja auto-merge](https://docs.github.com/en/code-security/tutorials/secure-your-dependencies/automate-dependabot-with-actions)
- Przetestować reguły kwalifikacji w `npm run test:infra`. Przypadki obejmują PR `patch`, grupę zawierającą `minor`, `major`, zwykłego autora, inny katalog lub ekosystem oraz puste metadane. Na GitHubie potwierdzić na pierwszym kwalifikującym się PR-ze, że oczekujący lub czerwony wymagany status blokuje scalenie, a zielone wymagane statusy pozwalają na scalenie zgodnie z ochroną gałęzi.
- Pierwsze automatyczne scalenie zweryfikować również po stronie wdrożenia. Zielone CI na pushu do `main` uruchamia istniejący deploy produkcyjny. Jeśli trzeba zatrzymać automatyczne scalanie, wyłączyć workflow i sprawdzić kolejkę oraz otwarte PR-y z już ustawionym auto-merge. [Workflow deployu](../../.github/workflows/deploy.yml)

## Kolejność i warunki uruchomienia

1. Przygotować T1 i T2. Sekret i komunikat CI można przygotować równolegle z konfiguracją aktualizacji. Wynik T2 wymaga rzeczywistego PR-a bota i dostępnego sekretu. W razie braku któregokolwiek z nich pozostawić auto-merge wyłączone.
2. Sprawdzić ustawienia T3 równolegle z pierwszym etapem. Potwierdzić konfigurację wymaganych kontroli na podstawie rzeczywistego przebiegu CI.
3. Włączyć T4 po potwierdzeniu T2 i T3. Jeśli polityka repozytorium wymaga zatwierdzenia, GitHub czeka również na to zatwierdzenie.

## Weryfikacja zmian

Przed zakończeniem zmian uruchomić `npm run check`, `npm run lint`, `npm run test:coverage`, `npm run build` i `npm run test:infra`. Każdy dodany lub zmieniony kod wykonywalny objąć testami jednostkowymi z pokryciem 100% linii, instrukcji, funkcji i gałęzi. Zachować obecne progi i zakres pomiaru. Weryfikacja GitHuba na rzeczywistym PR-ze potwierdza ustawienia i przebieg end-to-end.

Jeśli build lub pomiar pokrycia przerwie się na macOS z objawem opisanym w dokumentacji, porównać wynik poza sandboxem zgodnie z instrukcją projektu. [Wniosek o środowisku testowym](prezentacja-projektu-i-demo.md#wniosek-w1) · [Instrukcja testów](../testing.md)

## Wnioski z implementacji

<a id="wniosek-w1"></a>
### W1 — Wspólna nazwa sekretu E2E w Actions i Dependabot

- **Obszar i powiązanie** — CI / checkout prywatnego backendu, T2.
- **Obserwacja** — GitHub wybiera magazyn sekretów na podstawie tego, kto uruchomił workflow. Oba magazyny mogą udostępniać ten sam klucz w kontekście `secrets`. [GitHub Docs — dostęp do sekretów](https://docs.github.com/en/code-security/reference/supply-chain-security/troubleshoot-dependabot/dependabot-on-actions)
- **Rozstrzygnięcie** — W obu przypadkach CI używa `secrets.E2E_COMPANION_TOKEN`. Komunikat błędu wskazuje odpowiednie miejsca konfiguracji, a test infrastruktury sprawdza diagnostykę przy braku sekretu i brak wypisania jego wartości. [Workflow CI](../../.github/workflows/ci.yml) · [Test checkoutu backendu](../../testing/ci.test.mjs)
- **Status** — zrealizowany w repozytorium. Konfiguracja GitHuba i odbiór E2E pozostają częścią T2.

<a id="wniosek-w2"></a>
### W2 — Typy Node 22 usuwają konflikt opcjonalnej zależności Vite

- **Obszar i powiązanie** — npm / lockfile, T2.
- **Obserwacja** — Główny manifest wskazywał typy Node 18. Vite wymagał opcjonalnego peera w wersji `^20.19.0 || >=22.12.0`, dlatego lockfile zawierał dodatkowe zagnieżdżone wpisy. Aktualizacja Dependabota usunęła zagnieżdżone `@types/node` i `undici-types`, po czym `npm ci` zgłaszał `EUSAGE`. [PR #5](https://github.com/MichalZmu/task-manager-notion-frontend/pull/5) · [Analogiczny błąd Dependabota](https://github.com/dependabot/dependabot-core/issues/15039)
- **Rozstrzygnięcie** — Główny manifest deklaruje `@types/node` w zakresie `^22.12.0`. Zakres odpowiada Node 22 w CI i spełnia wymaganie Vite. Czysta instalacja przeszła przy Node 22.23.5 i npm 10.9.9 zarówno po zmianie typów, jak i po ponownej generacji aktualizacji `nock` i `postcss` za pomocą npm 11.21.3. [Manifest](../../package.json) · [Lockfile](../../package-lock.json)
- **Status** — zrealizowany lokalnie. Odbiór pełnego CI na PR-ze bota pozostaje częścią T2.
