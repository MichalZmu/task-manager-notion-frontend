# Praca nad aplikacją

Każda nowa funkcja oraz zmiana zachowania musi mieć testy jednostkowe zapewniające
100% pokrycia zmienianego lub dodawanego kodu dla linii, instrukcji, funkcji i gałęzi.
Testy integracyjne i E2E nie zastępują tego obowiązku.

- Przed zakończeniem pracy uruchom `npm run check`, `npm run lint`,
  `npm run test:coverage` i `npm run build`.
- Raport pokrycia obejmuje wszystkie pliki źródłowe, również nieimportowane w testach.
  Nie obniżaj progów, nie usuwaj plików z pomiaru ani nie dodawaj dyrektyw ignorowania,
  aby uzyskać zielone CI. Wyjątki obejmują wyłącznie testy, deklaracje typów, pliki
  generowane i konfigurację narzędzi.
- Testy jednostkowe izolują HTTP i usługi zewnętrzne. Testy E2E korzystają z pełnego
  API i izolowanej MongoDB, nigdy z produkcyjnych danych ani sekretów.
- Instrukcja testów i środowiska: `docs/testing.md`.
