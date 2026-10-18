# Audyt aplikacji Task Manager — 18.10.2026

## 1. Najważniejsze wnioski

Aplikacja służy do przeglądania i wykonywania zadań Habitica, wyboru priorytetów, pracy z Pomodoro oraz porównania wyników z celami. Moduł Notion istnieje w kodzie, ale jest wyłączony w konfiguracji interfejsu. Dokumentacja funkcji w `docs/tasks/` i `docs/habitica-extensions.md` była podstawą oceny. Przyjęto, że konto i jego aktywność są prywatne, ponieważ aplikacja ma rejestrację, indywidualne integracje i zasoby Pomodoro przypisane do właściciela. Nie znaleziono osobnych ról administratora ani współdzielonej organizacji.

**Najpierw należy naprawić dwa problemy P1:** kopiowanie `.env` do artefaktu publikacji (A01) oraz publiczną, globalną historię Habitica (A02). To potwierdzone właściwości kodu i lokalnego artefaktu; nie potwierdzono publicznego ujawnienia działającego sekretu ani incydentu na produkcji. Nie stwierdzono podstaw do P0.

Główna ścieżka pracy działała w próbie: logowanie → znalezienie testowego To Do → ukończenie → cofnięcie. Działały też start Pomodoro, pauza, odświeżenie, wznowienie, wcześniejszy koniec i odczyt zapisanych 28 sekund w raporcie zadania. Cele przeszły walidację i zapis bez zmiany dotychczasowych wartości. Nowy moduł skupienia ma wyraźnie lepszą ochronę izolacji, ponowień i błędów niż starszy moduł historii.

Dalsze naprawy dotyczą wiarygodności historii i metryk, rejestracji, odzyskiwania dostępu, dostępności klawiaturowej oraz konfiguracji integracji. Propozycje rozwoju opisano osobno w sekcji 4; nie są wdrożonymi zmianami.

## 2. Zakres i pokrycie

### Środowisko i źródła

- Data: **18 października 2026**, Europe/Warsaw.
- FE: Angular 21, commit `901042bfaadb69346ca164577e2d36568a9ca2f4`, [repozytorium](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend>).
- BE: Express 4, Mongoose, commit `c36992badf3dd66934ea4b010298714acc841433`, [repozytorium](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion>).
- Lokalny frontend `http://localhost:4200`, lokalne API `http://localhost:3000` były już uruchomione; wykorzystano te procesy. Backend korzysta z integracji zewnętrznych; lokalny adres nie dowodzi odizolowania danych.
- Role: anonimowy odwiedzający; zalogowany użytkownik wskazanego przez właściciela konta testowego. Danych logowania nie zapisano w raporcie.
- Przegląd UI: przeglądarka wbudowana, odczyt drzewa dostępności, kliknięcia, wpisywanie, klawiatura, przeładowanie i zrzuty. Zrzuty mają szerokość 413–428 px. Szerokiego viewportu nie przetestowano osobno.
- Kod: routing, wszystkie odkryte strony, główny układ i nawigacja, współdzielone listy i podgląd Notion, usługi FE, zamontowane routery API, kontrolery, modele, integracje, zegar i agregacje skupienia, konfiguracja uruchomienia, istniejące testy.
- Nie zmieniono kodu produktu. Początkowo FE był czysty; BE zawierał nieśledzony `.DS_Store`, którego nie ruszano. Dodano tylko raport i jego dowody.

### Macierz obszar × rola × stan

