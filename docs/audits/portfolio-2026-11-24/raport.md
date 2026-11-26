# Przygotowanie projektu do portfolio i LinkedIn

## 1. Najważniejsze wnioski

Projekt ma już materiał na wartościowe portfolio: własną tablicę zadań z edytorem blokowym, planowanie, Pomodoro, raporty skupienia, integrację Habitica oraz CI i wdrożenia. Największy zwrot da teraz pokazanie tych możliwości osobie, która pierwszy raz otwiera repo i aplikację.

Przed publikacją warto: zastąpić README szablonu opisem produktu, poprawić pierwsze wejście bez integracji, udostępnić widoczne demo i przygotować krótkie studium decyzji technicznych. Nie stwierdzono potrzeby przepisywania aplikacji ani dodawania kolejnych dużych modułów, aby zrealizować ten cel.

Najmocniejsze potwierdzone atuty:

- 293 testy przeglądarkowe i 2 testy Node przechodzą; zbiorcze pokrycie wynosi 100% linii, instrukcji, funkcji i gałęzi.
- Pomiar uwzględnia nieimportowane pliki źródłowe; próg jest sprawdzany skryptem, a nie tylko deklarowany w dokumentacji.
- Testy tablicy obejmują m.in. zachowanie treści po błędzie zapisu i konflikt kolejności odpowiedzi podczas przesuwania oraz edycji karty (`src/app/pages/my-tasks/my-tasks.component.spec.ts:102`, `:155`, `:186`). To dobry materiał do opowiedzenia o niezawodności.
- CI ma osobne kontrole jakości, pokrycie i E2E. Dokumentacja opisuje izolowaną MongoDB i przypięte SHA drugiego repo. Deploy ma osobny workflow po sukcesie CI. W tym audycie sprawdzono konfigurację, nie historię wykonań GitHub.
- Działa własna tablica bez integracji Habitica. Istnieje też podgląd na przykładowych danych, który można wykorzystać jako początek demo.

## 2. Zakres i pokrycie

Data: 24 listopada 2026. Frontend: `a8afc4f98a7a29be93d1690e12909f398b872f11`, lokalny checkout. Backend użyty jako zależność środowiska testowego: `1f85d89a291551538c9ec8de77a8b395f1a03e49`, checkout zawierał lokalne zmiany. Nie jest to audyt publicznego wdrożenia ani pełny audyt backendu.

Środowisko: macOS, Node 22.13.1, npm 11.2.0. Przegląd UI: lokalny harness `npm run test:env -- --memory`, tymczasowa MongoDB z replica set, fikcyjne konto, blokada połączeń backendu z usługami zewnętrznymi. Google OAuth celowo niedostępne. Przegląd desktop oraz próbka mobilna 390 × 844.

Przed rozpoczęciem istniał nieśledzony katalog `docs/portfolio/` ze zrzutem ekranu; jego zawartości nie zmieniono.

