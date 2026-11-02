# TaskManagerNotionFrontend

Instrukcja wdrożenia frontendu na Vercel: [docs/deployment.md](docs/deployment.md).

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.1.5.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Regulamin i polityka prywatności — tryb portfolio

Domyślnie aktywny jest tryb portfolio: dokumenty i potwierdzenie ich akceptacji są wyłączone,
zarówno lokalnie, jak i w buildzie produkcyjnym. Backend również domyślnie działa w tym trybie
(bez zmiennej `PUBLIC_DOCUMENTS_ENABLED` lub z wartością `false`).

Tryb portfolio ukrywa linki i checkboxy przy rejestracji hasłem oraz Google i usuwa wymóg
ich zaznaczania. Adresy `/terms` i `/privacy` przekierowują do logowania. Google nadal
wymaga kliknięcia przycisku utworzenia konta; API nie zapisuje wtedy akceptacji dokumentów.
Frontend i backend muszą mieć zgodne ustawienia.

Aby włączyć dokumenty:

1. Ustaw `publicDocumentsEnabled: true` w `src/environments/environment.ts` (lokalnie)
   oraz `src/environments/environment.prod.ts` (build produkcyjny).
2. W konfiguracji backendu ustaw `PUBLIC_DOCUMENTS_ENABLED=true` i uruchom go ponownie.
3. Uzupełnij docelowe adresy dokumentów w `src/app/config/public-documents.ts`.
4. Przebuduj i opublikuj frontend, aby zastosować konfigurację produkcyjną.