| Obszar / ścieżka | Rola | Stany / warianty | Status i metoda | Dowód / ograniczenie |
| --- | --- | --- | --- | --- |
| `/`, `/auth/login` | anonimowy, testowy użytkownik | brak sesji, formularz, logowanie, wylogowanie | **sprawdzone w działaniu i kodzie** | Przekierowanie do logowania; poprawne logowanie do To Do; wylogowanie. Nie wykonywano serii błędnych logowań ani prób obciążenia. |
| Rejestracja wewnątrz `/auth/login` | anonimowy | puste pola, różne hasła, zmiana trybu | **częściowo**: UI i kod | Bez wysłania formularza, akceptacji regulaminu ani utworzenia konta; A05–A07. |
| `/forgot-password`, `/terms`, fallback `**` | anonimowy | bezpośredni adres, link odzyskiwania | **sprawdzone w działaniu i kodzie** | Oba adresy kończą na logowaniu; A06. |
| `/dashboard` | testowy użytkownik | dane, cele, aktywność, ładowanie skupienia | **sprawdzone w działaniu i kodzie** | Liczniki i odczyt zapisanej pracy; błędy źródeł oraz granice tygodnia oceniono w kodzie/testach, nie przez awarię prawdziwych usług. |
| `/habitica-tasks`, To Do | testowy użytkownik | lista, wyszukiwanie, brak wyników, ukończenie, cofnięcie, ponowne wejście | **sprawdzone w działaniu i kodzie** | Operacje wyłącznie na rekordzie „testowe zadanie”; trudność i przypięcia prawdziwych rekordów nie były zmieniane. |
| `/habitica-tasks`, Daily | testowy użytkownik | lista bieżącego dnia, ładowanie, przejście do Dzisiaj | **częściowo**: UI, kod, testy | Odczyt; nie wykonywano ani nie cofano prawdziwych Daily, bo nie wskazano testowego Daily. |
| `/habitica-tasks`, Dzisiaj | testowy użytkownik | brak przypięć, Daily, brak terminowych i zaległych To Do | **sprawdzone w działaniu i kodzie** | Przejście strzałką klawiatury; puste sekcje dają instrukcje. Dodatkowe kombinacje danych w testach i podglądzie. |
| `/__habitica-daily-preview` | anonimowy, dane demonstracyjne | To Do, Daily otwarte i wykonane, poza harmonogramem, nieznany harmonogram, grupa | **sprawdzone w działaniu i kodzie** | Zakres Wszystkie ujawnia poprawnie opisane i zablokowane rekordy. To podgląd ze stubami usług, nie dowód integracji. |
| Wspólny panel Pomodoro | testowy użytkownik | start, pauza, reload, wznowienie, wcześniejszy koniec | **sprawdzone w działaniu i kodzie** | Jedna nowa faza pracy, 28 s; pauza odzyskana po reloadzie. Przerwy, anulowanie, utracone odpowiedzi i konflikty: kod oraz istniejące testy. |
| `/statistics`, raport tygodnia | testowy użytkownik | bieżący tydzień, poprzedni pusty tydzień, wynik i tabela | **sprawdzone w działaniu i kodzie** | Poprawne daty poniedziałek–niedziela, pusty stan, nawigacja i alternatywa tekstowa wykresu. |
| `/statistics?taskId=…&taskType=todo` | testowy użytkownik | wejście z listy, zapis sesji, powrót do raportu | **sprawdzone w działaniu i kodzie** | Nazwa testowego zadania, 28 s w tygodniu i łącznie, jedna sesja. Więcej stron historii i obce kursory: testy BE/FE, nie duży zbiór w UI. |
| `/habitica-stats` | testowy użytkownik | liczniki, kalendarz i nawigacja miesięcy | **częściowo**: ekran i kod | Ekran otwarto, odczytano kalendarz. Reguły agregacji, cofnięcia i błąd sieci przejrzano w kodzie; bez zmiany historycznych danych. |
| `/settings`, cele | testowy użytkownik | odczyt, wartość 0, zapis, reload | **sprawdzone w działaniu i kodzie** | 0 blokuje zapis; przywrócone wartości zapisane i odczytane po reloadzie. |
| `/settings`, integracja Habitica | testowy użytkownik | istniejąca integracja, pusty formularz, etykiety | **częściowo**: UI i kod | Nie wymieniano kluczy ani identyfikatora; A07, A11. |
| `/tasks`, Notion; podgląd zadania i tabele | zwykły użytkownik | moduł wyłączony, filtry, dialog | **sprawdzone w kodzie** | Flaga `notion.enabled=false`; nie włączano modułu. Stare komponenty list Notion/dashboardu przejrzane jako kod pomocniczy, nie dodatkowe aktywne ekrany. |
| API `/api/login`, `/api/register` | anonimowy | poprawne logowanie; nieprawidłowy typ hasła | **częściowo** | Logowanie z UI; wadliwy typ badano osobno z atrapą bazy, bez żądania do działającego serwera; A04. |
| API `/api/habitica/tasks`, `/daily`, operacje zadań | testowy użytkownik | listy, walidacja ID, typy, wykonanie i cofnięcie | **częściowo** | Prawdziwe To Do end-to-end; Daily i błędy w testach z atrapą Habitica. |
| API `/api/habitica/history` | anonimowy i konta | brak tokenu, własność rekordów, limit | **sprawdzone w kodzie i izolowanej próbie handlera** | Atrapa bazy: brak tokenu → status 200, brak filtra właściciela. Nie pobierano anonimowo prawdziwych danych. |
| API `/api/habitica/webhook` | zewnętrzny nadawca | autentyczność, zapis, błąd, ponowienie | **sprawdzone w kodzie** | Nie wysyłano webhooków do lokalnej ani zewnętrznej bazy; A02–A03. |
| API `/api/user/goals`, `/habitica-preferences`, `/habitica` | użytkownik | własność, walidacja, patch | **częściowo** | Cele end-to-end; preferencje i izolacja w testach; kluczy nie zmieniano. |
| API `/api/focus`, `/:id/action`, `/summary`, `/week`, `/task` | użytkownik | cykl pracy, właściciel, konflikty, DST, strony | **częściowo** | Jeden cykl UI–API–zapis–raport; reszta w 48 testach BE i testach FE. Realnych dwóch urządzeń nie użyto. |
| API `/api/tasks`, `/api/tasks/stats` | dowolne zalogowane konto | dostęp do Notion, daty, skala | **sprawdzone w kodzie** | API nadal zamontowane mimo wyłączonego modułu FE; model dostępu i wielostronicowe dane wymagają V2. |
| `routes/settings.routes.ts` | brak aktywnej roli | starszy router ustawień | **sprawdzone w kodzie** | Router nie jest zamontowany w `api/index.ts`; jego szyfrowanie nie chroni aktywnego `/api/user/habitica`. |
| Build, testy i uruchomienie | deweloper | produkcja, jednostkowe, TypeScript | **sprawdzone narzędziowo** | Wyniki poniżej. Nie wdrażano zmian ani nie restartowano istniejących usług. |

Próbkowano typy ekranów i reprezentatywne dane, nie wszystkie zadania i dni. Pełne ręczne ścieżki: To Do wykonanie/cofnięcie; Pomodoro z przerwaniem przez reload i zapisem do szczegółów zadania; cele od walidacji do ponownego odczytu. Nie dokończono rejestracji, odzyskiwania hasła (brak implementacji), konfiguracji nowej integracji, operacji Daily ani Notion.

### Kontrole i dowody