| Moduł / ścieżka | Rola i stan | Status i metoda | Ograniczenie |
| --- | --- | --- | --- |
| `/auth/login` | Gość, formularz i poprawne logowanie hasłem | Sprawdzone w działaniu i kodzie | Konto przygotowane przez lokalne API |
| Rejestracja | Gość | Częściowo: kod formularza i utworzenie konta przez API | Bez pełnego przejścia formularza UI |
| `/forgot-password`, `/reset-password` | Gość, walidacja i komunikaty | Sprawdzone w kodzie i przez istniejące testy | Bez wysyłki wiadomości i odbioru linku |
| `/dashboard` | Nowe konto, brak integracji i historii | Sprawdzone w działaniu i kodzie | Bez pełnych danych konta z integracją |
| `/habitica-tasks` | Nowe konto bez integracji | Sprawdzone w działaniu i kodzie | Nie sprawdzono prawdziwej usługi Habitica |
| `/today` | Konto bez integracji i priorytetów | Sprawdzone w działaniu i kodzie | Bez kompletnego procesu priorytetów |
| `/my-tasks` | Pusta tablica, nowa kolumna, nowa karta i szczegóły | Sprawdzone w działaniu i kodzie | Jedna reprezentatywna karta; bez pełnego zestawu operacji |
| `/my-tasks` na telefonie | Karta po odświeżeniu | Sprawdzone w działaniu, 390 × 844 | Próbka jednego widoku i rozmiaru |
| `/my-tasks?widok=archiwum` | Puste archiwum | Sprawdzone w działaniu i kodzie | Bez archiwizacji i przywrócenia |
| `/statistics` | Brak integracji i zapisanych sesji | Sprawdzone w działaniu i kodzie | Bez interaktywnego przeglądu wszystkich kafelków i personalizacji |
| `/settings` | Brak integracji, formularze celów i konta | Sprawdzone w działaniu i kodzie | Bez podawania kluczy i zapisywania integracji |
| `/__habitica-daily-preview` | Przykładowe dane To Do, uruchomienie Pomodoro | Sprawdzone w działaniu i kodzie | Nie obejmuje całej aplikacji i trwałego zapisu |
| `/habitica-tasks/:taskId/progress` | Zalogowany | Częściowo: routing i obecność modułu/testów | Bez przeglądu UI dziennika |
| `/tasks` — Notion | Moduł wyłączony | Sprawdzone w kodzie: flaga i warunkowy routing | Nie oceniano działania integracji |
| `/terms`, `/privacy` | Dokumenty wyłączone | Sprawdzone w kodzie | Bez oceny treści dokumentów |
| `/habitica-stats`, nieznany adres | Przekierowania | Sprawdzone w kodzie | Bez osobnych prób w przeglądarce |
| Repo, CI, publikacja | Osoba oceniająca projekt | README, skrypty, konfiguracja i dokumentacja | Bez sprawdzenia ustawień repo GitHub, sekretów i bieżących statusów CI |

W UI wykonano proces: logowanie → utworzenie kolumny → utworzenie karty → otwarcie szczegółów → zamknięcie → odświeżenie z zachowaniem karty. Osobno uruchomiono Pomodoro w podglądzie. Nie wykonano pełnego scenariusza E2E ani testu czytnikiem ekranu; wyników unitów nie traktujemy jako potwierdzenia wszystkich procesów UI.

### Kontrola typów — `npm run check`

PASS, kod wyjścia 0.

### Lint — `npm run lint`

PASS, kod wyjścia 0.

### Testy i pokrycie — `npm run test:coverage`

PASS, 293/293 testy ChromeHeadless i 2/2 testy Node. Raport zbiorczy: linie 3297/3297, instrukcje 3766/3766, funkcje 990/990, gałęzie 1818/1818. Odczytano `coverage/coverage-summary.json`.

### Build — `npm run build`

PASS wraz z kontrolą artefaktu publikacji. Initial bundle: 1,60 MB rozmiaru surowego, 373,95 kB szacowanego transferu. Ostrzeżenia stylów: dashboard 5,30 kB przy budżecie 4 kB; statistics 4,02 kB przy budżecie 4 kB. To nie jest pomiar czasu ładowania ani wynik Lighthouse.

Pierwsze próby builda i coverage w sandboxie zakończyły się kodem 134; lokalny serwer wymagał uprawnienia do otwarcia portów (`EPERM`). Powtórzenie poza sandboxem zakończyło się sukcesem. Build i coverage uruchomiono z `NG_BUILD_MAX_WORKERS=2`, coverage z jawnym `CHROME_BIN`. Nie zmieniano konfiguracji projektu.

## 3. Problemy do naprawy

| ID | Problem | Obszar | Priorytet | Dowód | Nakład |
| --- | --- | --- | --- | --- | --- |
| P-01 | Pierwsze logowanie prowadzi do błędu nieskonfigurowanej integracji | UX | P2 | Odtworzone w działaniu i potwierdzone w kodzie | S–M |
| P-02 | README opisuje szablon, podaje nieaktualne instrukcje E2E | Dokumentacja | P2 | Potwierdzone w kodzie | S |
| P-03 | Polski interfejs ma `lang="en"` i techniczny tytuł strony | Dostępność / prezentacja | P3 | Potwierdzone w kodzie | S |

