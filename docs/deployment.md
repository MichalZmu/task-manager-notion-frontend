# Frontend na Vercel

Projekt: `task-manager-notion-frontend`, zespół `michals-projects-61abd5f5`.
Adres: `https://task-manager-notion-frontend.vercel.app`.
Backend: `https://task-manager-api.130-61-234-212.sslip.io`.

Wydanie produkcyjne z 2 listopada 2026 r.:
`dpl_EmZyKm2PLVxXz1GbASGRPur1CxP7`, adres wdrożenia:
`https://task-manager-notion-frontend-cukqdp9xz.vercel.app`.
Zostało promowane na główny adres projektu. Potwierdzono działanie strony
logowania w przeglądarce, odpowiedź nowego API dla błędnych danych bez tworzenia
konta, brak błędów konsoli oraz kontrolę artefaktu publikacji.
Rzeczywistego logowania kontem Google nie wykonywano.

Frontend jest statyczną aplikacją Angular. `vercel.json` wskazuje komendę
`npm run build` i katalog publikacji
`dist/task-manager-notion-frontend/browser`. Reguła SPA obsługuje bezpośrednie
wejścia na adresy takie jak `/auth/login` i `/statistics`.
Nagłówek `Cross-Origin-Opener-Policy: same-origin-allow-popups` wspiera logowanie
Google. Node.js 22 jest przypięty w `package.json`.

## Automatyczny deploy z GitHub

Workflow `.github/workflows/deploy.yml` publikuje frontend po zakończeniu całego
workflow `CI` z wynikiem `success` dla zdarzenia `push` na `main` w tym samym
repozytorium. Dotyczy to również merge PR do `main`. PR, ręczne uruchomienie CI,
nieudane, pominięte lub anulowane testy nie uruchamiają publikacji.

Publikowany jest dokładny `head_sha` sprawdzonego przebiegu CI. Osobny runner
odtwarza produkcyjny build `npm run build` z lockfile, używa Vercel CLI 66.6.0
i sprawdza artefakt. Statyczne pliki są pakowane w Build Output API v3 wraz
z regułą SPA i nagłówkiem wspierającym okno Google. `.vercel/project.json`
zawiera tylko identyfikatory projektu i zespołu. Nie pobieramy ustawień konta
przez `vercel pull`, które nie obsługuje poprawnie tokenów ograniczonych do
projektu. Kompilacja korzysta z publicznego `environment.prod.ts`; token jest
udostępniany wyłącznie krokowi publikacji, po zakończeniu builda.
Bezpośrednio przed publikacją sprawdza, czy SHA nadal jest aktualnym `main`;
starsze przebiegi pomija. Wdrożenia są serializowane i trwający deploy nie jest
anulowany przez kolejne zmiany. Po publikacji sprawdzany jest `/auth/login`.

`git.deploymentEnabled: false` w `vercel.json` wyłącza natywne wdrożenia Git–Vercel,
aby publikacja nie mogła ominąć testów. Publikację wykonuje wyłącznie Actions.

Sekrety repozytorium w **Settings → Secrets and variables → Actions**:

- `VERCEL_TOKEN`: token ograniczony do projektu `task-manager-notion-frontend`;
- `VERCEL_ORG_ID`: identyfikator zespołu z `.vercel/project.json`;
- `VERCEL_PROJECT_ID`: identyfikator projektu z tego samego pliku.

Środowisko GitHub `production` dopuszcza tylko gałąź `main`. Token CI
`github-actions-task-manager-frontend` utworzony 23 listopada 2026 r. wygasa
24 listopada 2027 r. Przed wygaśnięciem utwórz nowy token z takim samym zakresem,
zaktualizuj `VERCEL_TOKEN`, a po potwierdzeniu publikacji usuń stary token.
Nie używaj krótkotrwałego tokena z `vercel login` jako sekretu CI.

Status i logi: **Actions → CI**, następnie **Actions → Deploy Vercel**.
Ponowienie udanego przebiegu CI typu `push` na aktualnym `main` ponowi deploy.
Rollback frontendu: w Vercel wybierz poprzednie poprawne wydanie i wykonaj
**Instant Rollback**, albo użyj `vercel rollback` po sprawdzeniu celu.
Frontend i backend wdrażają się niezależnie; zmiany API powinny zachowywać
zgodność z poprzednią wersją frontendu.

Wzorzec publikacji: [Vercel i GitHub Actions](https://vercel.com/kb/guide/how-can-i-use-github-actions-with-vercel).
Blokada natywnej integracji: [git.deploymentEnabled](https://vercel.com/docs/project-configuration/git-configuration).

Konfiguracja produkcyjna pochodzi z `src/environments/environment.prod.ts`.
Frontend zawiera tylko publiczny adres API i publiczny identyfikator klienta
Google. Backendowe klucze, JWT i dane MongoDB nie powinny trafiać do Vercel.

## Publikacja lokalnego wydania

```sh
vercel login
vercel link --yes --project task-manager-notion-frontend --scope michals-projects-61abd5f5
vercel pull --yes --environment=production --scope michals-projects-61abd5f5
vercel build --prod --yes --scope michals-projects-61abd5f5
npm run check:artifact -- .vercel/output/static
vercel deploy --prebuilt --prod --skip-domain --yes --scope michals-projects-61abd5f5
```

Po sprawdzeniu backendu i otrzymaniu URL wdrożenia:

```sh
vercel promote URL_WDROZENIA --yes --scope michals-projects-61abd5f5
```

`--skip-domain` pozwala przygotować wydanie bez przełączania bieżącego adresu.
Publikacja przez CLI nie wypycha zmian do GitHub. Aby kolejne automatyczne
wdrożenia korzystały z tej samej konfiguracji, zmiany trzeba zapisać w repozytorium
i wypchnąć do gałęzi produkcyjnej. Pliki `.vercel/` i `.env*` są ignorowane.

Po wdrożeniu sprawdź stronę główną, bezpośrednie wejście na `/auth/login`,
logowanie oraz odczyt danych. Google wymaga, aby
`https://task-manager-notion-frontend.vercel.app` był dodany do Authorized
JavaScript origins istniejącego klienta w Google Auth Platform.
