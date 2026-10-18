# Wynik implementacji napraw audytu — 18.10.2026

Zmiany zapisano w obu lokalnych repozytoriach: frontend Angular i backend Express/Mongoose. Pakiet **nie jest jeszcze odebrany w całości**: T6 czeka na konfigurację poczty i docelowe dokumenty; odbiór produkcyjny T1/T2/T11 wymaga środowiska wdrożenia i kontrolowanych danych. Nie publikowano aplikacji, nie wysyłano wiadomości do użytkowników ani nie migrowano ich bazy. Zachowano istniejący raport, plan i dowody audytu.

## Decyzja o źródle historii

Użytkownik zatwierdził w czacie zbieranie **wyłącznie operacji wykonanych przez tę aplikację**. Publiczny webhook został wyłączony (410). Nie ma arbitralnego przypisywania konta przez globalne `HABITICA_USER_ID` ani deduplikacji przez hash payloadu. Kontrakt i ograniczenia opisano w backendowym `docs/habitica-history-contract.md`.

MongoDB przechowuje potwierdzenia operacji oraz zdarzenia z unikalnym `(owner, operationId)`. Równoległe operacje jednego zadania są blokowane indeksem. Awaria po scoringu, przed zapisaniem potwierdzenia, może pozostawić lukę: aplikacja nie ponawia automatycznie nierozstrzygniętego scoringu. To nie jest gwarancja rozproszonego exactly-once w Habitica. Interfejs opisuje dostępne zapisy, a nie pełną historię u dostawcy.

## Status zadań

| Zadanie | Wykonane w kodzie | Ograniczenia / dalszy odbiór |
| --- | --- | --- |
| T1 | Jawny asset logo; domyślny build produkcyjny; kontrola `postbuild`; odrzucanie źródeł, `.env`, map i znaczników sekretów; usunięcie nieużywanych kluczy FE. | Publiczne wdrożenie i aktywność dawnej wartości nie zostały sprawdzone. Nie wykonywano rotacji. |
| T2 | Historia i agregaty wymagają JWT i właściciela; podpisane kursory związane z kontem/filtrami; stara historia bez właściciela niewidoczna; migracja z manifestem dowodów i domyślnym podglądem. | Migracja została sprawdzona na odizolowanej bazie. Do migracji rzeczywistych danych potrzebne są dowody własności. |
| T3 | Nowy, zatwierdzony sposób zbierania: operacje aplikacji, trwałe potwierdzenia, indeksy unikalności, brak sukcesu przy błędzie zapisu. | Pełny zbiór nie obejmuje innych klientów Habitiki. Nierozstrzygnięty wynik zewnętrznej operacji wymaga odtworzenia stanu; ograniczenie jest udokumentowane. |
| T4 | Zod przed bazą/bcrypt, kontrolowane błędy, 400/401/409, logowanie starszych krótkich haseł. | Zweryfikowane routerami i prawdziwym hashowaniem w testach. |
| T5 | Walidator zgodności haseł, komunikaty przy potwierdzeniu, zgoda oddzielona od zapamiętania sesji, domyślny `sessionStorage`. | Końcowy odbiór zgody wymaga docelowych dokumentów T6. |
| T6 | Publiczne formularze zgłoszenia i ustawienia hasła; losowy token jako hash, ważność 30 min, atomowe wykorzystanie, limity w bazie, wersjonowanie i unieważnianie JWT; adapter poczty testowany atrapą. Publiczne trasy regulaminu i prywatności z powrotem do rejestracji. | **Nieukończone:** brak dostawcy, nadawcy, domeny i konfiguracji poczty oraz docelowych treści/URL. Domyślny endpoint resetu zwraca kontrolowane 503, a dokumenty jawnie informują o braku publikacji. Nie deklarujemy działającej dostawy emaila. |
| T7 | Natywne przyciski przełączania formularzy, menu i wylogowania; stan rozwinięcia; etykiety integracji/miesięcy; przycisk otwarcia wiersza tabeli z zatrzymaniem propagacji kliknięcia. | Ręcznie sprawdzono publiczne trasy i przełączanie formularzy klawiaturą w podglądzie 428 px. Nie wykonano pełnego ręcznego scenariusza zalogowanego menu/Notion ani osobnej próby 360 px/zoom 200%. Nie deklarujemy pełnej zgodności WCAG. |
| T8 | Usunięty bezterminowy cache historii; reset i anulowanie przy zmianie sesji/integracji, odświeżanie po lokalnych akcjach, na żądanie i po powrocie do karty. | Testy obejmują późną odpowiedź A, sesję B i nową sesję A, 500, retry oraz 401 bez pętli. |
| T9 | Pełne agregacje BE; tydzień pon.–pon. w Europe/Warsaw; pełne 42 dni kalendarza; stabilna paginacja; jawne pokrycie; trend z agregatu bieżącego tygodnia. | Sprawdzono ponad 400 zdarzeń, północ, DST i przełom roku. Nie wykonano ręcznej próby w dwóch strefach przeglądarki. Wykres używa kategorii dat bez konwersji na lokalną strefę przeglądarki. |
| T10 | Ostatnie uporządkowane up/down dla ID Daily i dnia; brak deduplikacji po nazwie; oddzielne nazwy akcji i ukończeń. Stare wpisy legacy nie są podstawą agregatów nowych operacji. | Sprawdzono up/down, ponowne up, sam down, identyczne nazwy, zmianę nazwy i duplikaty. Stan opisuje dostępne zapisy aplikacji. |
| T11 | Nowa para sprawdzana u Habitiki przed zapisem; wspólny zapis ID/klucza; status bez sekretu; maskowanie i czyszczenie pola; jednoznaczne powiązania kont. | Próby odrzucenia, timeoutu i niezgodnego ID odbyły się na atrapach. Połączenie z prawdziwą kontrolowaną integracją wymaga danych testowych. |
| T12 | Osobne stany historii i bieżącego podsumowania; retry, brak pustego kalendarza w trakcie ładowania; następny krok przy 401. | Zweryfikowane niezależne stany i odzyskanie odczytu bez reloadu. |
| T13 | Test rzeczywistego wejścia routera, anonimowego przekierowania do logowania i domyślnego chronionego widoku. Guard pozostaje aktywny. | Pełne testy FE przechodzą. |