| Kontrola | Wynik | Interpretacja |
| --- | --- | --- |
| `npm run build -- --configuration production --output-path /tmp/task-manager-audit-build` | **PASS** | 1,12 MB initial / ok. 271,47 kB szacowanego transferu. Ostrzeżenia budżetów SCSS: table, habitica-stats, dashboard. Rozmiar sam w sobie nie jest zgłoszoną usterką wydajności. |
| Inspekcja artefaktu produkcyjnego | **FAIL ochrony publikacji** | `.env` jest identyczną kopią źródła; artefakt zawiera 62 pliki `.ts`. Treści sekretów nie skopiowano do raportu. |
| `npm test -- --watch=false --browsers=ChromeHeadless` | **76 PASS / 1 FAIL z 77** | Nie przechodzi `AppComponent should render title`; A13. |
| Izolowany ponowny test `app.component.spec.ts`, reporter dots | **2 PASS / 1 FAIL** | Potwierdza starą asercję „Hello, task-manager-notion-frontend”, a nie nową awarię ścieżki produktu. |
| BE: `node --import tsx --test services/*.test.ts routes/*.test.ts` | **48/48 PASS** | Baza i Habitica zastępowane kontrolowanymi implementacjami. Testy obejmują właściciela, konflikty, ponowienia, DST i agregacje. |
| BE: `npx tsc --noEmit` | **PASS** | W zakresie bieżącego `tsconfig.json`; nie jest to test produkcyjnego uruchomienia. |
| Izolowane próby handlerów historii i logowania | **Potwierdzają A02 i A04** | Brak połączenia z bazą, brak zapisów i brak ruchu do Habitica; szczegóły w dowodach. |

Pierwsze uruchomienia Angulara w sandboxie zakończyły się kodem 134, a jeden test BE nie mógł otworzyć lokalnego portu (`EPERM`). Kontrole powtórzono poza sandboxem. Powyższe wyniki pochodzą z wykonanych powtórek; ograniczeń sandboxa nie zaliczono jako błędów aplikacji.

Zrzuty: [zapis czasu zadania](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/docs/audits/2026-10-18/evidence/focus-task-mobile.jpg>), [ustawienia](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/docs/audits/2026-10-18/evidence/settings-goals-mobile.jpg>), [rejestracja](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/docs/audits/2026-10-18/evidence/registration-mismatch.jpg>), [Daily — demonstracja](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/docs/audits/2026-10-18/evidence/daily-preview-mobile.jpg>). [Dziennik weryfikacji](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/docs/audits/2026-10-18/evidence/verification.md>).

### Ograniczenia i ślad zmian danych

- Jedno konto testowe; brak drugiego konta i osobnego, odizolowanego MongoDB do prób migracji. Izolację historii potwierdzono kodem i atrapą, nie odczytem cudzych rekordów.
- Nie zbadano publicznego wdrożenia, ważności tokenu w `.env`, ustawień hostingu, kopii zapasowych ani zabezpieczeń infrastruktury.
- Nie wykonano ataków, testów obciążenia, skanowania zależności ani testu czytnikiem ekranu. Nie deklaruje się zgodności z WCAG. Testy klawiatury objęły wybrane formularze, toolbar i przejście Daily → Dzisiaj; semantykę reszty oceniono w kodzie/AX.
- Nie odtwarzano ręcznie awarii zewnętrznych usług, zmiany dnia Habitiki, północy/DST ani równoległej pracy dwóch urządzeń; część tych stanów obejmują testy.
- Wskazane testowe To Do wykonano i cofnięto; końcowy stan: **otwarte**, trudność bez zmiany. Cele zapisano z ich wcześniejszymi wartościami. Pozostałe zadania i klucze integracji nie były zmieniane.
- Dodano **jedną zakończoną fazę pracy 28 s** do testowego zadania; pozostaje w historii skupienia jako wynik próby. Nie usuwano zapisów. Konto wylogowano.

## 3. Problemy do naprawy

Nakład: **S** — ograniczona zmiana jednego obszaru; **M** — kilka warstw i testy integracji; **L** — zmiana modelu/migracja albo szerszy przepływ. To orientacyjne klasy bez deklaracji terminów.

| ID | Problem | Obszar | Priorytet | Dowód | Nakład |
| --- | --- | --- | --- | --- | --- |
| A01 | `.env` i źródła trafiają do publikowanego artefaktu | technika / dane | **P1** | build + porównanie plików | S, ewentualna rotacja zależna od ważności |
| A02 | Historia Habitica jest publiczna i nie ma właściciela | technika / funkcje / dane | **P1** | kod + izolowany handler | L |
| A03 | Webhook nie potwierdza nadawcy i nie chroni jakości zapisu | technika / dane | P2 | kod | M |
| A04 | API logowania/rejestracji nie waliduje typów i reguł danych | technika / niezawodność | P2 | kod + izolowana próba | M |
| A05 | Rejestracja ignoruje zgodność haseł i myli zgodę z zapamiętaniem sesji | UX / funkcje | P2 | UI + kod | S |
| A06 | Odzyskanie hasła i regulamin prowadzą do logowania | funkcje / UX | P2 | odtworzone w UI + routing | M |
| A07 | Podstawowe akcje i pola mają braki dostępności | UX / technika | P2 | klawiatura + AX + kod | S/M |
| A08 | Cache historii nie wygasa ani nie zmienia się z kontem | funkcje / dane | P2 | kod | M |
| A09 | Cel „w tym tygodniu” jest liczony z ruchomych 7 dni i 50 wpisów | funkcje / poprawność | P2 | kod | M |
| A10 | Kalendarz Daily myli zdarzenia ze stanem ukończenia | funkcje / poprawność | P2 | kod | M |
| A11 | Zapis dowolnych danych integracji może zastąpić działające połączenie | funkcje / UX | P2 | kod; odczyt UI | M |
| A12 | Statystyki Habitica nie mają kontrolowanego błędu i ponowienia | UX / niezawodność | P2 | kod | S/M |
| A13 | Pozostawiony test startowego ekranu blokuje zielony wynik testów | technika | P3 | testy 76/77 i próba izolowana | S |

### A01 — Plik `.env` w artefakcie produkcyjnym

**Kontekst i dowód — odtworzone narzędziowo, potwierdzone w kodzie.** [angular.json:26](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/angular.json:26>) ustawia assets na `glob: "**/*", input: "src"`. Build produkcyjny kopiuje `src/.env` do `browser/.env`, a także źródła i testy. Porównanie SHA-256 potwierdziło identyczność kopii bez ujawnienia zawartości. Plik źródłowy zawiera wpis nazwany jak token dostępu do hostingu. Nie badano jego ważności.

