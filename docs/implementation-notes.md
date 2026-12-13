# Indeks wniosków z implementacji

Indeks prowadzi do obserwacji, dowodów i rozstrzygnięć zapisanych w planach.
Nie stanowi dodatkowych wymagań ani zgody na rozszerzenie zakresu.
Przed użyciem wniosku należy przeczytać wpis źródłowy i sprawdzić jego aktualność.

Statusy: `otwarty` — do oceny; `przyjęty` — przyjęte ustalenie;
`odrzucony` — zachowana odrzucona propozycja; `zrealizowany` — rozwiązanie
wykonane i zweryfikowane. Status wniosku nie zastępuje akceptacji etapu.

| Obszar | Wniosek | Status | Źródło | Decyzja / zadanie |
| --- | --- | --- | --- | --- |
| Rutyny / Habitica / katalog nawyków | Puste `group` to domyślne metadane; zadanie grupowe rozpoznaje `group.id` | zrealizowany | [Lista nawyków / W2](tasks/rutyny-wielokrotny-wybor.md#wniosek-w2) | Regresja pustej rutyny, przypisania i scoring; 180 jednostek, 16 integracji, 100% backendu |
| Rutyny / formularze / wielokrotny wybór | Pusta wartość `[ngModel]` wymaga stabilnej referencji tablicy | zrealizowany | [Lista nawyków / W1](tasks/rutyny-wielokrotny-wybor.md#wniosek-w1) | Etap 1/1 — jednostki CVA/NgModel, 100% pokrycia |
| Rutyny / izolacja kont / odczyt | Katalog i kontenery wymagają wspólnego kontekstu integracji oraz kontroli po odczycie bazy | zrealizowany | [Rutyny Habitica / W2](tasks/rutyny-habitica.md#wniosek-w2) | T1, T2, etap 1/4 — testy i integracje potwierdzone; zaakceptowany 2026-11-29 |
| Habitica / rutyny / historia | Daty historii Habitica są liczbowymi znacznikami czasu; testy adaptera muszą używać rzeczywistego formatu | zrealizowany | [Rutyny Habitica / W1](tasks/rutyny-habitica.md#wniosek-w1) | T1, etap 1/4 — test granic dnia; wszystkie metryki 100% |
| Podgląd lokalny / odbiór wizualny | Sprawdzać adres używany przez użytkownika; poprawny pasek na 4300 nie potwierdził nieaktualnego widoku na 4200 | zrealizowany | [Pasek nawigacji demo / W2](tasks/pasek-nawigacji-demo.md#wniosek-w2) | Po uwadze o tle i odstępach sprawdzono i odświeżono localhost:4200 |
| Demo / layout / nawigacja | Jeden layout, toolbar i drawer dla aplikacji i demo; konfiguracja odnośników pozostaje wewnątrz zakresu usług demo | zrealizowany | [Pasek nawigacji demo / W1](tasks/pasek-nawigacji-demo.md#wniosek-w1) | Ujednolicenie zlecone 2026-11-26; desktop i 320 px sprawdzone |
| Demo / testy historii | Scenariusze historii izolują własne dane od seeda zależnego od dzisiejszego dnia; pokryto rozstrzyganie identycznych czasów przez ID | zrealizowany | [Mniejszy komunikat demo / W1](tasks/mniejszy-komunikat-demo.md#wniosek-w1) | Naprawa zlecona 2026-11-26; pełne pokrycie 100% |
| Środowisko lokalne / build / testy | Kontrole Angulara na macOS: porównanie wykonania poza sandboxem przy błędzie allocatora Node | zrealizowany | [Prezentacja projektu i demo / W1](tasks/prezentacja-projektu-i-demo.md#wniosek-w1) | [T0 — wynik i ograniczenia](implementations/prezentacja-projektu-i-demo/etap-1-t0.md) |
| CI / checkout backendu | Actions i Dependabot używają tej samej nazwy sekretu E2E w osobnych magazynach | zrealizowany | [Aktualizacje npm / W1](tasks/automatyczne-aktualizacje-zaleznosci.md#wniosek-w1) | T2 — diagnostyka CI i test infrastruktury |
| npm / lockfile | Typy Node 22 spełniają wymaganie Vite i umożliwiają wygenerowanie poprawnego lockfile | zrealizowany | [Aktualizacje npm / W2](tasks/automatyczne-aktualizacje-zaleznosci.md#wniosek-w2) | T2 — czysta instalacja po odtworzeniu aktualizacji Dependabota |
| Routing / uwierzytelnianie / E2E | Sprawdzanie docelowego ekranu po logowaniu bez ręcznej nawigacji | zrealizowany | [Prezentacja projektu i demo / W2](tasks/prezentacja-projektu-i-demo.md#wniosek-w2) | [T1 — start konta](implementations/prezentacja-projektu-i-demo/etap-2-start-konta.md) |
| E2E / panel zadania | Oczekiwanie na koniec wejścia Drawer przed kliknięciem zamknięcia | zrealizowany | [Prezentacja projektu i demo / W3](tasks/prezentacja-projektu-i-demo.md#wniosek-w3) | [T1 — start konta](implementations/prezentacja-projektu-i-demo/etap-2-start-konta.md) |
| Demo / izolacja usług | Transport pamięciowy w zakresie tras zamiast drugiego zestawu widoków | zrealizowany | [Prezentacja projektu i demo / W4](tasks/prezentacja-projektu-i-demo.md#wniosek-w4) | T2–T6 |
| Demo / statystyki / transport | Test handlera nie potwierdza podłączenia endpointu do pamięciowego transportu | zrealizowany | [Prezentacja projektu i demo / W5](tasks/prezentacja-projektu-i-demo.md#wniosek-w5) | T6–T7: realna usługa, transport i scenariusz przeglądarkowy |
| Wydajność / biblioteki / routing | Sprawdzenie grafu importów przed usuwaniem bibliotek i zmianą lazy loadingu | zrealizowany | [Prezentacja projektu i demo / W6](tasks/prezentacja-projektu-i-demo.md#wniosek-w6) | T11–T12: porównywalny pomiar po ukończeniu demo |
