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