### P-01. Nowe konto zaczyna od błędu Habitiki

**Kontekst i dowód — odtworzone w działaniu:** po utworzeniu fikcyjnego konta przez API i zalogowaniu formularzem aplikacja otwiera `/habitica-tasks`. Pokazuje „Nie udało się pobrać zadań z Habitica.” i „Spróbuj ponownie”. W `/settings` stan jest poprawnie rozpoznany jako „Integracja nie jest skonfigurowana”. `/today` pokazuje już pomocny odnośnik do ustawień. Domyślny adres potwierdza `src/app/config/app-modules.config.ts:8`; przechwycenie błędu listy znajduje się w `habitica-tasks.component.ts`, w `tasksState`.

**Wpływ i priorytet:** P2, bo nowa osoba dostaje komunikat sugerujący awarię, chociaż może korzystać z własnych zadań. Jest obejście przez nawigację. Przeszkoda jest szczególnie istotna dla odbiorcy z LinkedIn, który chce szybko obejrzeć projekt.

**Zmiana:** przy braku integracji otwierać własną tablicę lub onboarding. Na liście Habitiki wyświetlać stan „Połącz konto w ustawieniach”, odróżniony od awarii skonfigurowanej usługi. Opcjonalnie zaoferować przykładowe dane.

**Akceptacja:** nowe konto bez kluczy może utworzyć własne zadanie bez oglądania błędu integracji; widok Habitiki wskazuje wymagany następny krok. Awaria istniejącego połączenia nadal ma osobny komunikat i ponowienie. Nakład S–M, zależnie od zakresu onboardingu; zmiana zachowania wymaga testów i 100% pokrycia zgodnie z AGENTS.md.

![Nowe konto trafia do błędu integracji](nowe-konto-habitica.jpg)

### P-02. README zaniża widoczną wartość projektu

**Dowód — potwierdzone w kodzie:** `README.md:1–61` to głównie tekst wygenerowany przez CLI. Wzmianka o Angular CLI 19 nie wyjaśnia obecnego stosu Angular 21. Sekcja E2E podaje `ng e2e` i sugeruje brak frameworka, podczas gdy `package.json:25` definiuje działający harness `npm run test:e2e`, opisany w `docs/testing.md`.

**Wpływ i priorytet:** P2, bo czytelnik nie poznaje problemu, funkcji, Twojego wkładu ani poprawnego sposobu weryfikacji projektu. Nie stwierdzono w README zrzutów, jasnego przycisku demo ani opisu architektury.

**Zmiana:** przygotować README z sekcjami: problem i odbiorca → screenshot → demo → 3 najważniejsze przepływy → stos i architektura → decyzje techniczne → quick start → testy → znane ograniczenia. Operacyjne szczegóły wdrożenia pozostawić w istniejącym dokumencie.

**Akceptacja:** pierwsza część README odpowiada „co to robi, dla kogo, co wykonał autor i gdzie to sprawdzić”; instrukcja E2E zgadza się z `package.json`; lokalne uruchomienie jawnie opisuje zależność od API. Nakład S.

### P-03. Metadane nie odpowiadają interfejsowi

**Dowód — potwierdzone w kodzie:** `src/index.html:2` deklaruje angielski język, mimo polskiego interfejsu, a `:5` ma tytuł `TaskManagerNotionFrontend`. W tym pliku brak opisu i metadanych Open Graph.

**Wpływ i priorytet:** P3; błędny język utrudnia poprawną interpretację strony przez technologie asystujące. Techniczny tytuł obniża czytelność karty przeglądarki. Wyglądu podglądu linku na LinkedIn nie sprawdzano.

**Zmiana i akceptacja:** ustawić `lang="pl"`, czytelną nazwę produktu i opis. Osobno przygotować obraz oraz metadane podglądu linku i zweryfikować wynik po publikacji. Nakład S. Repo nie musi zmieniać nazwy, ale opis powinien jasno pokazywać, że Notion jest aktualnie wyłączone (`app-modules.config.ts:13`).

## 4. Propozycje rozwoju prezentacji