**Oczekiwane zachowanie / wpływ.** Artefakt przeznaczony do udostępnienia w przeglądarce powinien zawierać wyłącznie jawne zasoby. Publikacja całego katalogu może udostępnić poufną konfigurację. **P1** wynika z ryzyka dostępu; brak dowodu aktywnego incydentu.

**Rekomendacja.** Ograniczyć assets do jawnego katalogu zasobów, wykluczyć `.env` i źródła, usunąć poufną konfigurację z obszaru frontendowego. Sprawdzić już wdrożony artefakt i, jeśli wartość jest działającym sekretem, unieważnić ją i zastąpić po usunięciu przyczyny.

**Akceptacja.** Czysty produkcyjny build nie zawiera `.env`, plików serwera ani źródeł/speców kopiowanych jako assets; logo i pozostałe jawne zasoby nadal działają. Kontrola publikacji odrzuca fixture `.env` z testowym znacznikiem. **Nakład S**, dodatkowe czynności przy hostingu zależne od wyniku sprawdzenia.

### A02 — Brak autoryzacji i izolacji historii

**Kontekst i dowód — potwierdzone w kodzie; odtworzone w izolowanym handlerze z atrapą.** [GET /history:197](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/routes/habitica.routes.ts:197>) nie ma `authenticateToken`. [api/index.ts:44](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/api/index.ts:44>) montuje router bez nadrzędnej ochrony. [getStoredTaskEvents:226](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/services/habitica.ts:226>) pobiera rekordy bez właściciela, a [TaskEvent:21](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/models/TaskEvent.ts:21>) nie przechowuje identyfikatora konta. Izolowana próba bez tokenu zwróciła 200 i fixture; zapytanie nie zawierało właściciela. Kolektor webhooka akceptuje tylko pojedynczy `HABITICA_USER_ID` ze środowiska ([linia 173](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/routes/habitica.routes.ts:173>)), niezależnie od konfiguracji zalogowanych kont.

**Oczekiwane zachowanie / wpływ.** Osobiste zadania i aktywność powinny być dostępne wyłącznie właścicielowi. Obecnie klient może odczytać globalną historię, a drugie konto nie uzyska poprawnie odseparowanej własnej historii. **P1**: poważne ryzyko niedozwolonego odczytu i mieszania danych; nie badano wykorzystania na produkcji.

**Rekomendacja.** Wymagać uwierzytelnienia, przypisać zdarzenia do właściciela i mapować integrację webhooka na konto. Zapytania i indeksy muszą uwzględniać właściciela. Zaplanować bezpieczne przypisanie lub odseparowanie starych wpisów — nie przypisywać ich automatycznie wszystkim kontom.

**Akceptacja.** Brak tokenu daje 401 przed odczytem bazy. Dwa konta widzą tylko własne fixture, również przy filtrach i stronicowaniu. Stare wpisy bez potwierdzonego właściciela nie są udostępniane przypadkowemu kontu. **Nakład L**, zależny od możliwości ustalenia pochodzenia istniejących danych; FE cache wymaga także A08.

### A03 — Nieweryfikowany webhook, powtórzenia i pozorny sukces zapisu

**Dowód — potwierdzone w kodzie.** [Webhook:149](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/routes/habitica.routes.ts:149>) ufa identyfikatorowi przesłanemu w body; nie ma weryfikacji sekretu/podpisu ani innego dowodu nadawcy. Schemat dopuszcza dowolne `direction`/typ zadania, a każde powtórzenie tworzy nowy dokument. Błąd zapisu jest przechwytywany, po czym zwracany jest sukces 200 ([linia 189](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/routes/habitica.routes.ts:189>)); [saveTaskEvent:207](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/services/habitica.ts:207>) nie ma deduplikacji. Nie wysyłano próbnych webhooków.

**Wpływ / priorytet.** Zdarzenia mogą być podrobione, zdublowane lub nie zostać zapisane mimo odpowiedzi o sukcesie. Dotyczy historii i wyników opartych na niej, nie stanowi dowodu zmiany zadań w Habitica. **P2**: istotne ryzyko integralności, bez potwierdzonego incydentu.

**Rekomendacja.** Dobrać do możliwości dostawcy weryfikację nadawcy, przypisać konto po zaufanej konfiguracji, ograniczyć wartości domenowe i dodać idempotencję według potwierdzonej tożsamości zdarzenia. Ustalić obsługę niedostępności bazy i ponowień zgodnie z kontraktem dostawcy, zamiast bezwarunkowego sukcesu.

**Akceptacja.** Nieautentyczny nadawca nie zapisuje rekordu; dwa identyczne zdarzenia dają jeden wpis; nieprawidłowy kierunek jest odrzucony; awaria zapisu nie jest raportowana jako potwierdzony zapis. **Nakład M**, zależy od kontraktu webhooków; A02 jest warunkiem poprawnej własności.

### A04 — Niepełna walidacja API uwierzytelniania

**Dowód — potwierdzone w kodzie i izolowanej próbie.** [login:8](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/controllers/auth.controllers.ts:8>) i [register:36](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/controllers/auth.controllers.ts:36>) sprawdzają tylko truthiness emaila i hasła. Rzutowanie TypeScript nie sprawdza danych JSON. Brak walidacji stringów, emaila i minimum długości stosowanego przez FE. `login` nie ma ochrony przed odrzuceniem asynchronicznej operacji; router przekazuje go bez wrappera. Wywołanie z atrapą użytkownika i hasłem typu obiekt odrzuciło Promise bez wysłania odpowiedzi. Nie sprawdzano w ten sposób działającego API.

**Wpływ / priorytet.** Wadliwe dane mogą kończyć się niekontrolowanym błędem zamiast 400. API rejestracji dopuszcza też krótsze hasło niż formularz logowania, przez co tak założone konto nie przejdzie walidacji FE. Awaria procesu zależy od środowiska i nie została odtworzona. **P2**: niespójny kontrakt i brak kontrolowanej odpowiedzi.

