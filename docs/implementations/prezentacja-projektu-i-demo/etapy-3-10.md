# Realizacja pozostałych etapów prezentacji projektu i demo

Data rozpoczęcia: 2026-11-25. Status: **zakończone lokalnie**.

Użytkownik zlecił wykonanie wszystkich pozostałych etapów bez zatrzymywania po
kolejne akceptacje. Zachowujemy [plan i kryteria](../../tasks/prezentacja-projektu-i-demo.md),
przegląd głównego agenta oraz wymagane kontrole. Implementację domen demo
wykonuje kolejno jeden koder `gpt-6-luna`, reasoning `high`, w świeżym kontekście.
Główny agent przygotowuje niezależne materiały, drobne wejścia do demo i test
przeglądarkowy oraz sprawdza rzeczywisty diff i runtime.

| Etap | Stan | Wynik i dowody |
| --- | --- | --- |
| 3 / T2–T3 | Zakończony | Scoped auth/transport/stores, istniejąca tablica i edytor. Check/lint/coverage/build PASS, 100% wszystkich metryk. Niezależny smoke produkcyjnego artefaktu bez API: zapis tytułu, reset po reload, zachowanie fikcyjnego znacznika sesji, zero żądań API. |
| 4 / T4 | Zakończony | To Do/Daily, preferencje, priorytety, tworzenie/ukończenie/trudność oraz dziennik CRUD i paginacja. 313 testów przeglądarkowych +2 Node, 100% pokrycia; check/lint/build PASS. Niezależny modal i zapis wpisu bez alertów oraz żądań API. |
| 5 / T5 | Zakończony | Model sesji/segmentów, odliczanie, akcje i podsumowanie dnia; [reguły czasu](reguly-pomodoro.md). 327 testów przeglądarkowych +2 Node, pełne 100%; cztery kontrole PASS. Niezależny test odliczania, pauzy, wznowienia, zakończenia, ukończenia zadania i przerwy: zero API i alertów. Runda poprawek 1/2. |
| 6 / T6 | Zakończony (1/2) | 340 testów przeglądarkowych +2 Node, 100% wszystkich metryk; check/lint/build PASS. Raport tygodnia, historia wszystkich tygodni, daty warszawskie i ostatni stan Daily, układ z GET/PUT. Test realnej usługi oraz czysta kopia bez API potwierdzają poprawkę routingu układu. |
| 7 / T7 | Zakończony | Samodzielny test demo PASS: tablica/edycja/przeniesienie, To Do, zegar/pauza/wznowienie/zapis → raport, układ/nawigacja/reset, dwa konteksty, storage, mobile i oba CTA. Czysta instalacja 911 pakietów z lockfile i lokalnego cache, `npm start`, wszystkie trzy ekrany bez alertów/API. Pełne API E2E `--memory` PASS, w tym powrót z demo do prawdziwej sesji i niezmienione dane konta. |
| 8 / T8 | Zakończony | [Case study ochrony edycji](../../portfolio/ochrona-edytowanej-karty.md): oba scenariusze porównano z kodem i testami 503/spóźnionej odpowiedzi; istniejące testy przechodzą, lokalne linki istnieją. |
| 9 / T9–T10 | Zakończony lokalnie | README, pełny zakres autora, instrukcja publicznego demo i E2E, `lang=pl`, statyczny HTML i obraz PNG (200/image/png, 2880×2000) sprawdzone przez HTTP bez JS. [Dowód](metadane.json); publiczna weryfikacja dopiero po D1. |
| 10 / T11–T12 | Zakończony (0/2) | [Dwa zestawy po 12 prób](performance/raport.md). Initial 1 607 077 → 619 300 B (−61,5%); rzeczywisty JS logowania −52,7%, demo −42,4%. Zero ostrzeżeń stylów, budżety bez zmian. 346+2 testów, 100%; cztery kontrole, demo i pełne E2E PASS. |

## Ustalenia techniczne

Transport pamięciowy działa wyłącznie w drzewie `/demo`. Nie zmienia globalnego
adresu API. Skopowane usługi używają istniejących kontraktów i komponentów;
również usługi tworzone przez komponenty korzystają z lokalnego transportu.
Nieznane żądanie kończy się błędem zamiast wywołania sieci.

Stan jest wspólny dla podstron bieżącego demo, bez trwałego zapisu. Odpowiedzi
transportu są kopiami. Autoryzacja demo nie zapisuje i nie kasuje storage
prawdziwego konta. Pełne odświeżenie tworzy świeży zestaw przykładów.

