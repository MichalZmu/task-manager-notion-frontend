# Usunięcie etykiety „Ukończone”

## Cel i zakres

Usunąć dodatkową etykietę w nagłówku kolumny zadań zakończonych.
Pozostawić nazwę kolumny, licznik i istniejące menu oraz konfigurację ukończenia.

## Etap 1/1

- Rezultat: usunięta etykieta z szablonu i jej lokalne style; test nagłówka kolumny oznaczonej jako ukończona.
- Kryteria: w nagłówku widoczna nazwa i licznik bez dodatkowego statusu; `completedColumnId` zachowane.
- Weryfikacja: `npm run check`, `npm run lint`, `npm run test:coverage`, `npm run build`; podgląd `/demo/my-tasks`.
- Implementacja samodzielna: drobna zmiana, koszt delegacji przewyższa zakres poprawki; rundy kodera 0/2.
- Status: Etap 1/1 — oczekuje na akceptację.

## Wyniki weryfikacji

- `npm run check`, `npm run lint`, `npm run test:coverage`, `npm run build`: PASS.
- Testy przeglądarkowe: 349/349; testy Node: 2/2. Wszystkie cztery metryki pełnego pokrycia: 100% (linie 3939/3939, instrukcje 4504/4504, funkcje 1162/1162, gałęzie 2331/2331).
- Build i coverage poza sandboxem, zgodnie z wcześniej odtworzonym ograniczeniem allocatora opisanym w `docs/testing.md`. Progi i zakres pomiaru bez zmian.
- Podgląd `/demo/my-tasks`: „Gotowe” i licznik 0, bez etykiety. Nazwa kolumny oraz menu pozostają czytelne; zachowano konfigurację kolumny ukończonych.
- Nowy test początkowo zakładał spację w `textContent` między elementami; poprawiono asercję, aby sprawdzała nazwę, licznik i brak etykiety niezależnie od białych znaków. Cały zestaw następnie przeszedł.

## Wnioski z implementacji

Wykorzystano istniejący nagłówek i tokeny licznika, bez nowych komponentów i tokenów.
Sprawdzono indeks wniosków; wcześniejsze ustalenie W4 z planu prezentacji projektu
potwierdza, że wspólny widok tablicy obejmuje również demo. Brak nowych obserwacji
wymagających aktualizacji indeksu.