**Rekomendacja.** Wspólny jawny schemat danych dla logowania/rejestracji, uzgodnione reguły oraz kontrolowana obsługa odrzuceń operacji bazy i bcrypt. Nie dodawać do zapytań obiektów dostarczonych zamiast stringa.

**Akceptacja.** Obiekt, tablica, pusty string i błędny email dają 400; reguły długości FE/BE są zgodne; wyjątek bazy zwraca kontrolowany błąd, a kolejne poprawne żądanie nadal działa. **Nakład M**, obejmuje test rzeczywistego routera z atrapą bazy.

### A05 — Niezgodne hasła i niejawne zapamiętanie rejestracji

**Dowód — UI i kod.** Wpisanie dwóch różnych, wystarczająco długich haseł i opuszczenie pola nie wyświetla błędu ([zrzut](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/docs/audits/2026-10-18/evidence/registration-mismatch.jpg>)). [FormGroup:28](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/registration/registration.component.ts:28>) nie ma walidatora zgodności, mimo warunku `errors['matching']` w HTML. [onSubmit:51](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/registration/registration.component.ts:51>) przekazuje `acceptTerms` jako trzeci argument `register`, który w [AuthService:45](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/services/auth.service.ts:45>) oznacza `rememberMe`; true wybiera localStorage ([linia 62](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/services/auth.service.ts:62>)). Nie akceptowano regulaminu ani nie wysyłano rejestracji.

**Wpływ / priorytet.** Literówka w potwierdzeniu nie zatrzyma utworzenia konta; obowiązkowa zgoda jednocześnie wymusza trwałe zapamiętanie sesji bez odrębnego wyboru. **P2**: mylące zachowanie formularza i decyzji o sesji.

**Rekomendacja.** Dodać walidację zgodności na grupie i informację przy polu, a zgodę oraz przechowywanie sesji rozdzielić w kontrakcie i UI.

**Akceptacja.** Różne hasła blokują wysłanie i dają komunikat; jednakowe usuwają błąd. Zgoda nie steruje storage; bez jawnego „zapamiętaj” nowa sesja nie trafia do localStorage. **Nakład S**, zależny od A06 dla dostępności treści zgody.

### A06 — Ślepe ścieżki odzyskiwania hasła i treści regulaminu

**Dowód — odtworzone w działaniu i potwierdzone w kodzie.** Kliknięcie „Zapomniałeś hasła?” prowadzi z powrotem na logowanie. Wejście `/terms` także kończy na `/auth/login`. Linki istnieją w [login HTML:65](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/login/login.component.html:65>) i [rejestracja HTML:82](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/registration/registration.component.html:82>), ale [routing:32](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/app.routes.ts:32>) nie ma takich ekranów; działa fallback. W przeszukanych routerach BE nie znaleziono przepływu resetu. Polityka prywatności jest tekstem bez odnośnika.

**Wpływ / priorytet.** Osoba bez hasła nie może odzyskać dostępu tą ścieżką, a rejestrująca się nie może przeczytać wskazanych treści. **P2**: istotna przeszkoda; działający użytkownik może nadal korzystać z logowania. To ocena procesu, nie opinia prawna.

**Rekomendacja.** Udostępnić rzeczywistą ścieżkę odzyskania dostępu lub jawny, działający kanał pomocy; opublikować docelowe treści i poprawić linki. Nie maskować brakujących stron przekierowaniem do głównego modułu.

**Akceptacja.** Oba linki prowadzą do opisanych funkcji/treści bez wymagania zalogowania; wybrany proces odzyskania kończy się możliwością ponownego logowania i obsługuje niepoprawny/wygasły token. Wysyłanie wiadomości nie było częścią audytu. **Nakład M**, zależy od wybranego mechanizmu odzyskiwania i gotowych treści.

### A07 — Dostępność podstawowych akcji i etykiet

**Dowód — klawiatura, AX i kod.** [Toolbar:2](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/components/toolbar/toolbar.component.html:2>) opisuje otwieranie menu jako „Save”, a „Wyloguj” jest klikanym `span` bez roli i fokusu. Przejście Tab z przycisku menu pomija wylogowanie i trafia do panelu Pomodoro. [Przełącznik rejestracji:78](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/login/login.component.html:78>) oraz powrót do logowania to kotwice bez `href` i obsługi klawiatury. [Ustawienia:14](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/settings/settings.component.html:14>) mają niezwiązane etykiety pól integracji; AX pokazuje dwa nienazwane pola. Strzałki kalendarza to same znaki ‹/› bez pełnej nazwy. W kodzie wyłączonego Notion wiersz tabeli jest focusowalny, ale ma wyłącznie `(click)`.

**Wpływ / priorytet.** Klawiaturą trudno lub nie da się wykonać podstawowych działań, a odbiorca informacji dostępności otrzymuje mylne lub brakujące nazwy. **P2**: dotyczy wejścia, wyjścia i konfiguracji. Nie wykonano testu czytnikiem ekranu ani pełnej oceny norm.

**Rekomendacja.** Użyć przycisków/linków z właściwą semantyką, nazw menu i kalendarza oraz powiązanych `label`/`id`. Przy włączaniu Notion zapewnić aktywację wiersza klawiaturą albo osobny link.

**Akceptacja.** Bez myszy można przejść logowanie ↔ rejestracja, otworzyć menu i wylogować się; fokus jest widoczny. AX zawiera nazwę „Otwórz menu”, przycisk „Wyloguj”, nazwy pól integracji i kierunki zmiany miesiąca. **Nakład S/M**, przegląd wspólnych komponentów.

### A08 — Historia pozostaje w cache po zmianie konta i po nowej aktywności