Tablica obsługuje planowanie, konfigurację pól i tagów, obrazy, archiwum oraz
konflikt wersji treści. Zapisane szczegóły są składane z aktualnymi metadanymi
karty, aby późniejsze przeniesienie nie zwracało starej kolumny. Dziennik Habitiki
sortuje wpisy przed paginacją według daty pracy, daty utworzenia i ID.

## Środowisko i ograniczenia

Build i coverage wykonujemy poza sandboxem zgodnie z W1; progi pozostają 100%,
a pomiar obejmuje wszystkie źródła. Statyczny podgląd do kontroli bez API:
tymczasowe porty przydzielane dynamicznie; test demo blokuje połączenia `**/api/**`.

Dotychczasowy build ma dwa znane ostrzeżenia stylów; ich rozwiązanie należy do
T12. Nie traktujemy wartości historycznego buildu jako pomiaru gotowego demo.
Publikacja nie została zlecona w planie; działający publiczny link i platformowy
podgląd wymagają dostarczenia nowego wydania D1. Lokalne metadane nie zastępują
takiej weryfikacji.


## Odbiór integracyjny przed optymalizacją

[Wyniki i wersje](weryfikacja-przed-optymalizacja.json), [czysty publiczny start](publiczny-start.json)
i [metadane](metadane.json). Odbiór T7–T10 wykonał główny agent: niewielkie CTA,
statyczne materiały i scenariusze testowe nie wymagały kolejnego kodera UI.
Stary adres `__habitica-daily-preview` kieruje do nowego demo Habitiki.
Tworzenie To Do zachowuje również checklistę i pola zaawansowane w pamięci.

Scenariusz demo czeka na wyrenderowanie formularzy i edytora układu,
przewija nawigację przed fizycznym kliknięciem oraz szuka portalu dialogu w body.
Nie używa wymuszonych/programowych kliknięć. Przejścia nie wykonują pełnego
odświeżenia, więc sprawdzają zachowanie wspólnego stanu.

Przed T12 build: initial **1,61 MB / 381,42 kB estimated transfer**, ostrzeżenia
CSS dashboard **5,30 kB** i statistics **4,02 kB** przy niezmienionym limicie 4 kB.
Core ApexCharts jest już osobnym lazy chunkiem (~578 kB); nie zaliczamy tego
istniejącego rozwiązania jako wyniku nowej optymalizacji.


## Odbiór końcowy

[Komplet wyników](weryfikacja-koncowa.json), [pomiar i ograniczenia](performance/raport.md),
[mobilne wejścia do demo](wejscia-mobile.json). Kodera T12 `gpt-6-luna/high`
nie kierowano do kolejnej rundy poprawek po odbiorze; główny agent sprawdził diff,
raport pokrycia, build oraz rzeczywiste przeglądarkowe scenariusze końcowe.
Kadr pulpitu desktop jest identyczny bajtowo przed/po; mobilne kadry zachowują
układ i wygląd (różni się czas utworzonej testowej sesji).

| Wymaganie | Stan |
| --- | --- |
| US1 | README, screenshot, zakres autora, architektura, case study i instrukcje sprawdzone. Publiczny link po D1. |
| US2 | Start po uzyskaniu sesji na własnej tablicy i wskazówki pustego stanu; unit i pełne API E2E PASS. Google izolowane w unit testach. |
| US3 | Wszystkie obszary demo interaktywne w pamięci; nawigacja, reset, dwa konteksty i prawdziwa sesja sprawdzone. Bez prywatnego backendu/kluczy. |
| US4 | Oba scenariusze case study mają aktualne źródła i przechodzące testy; kompromisy opisują rzeczywisty kod. |
| US5 | Task Manager, polski dokument, statyczne metadane i PNG poprawne lokalnie. Podgląd publicznego URL po D1. Notion wyłączone, Habitica opcjonalna/symulowana. |
| US6 | Pomiar tego samego zakresu przed/po, mniej initial i rzeczywistego JS, lazy ekrany, zero obu ostrzeżeń bez zwiększenia budżetów. |

Nie wykonywano commitów, aktualizacji pinów do nieistniejącego commitu ani
publikacji. Przy wydaniu zsynchronizowanych zmian harnessu backend musi wskazać
SHA frontendu z nową tablicą startową i demo. Testowane wersje drzew roboczych są
zapisane w wynikach. Publiczny odbiór D1 obejmuje działający link README oraz
podgląd udostępniania po publikacji; ta część nie jest oznaczona jako wykonana.