## Weryfikacja

- Frontend: `npm test -- --watch=false --browsers=ChromeHeadless` — **82/82**.
- Frontend: `npx tsc --noEmit -p tsconfig.spec.json` — poprawnie.
- Frontend: `npm run build:production` wraz z `postbuild` — poprawnie. Pozostały ostrzeżenia budżetów SCSS dashboardu, statystyk Habitica i tabeli; nie przekroczono limitów błędu.
- Kontrola artefaktu: **1/1** test przyjmujący czysty wynik i odrzucający `.env`, źródło serwera oraz znacznik w bundlu. Osobny rzeczywisty build z kontrolowanym `src/.env.audit-fixture` przeszedł; plik i znacznik nie trafiły do publikacji. Fixture usunięto po próbie.
- Backend: `npm test` — **55/55**; `npm run check` — poprawnie.
- Backend: dodatkowa kontrola typów nowych skryptów i testu integracyjnego — poprawnie.
- Backend: `npm run test:integration` — **1/1** scenariusz na tymczasowej MongoDB 8.2.6: dwa konta, prawdziwe indeksy i agregacje, wielostronicowy odczyt, równoległe operacje, błąd zapisu i retry bez ponownego scoringu, brak fikcyjnego zdarzenia dla no-op, migracja preview/apply/retry, reset z niepoprawnym/wygasłym tokenem, równoległe wykorzystanie oraz odrzucenie starego JWT.
- W testach integracyjnych Habitica i poczta są atrapami. Baza jest tworzona i usuwana lokalnie przez `mongodb-memory-server`; URI bazy użytkownika nie jest używany. Pierwsze uruchomienie wymaga pobrania binarium MongoDB.
- Ręczny podgląd: formularze logowania/rejestracji, Enter do przełączania, odzyskiwanie hasła oraz publiczny regulamin i powrót do rejestracji. [Zrzut rejestracji](../audits/naprawy-2026-10-18/rejestracja.png).

Sandbox przerywał kompilator Angulara sygnałem Abort trap 6 i blokował lokalny port istniejącego testu routera. Kompilację, ChromeHeadless oraz lokalne testy HTTP/MongoDB uruchomiono poza sandboxem po automatycznej kontroli uprawnień. Kontrole przeszły.

## Domknięcie wdrożenia

1. Dostarczyć konfigurację wybranego dostawcy poczty, nadawcę i zaufaną domenę. Podłączyć adapter do `createPasswordRouter({ origin, send })` i wykonać dostarczenie do kontrolowanej skrzynki. W testach nie wysyłano prawdziwych wiadomości.
2. Dostarczyć treści dokumentów lub zatwierdzone URL i uzupełnić `src/app/config/public-documents.ts`. Obecne strony nie zastępują docelowych treści.
3. Sprawdzić opublikowany frontend i potrzebę rotacji dawnej wartości. Usuniętą konfigurację zachowano poza FE w ignorowanym pliku backendowym `.env.frontend-quarantine`, z uprawnieniami 600; wartości nie kopiowano do raportów ani testów.
4. Przed uruchomieniem nowych zapisów przygotować wymagane indeksy na jawnie wybranej bazie (`scripts/prepare-audit-indexes.ts`), najpierw na kopii testowej. Niejednoznaczne istniejące powiązania Habitiki muszą zostać wyjaśnione, nie automatycznie przypisane.
5. Migrować rzeczywistą starą historię wyłącznie z dowodami pochodzenia (`scripts/migrate-history.ts`, najpierw preview). Brak dowodów pozostawia stare wpisy poza odczytami użytkowników.
6. Powtórzyć pełną ścieżkę klawiatury, 360 px/200% i kontrolowane połączenie z Habitiką w środowisku odbioru.

Wykorzystano istniejący PrimeNG Toolbar/Drawer, komponent tabeli, formularze reaktywne Angulara, istniejące style kart i semantyczne tokeny projektu. Nie włączono Notion ani nie przebudowywano Pomodoro.