**Dowód — potwierdzone w kodzie.** [HabiticaHistoryService:30](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/services/habitica-history.service.ts:30>) zapisuje `shareReplay` w mapie według filtrów/limitu. Klucz nie obejmuje konta; nie ma czyszczenia po authChanges, TTL ani odświeżenia. Dashboard pobiera historię jednorazowo ([linia 182](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/dashboard/dashboard.component.ts:182>)); odświeżanie innych zasobów nie obejmuje historii. Nie wykonywano przełączenia dwóch prawdziwych kont.

**Wpływ / priorytet.** Ponowne wejście pokazuje stary wynik; po naprawie A02 zmiana konta nadal może pokazać poprzednie dane FE. **P2**: nieaktualna aktywność i ryzyko pomylenia kontekstu; backendowy brak ochrony ma osobny wyższy priorytet A02.

**Rekomendacja.** Powiązać odczyty z kontem, czyścić dane przy wylogowaniu/przełączeniu, anulować stare odpowiedzi i zapewnić odświeżenie po zdarzeniu lub jawnej akcji użytkownika.

**Akceptacja.** Konto B nie otrzymuje z cache odpowiedzi A; opóźniona odpowiedź A nie zmienia B; po dodaniu fixture zdarzenia odświeżenie pokazuje aktualny wynik bez przeładowania aplikacji. **Nakład M**, razem z A02.

### A09 — „Active days this week” ma inny okres i niepełne źródło

**Dowód — potwierdzone w kodzie.** [activeDaysThisWeek:369](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/dashboard/dashboard.component.ts:369>) bierze dziś i sześć poprzednich dni. [Etykieta:415](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/dashboard/dashboard.component.ts:415>) mówi „this week”, a źródło zawiera tylko 50 ostatnich zdarzeń. To limit rekordów, nie pełny odczyt tygodnia. Podobnie kalendarz pobiera 365 rekordów, nie 365 dni. `/history` nie przyjmuje zakresu dat ani kursora. Kod metryk korzysta z dat lokalnych przeglądarki, a trend w [statistics:234](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/statistics-page/statistics-page.component.ts:234>) obcina datę UTC; raport skupienia jawnie używa Europe/Warsaw.

**Wpływ / priorytet.** W poniedziałek wynik może uwzględnić poprzedni tydzień; przy wielu zdarzeniach jednego dnia inne aktywne dni wypadną z próbki. Brak zapisu może wyglądać jak brak aktywności. **P2**: błędna ocena realizacji celu; zależy od rozkładu danych.

**Rekomendacja.** Uzgodnić okres i strefę, liczyć pełną agregację po stronie API; albo zmienić etykietę na rzeczywiste „ostatnie 7 dni”, nadal bez obcinania przez limit rekordów. Pokazywać zakres dostępnych danych kalendarza.

**Akceptacja.** Poniedziałek nie liczy niedzieli poprzedniego tygodnia przy definicji tygodniowej; ponad 50 wpisów jednego dnia nie ukrywa pozostałych dni; zdarzenie przy północy jest przypisane konsekwentnie do uzgodnionej strefy we wszystkich raportach. **Nakład M**, zależny od A02–A03 i decyzji definicyjnej.

### A10 — Kalendarz Daily nie odtwarza ukończenia po cofnięciu

**Dowód — potwierdzone w kodzie.** [completedDailyHistory:100](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/habitica-stats/habitica-stats.component.ts:100>) zachowuje tylko `direction === 'up'`. Późniejsze `down` nie usuwa wykonania. [dailyHistoryByDate:112](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/habitica-stats/habitica-stats.component.ts:112>) usuwa duplikaty według tekstu, więc dwa różne zadania o tej samej nazwie stają się jednym. Wykres pod nagłówkiem „Ukończone” zlicza wszystkie kierunki ([linia 46](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/habitica-stats/habitica-stats.component.ts:46>)). Nie modyfikowano realnej historii do tej próby.

**Wpływ / priorytet.** Kalendarz może potwierdzać wykonanie po jego cofnięciu i zaniżać liczbę różnych Daily; wykres miesza akcje z ukończeniami. **P2**: istotnie mylący wynik z obejściem w źródłowej aplikacji.

**Rekomendacja.** Uzgodnić, czy ekran przedstawia zdarzenia, czy stan ukończenia; nazwać go odpowiednio. Dla stanu agregować uporządkowane zdarzenia według właściciela, ID zadania i dnia, uwzględniając cofnięcia; nie używać nazwy jako klucza tożsamości.

**Akceptacja.** Fixture `up → down` daje brak ukończenia, `up → down → up` jedno ukończenie, a dwa ID o tej samej nazwie pozostają dwoma zadaniami. Wykres jasno rozróżnia akcje i ukończenia. **Nakład M**, po uporządkowaniu źródła A02–A03 i zakresu A09.

### A11 — Błędne dane integracji zastępują poprzednie ustawienia

**Dowód — potwierdzone w kodzie, częściowo w UI.** [Settings:35](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/settings/settings.component.ts:35>) sprawdza wyłącznie niezerową długość obu pól. [updateHabiticaSettings:13](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/controllers/user.controller.ts:13>) akceptuje dane bez walidacji formatu i próby połączenia, zapisuje je i zwraca sukces. Na działającym, skonfigurowanym koncie formularz był pusty i bez statusu połączenia; nie nadpisywano kluczy. Nie znaleziono aktywnego odczytu stanu integracji w UserService/routerze użytkownika.

**Wpływ / priorytet.** Literówka lub same spacje mogą zastąpić działającą konfigurację, a potwierdzenie zapisu nie informuje o utracie połączenia. **P2**: realny skutek wynika z przepływu kodu, ale nie był wywoływany na danych użytkownika.

**Rekomendacja.** Walidować typ/format, przetestować nowe dane przed zastąpieniem starych, pokazać status integracji bez zwracania sekretu. Maskować wpisywaną wartość klucza z jawną opcją pokazania, jeśli potrzebna.