To propozycje pod cel portfolio, nie stwierdzone awarie produktu. Nakład: S — mała zmiana, M — kilka powiązanych elementów, L — większy zakres; nie są to estymacje terminów.

| ID | Potrzeba i obecny stan | Minimalny zakres | Korzyść i kryterium akceptacji | Nakład / kolejność |
| --- | --- | --- | --- | --- |
| R-01 | Odbiorca chce obejrzeć produkt bez rejestracji i kluczy. Istnieje podgląd `/__habitica-daily-preview`, niewskazany na ekranie logowania ani w README. | Widoczny przycisk „Zobacz demo”; kontrolowane dane dla tablicy, planu dnia i statystyk; jawna informacja o danych demonstracyjnych; możliwość przywrócenia przykładu. | Hipoteza: obniży próg wejścia. Akceptacja: z README w jednym kliknięciu można przejść przez zadanie → Pomodoro → wynik, bez zewnętrznych kont i bez zapisu na prywatne konto autora. | M; po P-01/P-02. Rozwinąć obecny podgląd zamiast tworzyć drugi od zera. |
| R-02 | Rekruter techniczny potrzebuje dowodów samodzielnych decyzji. Są testy i dokumentacja implementacji. | Krótkie case study: powód powstania, własny zakres prac, architektura frontend/API/MongoDB/integracje, 2–3 decyzje z kompromisami, ograniczenia. | Akceptacja: każdy opisany mechanizm ma link do kodu/testu; autor jasno rozdziela swój wkład i użyte biblioteki oraz opisuje sposób weryfikacji pracy wspieranej narzędziami AI, jeśli takie były użyte. | S–M; przed postem. |
| R-03 | LinkedIn potrzebuje szybkiej demonstracji. W repo są zrzuty implementacji i rozpoczęty katalog `docs/portfolio/`. | 3–4 spójne zrzuty na fikcyjnych danych: tablica i edycja, aktywne Pomodoro, wypełnione statystyki, widok mobilny. Film 30–60 s jednego przepływu. | Hipoteza: odbiorca szybciej rozumie produkt. Akceptacja: materiał pokazuje spójny scenariusz i rezultat, nie puste wykresy; wszystkie materiały opisują aktualną wersję. | S–M; po gotowym demo. |
| R-04 | Osoba klonująca frontend potrzebuje odtwarzalnego startu. Dokumentacja testów opisuje prywatny backend i PAT dla CI. | W README jawnie opisać ograniczenie backendu. Dla publicznej części zapewnić lokalny wariant demo bez dostępu do prywatnego repo; pełny stack pozostawić jako osobny wariant. | Akceptacja: osoba bez uprawnień do Twojego GitHub uruchamia udokumentowane demo od czystego klonu. Nie wymaga to upublicznienia backendu. | M; można połączyć z R-01. |
| R-05 | Wejście z telefonu powinno być sprawne. Build ma 1,60 MB initial, statystyki są importowane statycznie w routingu, są dwie biblioteki wykresów w zależnościach. | Najpierw pomiar na buildzie produkcyjnym; potem lazy loading cięższych ekranów i przegląd faktycznych zastosowań bibliotek wykresów. Uporządkować współdzielone style powodujące ostrzeżenia. | Hipoteza wydajnościowa, nie potwierdzone wolne działanie. Akceptacja: porównywalny pomiar przed/po, mniejszy initial bez regresji, build bez obecnych ostrzeżeń, bez podnoszenia budżetów tylko dla zielonego wyniku. | M; po prezentacji, chyba że pomiar ujawni problem wejścia. |
| R-06 | Czytelność kontraktów API dla oceniającego kod. W `AuthService` odpowiedź HTTP jest typowana, ale metody publiczne zwracają `Observable<any>`. | Jawny wspólny typ odpowiedzi logowania/rejestracji; przejrzeć podobne granice API. Dalsze zmiany wykonywać przy konkretnym uzasadnieniu. | Akceptacja: konsumenci otrzymują typowany wynik, check/lint/coverage/build przechodzą. Nie ma podstaw do ogólnego przepisywania architektury. | S; po najważniejszych zmianach portfolio. |

