# Etap 1/10 — środowisko kontroli projektu (T0)

- Data: 2026-11-24.
- Plan: [prezentacja projektu i demo](../../tasks/prezentacja-projektu-i-demo.md).
- Status: **zaakceptowany przez użytkownika**; użytkownik zlecił rozpoczęcie etapu 2.
- Koder: `gpt-6-luna`, reasoning `high`, świeży kontekst. Rundy poprawek: **0/2**.
- Sprawdzona wersja aplikacji: `a8afc4f98a7a29be93d1690e12909f398b872f11`; w tym etapie brak zmian kodu, konfiguracji narzędzi i zależności. Główny agent uzupełnił dokumentację i plan.

## Rezultat

Uzyskano komplet wymaganych kontroli bez zmiany aplikacji. Build oraz pełne
pokrycie działają po uruchomieniu tych konkretnych poleceń poza sandboxem
wykonania agenta. Pozostałe kontrole działają w sandboxie. Nie zmieniono
lockfile, progów pokrycia, zakresu pomiaru ani budżetów.

## Diagnoza i jej granice

Środowisko: macOS 26.5.1, Node `v22.13.1`, architektura `arm64`, wykonywalny
`/usr/local/bin/node`.

1. W sandboxie `npm run build` powtarzalnie przerywał się po około 2–3 sekundach
   od komunikatu `Building…`, z kodem 134 (SIGABRT) i komunikatem
   `malloc: pointer being freed was not allocated`.
2. Systemowe raporty diagnostyczne macOS potwierdzały przerwanie procesu Node
   przez allocator; stos wskazywał `libmalloc` i zwalnianie pamięci w `libc++`.
   Nie identyfikowało to komponentu wywołującego błąd.
3. W sandboxie działały: prosty start Node, osobne importy `tailwindcss`,
   `@tailwindcss/postcss`, `lightningcss` i `@tailwindcss/oxide`, a także minimalna
   kompilacja PostCSS/Tailwind. Nie ma dowodu, że sam import tych pakietów jest
   przyczyną awarii.
4. To samo `npm run build` poza sandboxem zakończyło się kodem 0 i kontrolą
   artefaktu. Pełne `npm run test:coverage` poza sandboxem także zakończyło się
   kodem 0. Główny agent niezależnie powtórzył build z `--progress=false` w tym
   trybie i potwierdził ten sam rezultat.

Potwierdzona jest zależność wyniku od sposobu wykonania w tej sesji. Dokładny
mechanizm błędu allocatora pozostaje nieustalony. Nie jest to naprawa sandboxu
ani stwierdzenie usterki kodu aplikacji. Ograniczenie może wymagać ponownego
porównania przy innym systemie, wersji Node lub środowisku agenta.

## Wykonane kontrole

| Kontrola | Sposób wykonania | Wynik |
| --- | --- | --- |
| `npm run check` | Sandbox; koder i niezależnie główny agent | PASS, kod 0. |
| `npm run lint` | Sandbox; koder i niezależnie główny agent | PASS, kod 0. |
| `npm run test:coverage` | Poza sandboxem, koder | PASS, kod 0; 293/293 testy ChromeHeadless i 2/2 testy Node. |
| `node scripts/check-coverage.mjs` | Niezależna kontrola głównego agenta nad wygenerowanym raportem | PASS, 100% wszystkich czterech metryk. |
| `npm run build` | Poza sandboxem, koder; główny agent powtórzył z `--progress=false` | PASS, kod 0; `postbuild` potwierdził artefakt. |

| Zbiorcza metryka pokrycia | Pokryte / wszystkie | Wynik |
| --- | --- | --- |
| Linie | 3297 / 3297 | 100% |
| Instrukcje | 3766 / 3766 | 100% |
| Funkcje | 990 / 990 | 100% |
| Gałęzie | 1818 / 1818 | 100% |

Build: initial **1,60 MB** surowo, **373,95 kB** szacowanego transferu. Są to
rozmiary zasobów, nie pomiar szybkości ładowania.

Pozostają istniejące ostrzeżenia: `dashboard.component.scss` **5,30 kB** przy
budżecie **4,00 kB** i `statistics-page.component.scss` **4,02 kB** przy tym samym
budżecie. Ich usunięcie należy do T12 / etapu 10.

## Odtwarzanie i odbiór

Uruchomić polecenia z [instrukcji testów](../../testing.md). Gdy wystąpi opisany
błąd sandboxu, wykonać build i coverage poza nim, pozostawiając kod, lockfile
i ustawienia kontroli bez zmian. W Codex dotyczy to konkretnego uruchomienia
polecenia przez dostępny mechanizm uprawnień, nie globalnej zmiany ustawień.

Do oceny w etapie 1 jest udokumentowany sposób wykonania kompletu kontroli.
Etap nie zmienia widoków i nie ma nowego adresu UI do obejrzenia. Pełnego E2E
ani przeglądu UI nie wykonywano, ponieważ T0 nie zmienia zachowania produktu.
Po przedstawieniu tego wyniku użytkownik zaakceptował etap 1 i zlecił T1 / etap 2.