**Akceptacja.** Nieprawidłowe/odrzucone dane dają zrozumiały błąd i zachowują poprzednią działającą konfigurację. Ustawienia rozróżniają brak integracji, poprawne połączenie i błąd; odczyt nie zwraca klucza API. **Nakład M**, wymaga kontrolowanych danych testowej integracji.

### A12 — Brak kontrolowanej awarii na stronie statystyk Habitica

**Dowód — potwierdzone w kodzie.** [history:27](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/habitica-stats/habitica-stats.component.ts:27>) tworzy signal z HTTP bez obsługi błędu. [statsResource:176](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/pages/habitica-stats/habitica-stats.component.ts:176>) jest odczytywany przez `.value()` bez wykorzystania `.error()`/`.isLoading()`. Szablon nie ma komunikatu błędu ani ponowienia tych źródeł i początkowo pokazuje puste liczniki oraz „No daily”. Inne strony mają część tych mechanizmów. Awarii sieci nie wymuszano na działającej integracji.

**Wpływ / priorytet.** Brak kontrolowanej ścieżki od awarii do ponownego odczytu; użytkownik może interpretować brak danych jako brak wykonanych zadań. **P2**: istotne utrudnienie podczas błędu usługi; dokładny wygląd po błędzie wymaga próby integracyjnej.

**Rekomendacja.** Jawne stany loading/error/empty/success osobno dla historii i podsumowania; przycisk ponowienia, brak prezentacji nieznanych wyników jako zera.

**Akceptacja.** Symulowane 401, 500 i błąd sieci dają komunikat z następnym krokiem, nie pusty kalendarz sugerujący kompletny odczyt; ponowienie po odzyskaniu sieci przywraca dane. **Nakład S/M**.

### A13 — Czerwony test pozostały po szablonie Angulara

**Dowód — odtworzone w testach.** [app.component.spec.ts:22](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend/src/app/app.component.spec.ts:22>) oczekuje `Hello, task-manager-notion-frontend` w `h1`; aktualny komponent jest hostem routingu. Wynik całego zestawu: 76/77; izolowany zestaw: 2/3, ten sam błąd.

**Wpływ / priorytet.** Bazowy zestaw testów nie daje zielonego wyniku, utrudniając rozpoznanie nowych regresji. **P3**: nie blokuje sprawdzonej ścieżki użytkownika.

**Rekomendacja.** Usunąć nieaktualną asercję startowego szablonu i zapewnić istotny test wejścia/routingu aplikacji zgodny z jej aktualnym zadaniem.

**Akceptacja.** Pełne `npm test -- --watch=false --browsers=ChromeHeadless` kończy się sukcesem bez wyciszenia testów funkcjonalnych; zmiana testu nie maskuje błędnej ochrony tras. **Nakład S**.

## 4. Propozycje rozwoju

Poniższe pomysły wymagają walidacji wartości; nie są awariami ani potwierdzonymi wymaganiami. Nie proponuje się automatycznie pełnego CRUD dla Daily, checklist ani synchronizacji Notion — dokumentacja świadomie wyłącza część tych funkcji.

| ID | Potrzeba i odbiorca | Co już jest / gdzie sprawdzono | Minimalny zakres i akceptacja | Korzyść / weryfikacja | Nakład / zależności | Kolejność |
| --- | --- | --- | --- | --- | --- | --- |
| R01 | Nowy użytkownik chce zacząć pracę bez szukania przyczyny pustej listy | Domyślne wejście w zadania; ustawienia mają pola integracji, ale brak kroków pierwszego uruchomienia. Sprawdzono routing, ustawienia i błędy listy. | Krótki stan „Połącz Habitica” z linkiem do ustawień i instrukcją znalezienia danych. **Akceptacja:** konto bez integracji rozpoznaje kolejny krok, po poprawnym połączeniu wraca do zadań bez ręcznego szukania menu. | Hipoteza skrócenia pierwszego uruchomienia; zweryfikować próbą z kilkoma nowymi odbiorcami. | S/M, po A11; nie dublować walidacji klucza. | 1 |
| R02 | Użytkownik porównuje zadanie z raportem i wraca do pracy | Są deep linki czasu, zapisane preferencje filtrów i powrót do raportu tygodnia; wyszukiwanie pozostaje lokalne. Obejście: Wstecz i ponowienie wyszukiwania. | Powrót z raportu zadania do listy z kontekstem bieżącej karty: typ, wyszukiwany tekst, scroll. **Akceptacja:** lista → raport → powrót odtwarza widok bez zapisywania wyszukiwania na koncie. | Hipoteza mniejszego tarcia przy częstych przejściach; sprawdzić obserwacją kilku takich zadań. | S/M, routing i stan lokalny; bez zmiany założeń o zapisie wyszukiwania. | 2 |
| R03 | Osoba robiąca tygodniowy przegląd chce zachować wynik poza aplikacją | Jest pełny raport skupienia, tabela i historia stron; w sprawdzonych kontrolkach skupienia brak eksportu. Nie oceniano wszystkich możliwości eksportu wykresów innych modułów. | Pobranie CSV raportu tygodnia z datami, strefą i sekundami, bez sekretów. **Akceptacja:** suma eksportu odpowiada pełnemu raportowi niezależnie od paginacji historii sesji. | Hipoteza wartości dla własnych podsumowań; najpierw potwierdzić potrzebę z odbiorcą, bo obecny raport może wystarczać. | S/M; istniejące agregacje skupienia, decyzja o kolumnach. | 3 |

## 5. Kwestie do weryfikacji