Przykład gotowego materiału wejściowego do demo:

![Podgląd na przykładowych danych z aktywnym Pomodoro](preview-pomodoro.jpg)

## 5. Kwestie do weryfikacji

| Sygnał / hipoteza | Co wiadomo | Brakujący dowód | Następny krok |
| --- | --- | --- | --- |
| Publiczny adres zachowuje się tak samo jak lokalny checkout | Adres i wdrożenia opisano w `docs/deployment.md` | Bieżący stan produkcji, API i OAuth | Krótki smoke test publicznego adresu przed publikacją; nie używać prywatnego konta do publicznego demo |
| Initial może obciążać pierwsze wejście na telefonie | Wynik builda i statyczne importy | Pomiar rzeczywistego ładowania | Pomiar produkcyjnego builda w stałych warunkach i analiza pobieranych chunków |
| Link ma dobry podgląd na LinkedIn | Brak Open Graph w źródłowym `index.html` | Rzeczywisty wynik podglądu i cache platformy | Po dodaniu metadanych sprawdzić udostępniany URL |
| CI widoczne dla odbiorcy potwierdza deklaracje jakości | Sprawdzono konfigurację i lokalne wyniki | Aktualne przebiegi GitHub i reguły gałęzi | Dodać badge dopiero z właściwym publicznym statusem; sprawdzić ograniczenia E2E dla forków opisane w `docs/testing.md` |
| Materiały publiczne są gotowe do pokazania | Eksport `docs/task-from-notion/` jest ignorowany i ma 0 śledzonych plików; log ścieżki nie wskazał commitów | Nie wykonano pełnego skanu wszystkich sekretów i całej historii ani oceny każdego istniejącego obrazu | Przed zmianą widoczności przejrzeć faktycznie publikowane pliki i zrzuty; nie ma podstaw, by twierdzić, że znaleziono wyciek |

## 6. Kolejność działań i propozycja posta

1. **P-02 i R-02:** opisać produkt i Twój wkład. W README pokazać potwierdzone testy oraz konkretny przykład obsługi błędu lub konfliktu zapisu, nie tylko procent pokrycia.
2. **P-01 i R-01/R-04:** poprawić start nowego konta i udostępnić demo bez konfiguracji. Zachować rozdzielenie danych demonstracyjnych i prawdziwych kont.
3. **P-03 i R-03:** ujednolicić nazwę widoczną dla odbiorcy, metadane oraz materiały wizualne. Wyjaśnić aktualny zakres Notion i Habitiki.
4. **R-05/R-06:** wykonać pomiar oraz małe, uzasadnione porządki techniczne. Nie opóźniać publikacji przez nieograniczony refaktoring.
5. Przed publikacją zamknąć luki: smoke test publicznego adresu, mobilny przepływ karty i Pomodoro, aktualny wynik pełnego E2E oraz podgląd udostępnianego linku. Osobno sprawdzić prawdziwe OAuth i integracje, jeżeli mają być reklamowane jako część dostępnego demo.

Konstrukcja posta: **problem → krótki film pokazujący rozwiązanie → własny wkład → jeden trudny problem techniczny i sposób rozwiązania → link do demo i repo**. Przykładowe otwarcie, do dopasowania do rzeczywistej historii autora:

> Rozwijam aplikację do planowania zadań i mierzenia czasu skupienia. Łączy własną tablicę zadań, sesje Pomodoro i integrację z Habitiką. W tym materiale pokazuję przepływ od zadania do zapisanego czasu pracy.

Dalej warto pokazać własną decyzję techniczną, np. ochronę edytowanej treści przy nieudanym zapisie i spóźnionej odpowiedzi API, z linkiem do testu. Jeśli backend jest również Twoim dziełem, jasno dopisać jego zakres. Nie sugerować liczby użytkowników, wpływu na produktywność ani wyników wydajności bez pomiarów.

Raport zawiera rekomendacje, nie wdrożone poprawki. W trakcie audytu dodano wyłącznie ten dokument i dwa zrzuty; nie zmieniano kodu produktu ani danych produkcyjnych.
