# Mniejszy komunikat demo

## Cel i zakres

Zmniejszyć komunikat w nagłówku `/demo` i usunąć z niego wzmiankę o Notion.
Zachować informację o przykładowych danych, resecie po odświeżeniu i symulacji Habitiki.

## Etap 1/1

- Rezultat: typografia `--type-small` (14 px), padding `--space-2` / `--space-3` (8 / 12 px), krótsza treść.
- Kryteria: czytelny, mniejszy komunikat bez wzmianki o Notion; zachowana rola statusu i zawijanie na telefonie.
- Weryfikacja: test jednostkowy treści i semantyki; `npm run check`, `npm run lint`, `npm run test:coverage`, `npm run build`; podgląd desktop i mobile.
- Implementacja: samodzielna — drobna poprawka, koszt delegacji przewyższa zakres zmiany.
- Rundy poprawek kodera: 0/2.
- Status: zaakceptowany przez użytkownika 2026-11-26, z ujawnionym ograniczeniem pełnych testów.

## Uzupełnienie po akceptacji — testy historii i komunikat bez tła

- Zakres zlecony przez użytkownika: przywrócić 100% pokrycia i usunąć białe tło komunikatu.
- Etap 1/1: odizolować scenariusze kursora i dnia warszawskiego od dynamicznych danych demo; sprawdzić końcowy stan Daily przy identycznych czasach; usunąć lokalne tło komunikatu.
- Kryteria: stabilne testy historii i 100% wszystkich metryk bez zmiany progów lub wykluczeń; tekst komunikatu na tle strony, nadal 14 px.
- Implementacja samodzielna: drobne poprawki w istniejących testach i jedna deklaracja CSS. Rundy kodera: 0/2.
- Status: implementacja i weryfikacja zakończone; zmiana wyglądu oczekuje na odbiór użytkownika (etap 1/1).
- Kontrole po uzupełnieniu: `npm run check`, `npm run lint`, `npm run test:coverage`, `npm run build` — PASS. Testy przeglądarkowe 348/348, Node 2/2.
- Pełne pokrycie: linie 3939/3939, instrukcje 4504/4504, funkcje 1162/1162, gałęzie 2331/2331 — wszystkie 100%. Nie zmieniono progów ani zakresu pomiaru.
- Podgląd desktop i 320 px: komunikat ma przezroczyste tło i tekst 14 px, zawija się bez ucięcia.

## Wyniki weryfikacji

- `npm run check` i `npm run lint`: PASS.
- `npm run build`: PASS wraz z kontrolą artefaktu; uruchomienie poza sandboxem po przerwaniu w sandboxie kodem 134, zgodnie z istniejącą instrukcją testowania.
- `npm run test:coverage`: FAIL, 346/347 testów przeglądarkowych przeszło, w tym nowy test komunikatu. Po przerwaniu w sandboxie ponowiono poza nim.
- Osobno `npm run test:unit:node`: PASS, 2/2; `node scripts/check-coverage.mjs`: FAIL, linie/instrukcje/funkcje 100%, gałęzie 99,95% (2330/2331).
- Zmieniony `demo-shell.component.ts`: 100% wszystkich metryk (brak funkcji i gałęzi).
- Podgląd `/demo/my-tasks`: tekst 14 px, padding 8 / 12 px, wysokość 36 px na desktopie; przy szerokości 320 px treść zawija się bez ucięcia. Kolory zachowane: istniejące tokeny tekstu pomocniczego i powierzchni.

## Wnioski z implementacji

Wykorzystano istniejące tokeny typografii i odstępów oraz istniejący komponent powłoki demo.
W4 z planu prezentacji projektu potwierdza współdzielenie powłoki przez trasy demo;
zmiana dotyczy wyłącznie komunikatu, bez ingerencji w transport danych.

<a id="wniosek-w1"></a>
### W1 — Test kolejności historii zależy od bieżącej daty

- Obszar: demo / testy historii Habitiki.
- Powiązanie: weryfikacja etapu 1.
- Obserwacja: test `handles same-time history cursor ordering and an empty history coverage state` oczekuje `tie-b` / `tie-a` z 2026-11-25 na początku historii, ale seed generuje także nowsze wpisy względem dzisiejszej daty. W przebiegu 2026-11-26 pierwszy wpis miał ID `5d5f00aa-63dd-4a1a-8dbe-000000000006`; test i wymagany próg pokrycia gałęzi nie przeszły.
- Dowody: [test](../../src/app/demo/demo-habitica-handler.spec.ts), [seed i sortowanie](../../src/app/demo/demo-habitica.store.ts).
- Propozycja: odizolować dane scenariusza kolejności lub kontrolować czas w tym teście.
- Status: zrealizowany.
- Rozstrzygnięcie: początkowo poza zakresem komunikatu; po osobnym zleceniu użytkownika 2026-11-26 odizolowano scenariusze kursora i dnia warszawskiego od danych początkowych. Dodano sprawdzenie końcowego stanu Daily przy identycznych czasach, rozstrzyganego przez ID. Pełne testy i wszystkie metryki pokrycia 100% przeszły; progi i pomiar bez zmian.