| Sygnał / hipoteza | Dostępna przesłanka | Brakujący dowód / dostęp | Następna weryfikacja | Możliwy skutek |
| --- | --- | --- | --- | --- |
| V1: Zawartość `.env` jest dostępna w publicznym wdrożeniu i zawiera działający sekret | A01: identyczna kopia w produkcyjnym artefakcie | Bieżący artefakt hostingu, reguły serwowania dotfiles, ważność i zakres wartości | Właściciel wdrożenia sprawdza zawartość i dostępność bez publikowania wartości; w razie ważności rotacja po usunięciu przyczyny | Ujawnienie dostępu; to nie zostało potwierdzone jako incydent |
| V2: Notion udostępnia prywatną bazę wszystkim kontom / obcina wielostronicowy odczyt | [notion.service.ts:61](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/services/notion.service.ts:61>) korzysta z globalnej konfiguracji, kontroler nie przekazuje właściciela; pojedyncze wywołanie query; FE zachowuje same results | Czy wspólna baza jest zamierzona, oraz przykład odpowiedzi z kolejną stroną; moduł FE wyłączony | Uzgodnić model dostępu, wykonać próbę dwóch kont i dużej testowej bazy przed włączeniem; osobno rozważyć odmontowanie nieużywanego API | Niedozwolony odczyt lub niepełne listy/statystyki, jeśli założenia o prywatności i skali się potwierdzą |
| V3: Równoległy scoring Habitica między instancjami nalicza zmianę więcej niż raz | [pendingCompletions](</Users/michalzmuda/Documents/projekty programowanie/task-manager-notion/services/habitica.ts:40>) działa w pamięci jednego procesu, a odczyt–scoring–potwierdzenie jest kilkoma żądaniami | Dwie instancje i testowy rekord, ustalona semantyka dostawcy | Kontrolowana próba równoległa na odizolowanym koncie, bez obciążania usługi | Duplikacja nagród lub rozbieżność stanu; test jednego procesu tego nie wyklucza |
| V4: Skala historii skupienia wpływa na czas raportu | Raport zadania strumieniuje wszystkie zapisane sesje przy każdym odczycie strony, aby policzyć pełne sumy | Duży zbiór, plan zapytania i pomiary opóźnienia | Pomiar na realistycznych testowych danych; dopiero potem decyzja o agregatach/cache i indeksach | Wolniejszy raport; nie stwierdzono problemu wydajności w małej próbie |
| V5: Awaria/wygasłe JWT nie prowadzą do czytelnego ponownego logowania | Brak wspólnego interceptora 401/403; guard bada lokalny token, nie serwer | Kontrolowana sesja wygasła po stronie serwera podczas otwartej strony | Próba z testowym krótkim TTL; sprawdzić powrót do zadania po logowaniu i zachowanie wpisanych danych | Powtarzanie błędów zamiast odzyskania sesji |
| V6: Nowy dzień Habitiki lub zmiana czasu różnicuje listę i licznik | Testy rozróżniają isDue; reset pozostaje w Habitice, co jest wymaganiem | Rzeczywisty testowy Daily przed/po rozpoczęciu dnia w oficjalnym kliencie | Odczyt Daily → reset u dostawcy → odświeżenie → dashboard; bez samodzielnego wywołania cron przez audyt | Nieaktualny dzień lub utrata możliwości cofnięcia w trakcie zmiany cyklu |
| V7: Układ szeroki, zoom i bardzo długie treści | Przegląd rzeczywistego UI na wąskim ekranie (zrzuty 413–428 px); responsywne style w kodzie | Osobny szeroki viewport, zoom, długie fixture, czytnik ekranu | Widoki 1280+ px i 360 px, zoom 200%, długie nazwy i kontrola klawiatury; czytnik jako osobne badanie | Obcięcia, utrata fokusu lub niedostępne elementy; nie deklaruje się ich wystąpienia |
| V8: Uruchomienie backendu od zera nie jest odtwarzalne z README | README BE zawiera tylko nazwę; konfiguracja importowana przed body `dotenv.config`, `utils/db.ts` wymaga MONGO_URI; obecny backend już działał | Czyste środowisko z bezpieczną przykładową konfiguracją i testową bazą | Udokumentować nazwy zmiennych bez wartości, komendy build/start i wykonać cold start w odizolowanym środowisku | Utrudnione wdrożenie lub błędna diagnoza konfiguracji; bieżącego procesu nie uznano za dowód cold startu |

## 6. Kolejność działań

1. **Ochrona danych:** A01 (S), następnie A02 (L) wraz z A08 (M). Sprawdzenie V1 wykonać od razu, by ustalić potrzebę unieważnienia wartości i zakres już wdrożonych artefaktów. Nie czekać z ograniczeniem publikacji na pełną migrację historii.
2. **Spójny zapis i dostęp:** A03–A04 (M), A05 (S), A06 (M), A11 (M). Mechanizm webhooków i reguły auth uzgodnić przed dodawaniem kolejnych odbiorców integracji.
3. **Wiarygodne wyniki:** A09–A10 (M) po uporządkowaniu własności i zbierania historii; A12 (S/M). Nie budować nowych podsumowań na globalnej lub niepełnej próbce zdarzeń.
4. **Obsługa podstawowych ścieżek:** A07 (S/M) może być wykonane niezależnie. A13 (S) przywraca czytelny wynik testów i może wejść wcześnie, choć jego priorytet produktu jest niższy.
5. **Rozwój:** walidacja R01, następnie R02; R03 tylko po potwierdzeniu potrzeby eksportu.
6. **Domknięcie pokrycia:** drugie konto i odizolowane fixture historii; próbny webhook i błędy bazy; testowy Daily; dwa urządzenia/instancje; szeroki viewport, zoom i czytnik; cold start BE; decyzja o prywatności i włączeniu Notion. Powtórzyć kontrole obszarów zmienionych przez naprawy oraz odpowiednie istniejące testy.

Każdy odkryty aktywny obszar ujęto w macierzy. Miejsca ocenione wyłącznie statycznie i pominięte warianty są jawnie oznaczone. Raport nie oznacza wdrożenia ani zgody na wykonanie rekomendacji.
