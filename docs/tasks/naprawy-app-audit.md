# Napraw problemy A01–A13 z audytu aplikacji

**Status planu: roboczy.** Zakres napraw jest określony; T6 wymaga dostawcy poczty oraz docelowych treści. Pozostałe zadania można rozpocząć zgodnie z zależnościami. Status dokumentu nie oznacza wykonania napraw.

**Data:** 18.10.2026. **Źródło:** [app-audit.md, sekcja 3 „Problemy do naprawy”](../../app-audit.md).

## Cel i zakres

Zadanie nadrzędne: usunąć 13 problemów wskazanych w audycie, aby chronić dane kont, zapewnić wiarygodną historię i metryki oraz naprawić rejestrację, odzyskiwanie hasła, konfigurację integracji i obsługę interfejsu.

Zakres obejmuje frontend i backend. Poniższe T1–T13 są podzadaniami jednej dekompozycji, z mapowaniem 1:1 na A01–A13. Poza zakresem pozostają propozycje rozwoju R01–R03 i osobne badania V2–V8. V1 uwzględniono wyłącznie jako warunkowe domknięcie A01. Nie włączać Notion ani nie przebudowywać Pomodoro. Przygotowanie dokumentu nie uruchamia implementacji, migracji, publikacji ani tworzenia zadań w zewnętrznym systemie.

## Wspólne ustalenia i założenia

### Ustalenia

- **U1 — Źródło i granice dowodów:** audyt potwierdził A01–A13 z różnym pokryciem opisanym przy każdym problemie. Nie potwierdził incydentu na produkcji ani ważności wartości z `.env`. Wyniki audytu nie zastępują sprawdzenia poprawki.
- **U2 — Repozytoria:** FE to bieżące repozytorium Angular 21; BE to `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion`, Express 4, Mongoose, Zod, bcryptjs i JWT. Ścieżki `src/...` oraz `angular.json` poniżej są względem FE; `routes/...`, `controllers/...`, `models/...`, `middleware/...`, `services/...` względem BE.
- **U3 — Sprawdzone punkty integracji:** `angular.json` kopiuje całe `src` jako assets. BE `TaskEvent` nie ma właściciela, `/history` nie wymaga tokenu, a webhook mapuje konto przez globalne `HABITICA_USER_ID`. FE `HabiticaHistoryService` utrwala odpowiedzi bez resetu konta. Formularz rejestracji przekazuje zgodę jako `rememberMe`. `/forgot-password` i `/terms` nie mają dedykowanych tras. Te elementy sprawdzono ponownie podczas planowania.
- **U4 — Istniejące mechanizmy do wykorzystania:** `authenticateToken`, identyfikator konta z JWT, Zod w routerach BE, `AuthService.authChanges$`, ochrona przed spóźnionymi odpowiedziami w `ProductivityService`, funkcje dat w FE `utils/habitica-date.ts` i BE `services/focus-clock.ts`. Nie uzależniać historii od stanu timera; wykorzystać wzorce, nie współdzielić jego stanu.
- **U5 — Decyzja użytkownika:** A06 ma obejmować **pełny reset hasła przez e-mail**. Dostawca poczty oraz treści regulaminu i polityki prywatności zostaną wskazane później.
- **U6 — Stan weryfikacji:** według audytu FE miał 76/77 poprawnych testów, BE 48/48 i poprawną kontrolę typów. W ramach tej dekompozycji nie uruchamiano aplikacji ani testów; czytano raport i potrzebny kod. Raport i dowody są istniejącymi, nieśledzonymi plikami użytkownika; zachować je.

### Proponowane wybory implementacyjne

To jawne założenia planu, a nie dodatkowe decyzje zatwierdzone przez użytkownika.

- **Z1 — Własność:** właściciel pochodzi z uwierzytelnienia lub zaufanego przypisania integracji. Nie przyjmować go z body/filtra klienta. Stare zdarzenia bez potwierdzonego właściciela zachować poza odczytami użytkowników. Nie przypisywać ich wszystkim kontom ani automatycznie pierwszemu użytkownikowi. Niejednoznaczne mapowanie integracji ma blokować przypisanie, zamiast wybierać konto arbitralnie.
- **Z2 — Okresy:** tydzień kalendarzowy poniedziałek 00:00–kolejny poniedziałek 00:00 w `Europe/Warsaw`, początek włącznie, koniec wyłącznie. Ta sama strefa dla historii, trendu i kalendarza; nie zależeć od strefy przeglądarki. Nie zmieniać resetu dnia w Habitice. Kalendarz historii opisuje lokalne dni zapisanych zdarzeń, a nie gwarantowany stan cyklu Habitiki.
- **Z3 — Znaczenie metryk:** aktywny dzień to dzień z co najmniej jednym prawidłowym zdarzeniem `up`, zgodnie z obecną intencją dashboardu; późniejsze cofnięcie nie usuwa faktu aktywności. „Ukończone Daily” to stan wynikający z ostatniego uporządkowanego `up/down` danego ID w danym dniu historii. Liczba zdarzeń i liczba ukończonych zadań muszą mieć odrębne nazwy. Dla luk źródła pokazać zakres dostępnych zapisów, zamiast deklarować pełną historię Habitiki.
- **Z4 — Sesja po rejestracji:** domyślnie `sessionStorage`. Jeżeli dodawany jest wybór „Zapamiętaj mnie”, ma być odrębny od zgody i domyślnie wyłączony. Nie rozszerzać zakresu o przebudowę całego uwierzytelniania.
- **Z5 — Reguły haseł:** zachować minimum 6 znaków dla nowych haseł w rejestracji i resecie, spójne z obecną rejestracją FE; nie zmieniać samej wartości hasła przez trim. Przy logowaniu walidować string i niepustą wartość, ale nie odcinać starszych kont z krótszym hasłem, które obecne API mogło utworzyć. Usunąć sprzeczną blokadę minimum na FE logowania; poprawne dane o złym haśle dają 401, błędny typ/puste dane — 400. To rozdziela regułę tworzenia hasła od sprawdzenia istniejącego.
- **Z6 — Kompletność i aktualność:** agregaty liczyć na BE z pełnego zakresu dostępnych zdarzeń właściciela; limit listy nie ogranicza metryki. Odczyty FE resetować przy zmianie sesji, odświeżać przy wejściu, powrocie do aktywnej karty, po wykonaniu/cofnięciu i na żądanie. Gdy webhook zapisuje z opóźnieniem, ponowienie odczytu ma pobierać nowe dane; nie obiecywać natychmiastowej spójności bez potwierdzenia zapisu zdarzenia.

## Zadania do implementacji

### T1 — Usuń poufną konfigurację i źródła z artefaktu publikacji

**Pokrycie / priorytet:** A01, P1.

**Cel i zakres:** ograniczyć assets w `angular.json` do jawnych zasobów i usunąć poufną konfigurację z obszaru FE. Sprawdzić faktycznie używane logo, fonty i ikony przed zmianą katalogu zasobów.

**Założenia do implementacji:** U1–U3. Kontrola artefaktu musi obejmować faktyczny katalog publikowany przez hosting. Nie kopiować wartości sekretów do planu, testów ani logów. W ramach domknięcia wdrożenia sprawdzić V1; rotacja tylko jeśli potwierdzono działający sekret lub taką potrzebę u właściciela wdrożenia. Samo wykluczenie assets nie usuwa sekretu, jeśli jest importowany do bundla — sprawdzić również ten przypadek.

**Kryteria akceptacji:**

- Czysty produkcyjny artefakt przeglądarki nie zawiera `.env`, kodu serwera ani źródeł i speców skopiowanych z `src`; nie zawiera poufnej wartości w bundlach. Jawne zasoby i trasy nadal działają.
- Kontrola uruchamiana przed publikacją odrzuca skażony artefakt z fixture `.env` i testowym znacznikiem; czysty artefakt przechodzi. Dodatkowo fixture w źródłach nie trafia do wyniku poprawionego buildu.
- Przed zamknięciem całości zapisano wynik kontroli wdrożonego artefaktu bez treści sekretu; jeśli wartość była aktywna, zastąpiono ją i unieważniono poprzednią oraz usunięto niepożądane pliki z publikacji.

**Zależności i blokady:** naprawa kodu niezależna. Kontrola wdrożenia i ewentualna rotacja wymagają dostępu do hostingu/właściciela sekretu; brak dostępu pozostawia tę część jawną i nie blokuje poprawki buildu.

**Weryfikacja:** produkcyjny build, inspekcja plików i bundli bez wypisywania sekretów, próba skażonego artefaktu oraz otwarcie reprezentatywnych zasobów.

### T2 — Ogranicz historię do uwierzytelnionego właściciela

**Pokrycie / priorytet:** A02, P1.

**Cel i zakres:** zabezpieczyć `GET /api/habitica/history`, dodać własność do `models/TaskEvent.ts`, odczytów w `services/habitica.ts` i zapisu oraz zaufane mapowanie integracji na konto.

**Założenia do implementacji:** U3–U4, Z1. Każde zapytanie, filtr, agregacja i kursor musi zachowywać zakres konta. Indeksy dobrać do właściciela i kolejności odczytu. Przygotować migrację z trybem podglądu oraz raportem rekordów przypisywalnych i nierozstrzygniętych; przypisywać tylko na podstawie udokumentowanego pochodzenia. Historia bez właściciela pozostaje zachowana, lecz niewidoczna. Nie zastępować jej fikcyjnymi zerami sugerującymi pełny zapis.

**Kryteria akceptacji:**

- Brak tokenu daje 401 przed odczytem zdarzeń z bazy. Uwierzytelnione konta A i B widzą wyłącznie swoje fixture, również przy filtrach i kolejnych stronach; cudzy kursor ani podmieniony owner w żądaniu nie rozszerza dostępu.
- Nowe zdarzenie otrzymuje właściciela z zaufanego mapowania. Nieznana albo niejednoznaczna integracja nie zapisuje zdarzenia pod przypadkowym kontem.
- Podgląd migracji nie zmienia danych; ponowienie właściwej migracji nie zmienia już poprawnych przypisań i nie usuwa rekordów nierozstrzygniętych. Odczyt użytkownika nie zwraca rekordów bez potwierdzonej własności.
- Ograniczenie dostępu działa także przed zakończeniem migracji i uruchomieniem nowego webhooka. Końcowe wdrożenie obejmuje reset FE z T8.

**Zależności i blokady:** brak blokady dla ochrony endpointu i odseparowania starych rekordów. Przypisanie starych danych wymaga dowodu pochodzenia i testowej kopii bazy; jego brak nie uzasadnia udostępnienia danych. T3 finalizuje autentyczność wejścia webhooka.

**Weryfikacja:** testy routera z atrapą bazy i dwoma kontami; migracja na odizolowanej kopii, porównanie liczby oraz przypisań rekordów przed/po i próba ponowienia. Bez odczytu prawdziwych cudzych danych.

### T3 — Weryfikuj webhook i zapisuj zdarzenie dokładnie raz

**Pokrycie / priorytet:** A03, P2.

**Cel i zakres:** poprawić `/api/habitica/webhook`, schemat zdarzenia i `saveTaskEvent`: autentyczność, walidacja domenowa, odporność na powtórzenia i uczciwe potwierdzenie zapisu.

**Założenia do implementacji:** Z1. Pierwszym krokiem jest sprawdzenie aktualnej oficjalnej dokumentacji dostawcy i kontrolowanego payloadu: mechanizm dowodu nadawcy, identyfikator zdarzenia, czas wystąpienia, kolejność oraz zasady ponawiania. Rezultat: zapisany kontrakt wejścia i uzasadniony klucz deduplikacji, wspólny dla dalszych napraw. Audyt nie potwierdza istnienia podpisu ani unikalnego ID — nie projektować ich jako dostępnego faktu. Jeżeli dostawca nie daje wystarczającej tożsamości zdarzenia, jawnie wskazać ograniczenie i potrzebną decyzję o sposobie zbierania; nie uznawać samego hasha body za dowód duplikatu. Dwa rzeczywiste scoringi mogą mieć podobny payload.

**Kryteria akceptacji:**

- Nieautentyczny nadawca, niepoprawny kierunek/typ/ID/czas oraz niezgodność z przypisaną integracją nie powodują zapisu. Obsługiwane są tylko potwierdzone wartości domenowe.
- Ponowne i równoległe dostarczenie tego samego rozpoznawalnego zdarzenia daje jeden wpis; dwa odrębne prawidłowe zdarzenia nie są scalane. Ochrona działa w bazie, nie tylko w pamięci procesu.
- Sukces oznacza utrwalony zapis albo rozpoznany wcześniej zapisany duplikat. Awaria bazy nie zwraca pozornego sukcesu; odpowiedź i ponowienia odpowiadają zweryfikowanemu kontraktowi dostawcy.
- Historia zachowuje rozróżnienie czasu wystąpienia i odbioru, jeżeli dostawca je udostępnia. Przy braku wiarygodnej kolejności ograniczenie jest opisane i nie pozwala deklarować pewnego stanu ukończenia.

**Zależności i blokady:** T2 dla modelu właściciela. Rozpoznanie kontraktu można rozpocząć niezależnie. Finalny mechanizm zależy od wyniku tego kroku i konfiguracji testowego webhooka; bez wyniku nie zamykać T3 ani zależnych deklaracji o jakości metryk.

**Weryfikacja:** kontrolowane fixture, błędny nadawca, podmiana konta, dwa różne scoringi, sekwencyjne i równoległe duplikaty, awaria zapisu oraz ponowienie. Potwierdzić zachowanie unikalności na testowej bazie.

### T4 — Ujednolić walidację i obsługę błędów logowania oraz rejestracji

**Pokrycie / priorytet:** A04, P2.

**Cel i zakres:** walidować dane przed zapytaniem do bazy i bcrypt w `controllers/auth.controllers.ts`; zapewnić kontrolowane błędy asynchroniczne w `routes/auth.routes.ts` oraz zgodność formularzy FE z API.

**Założenia do implementacji:** Z5. Wykorzystać istniejący Zod; schematy mają wspólne reguły typów/emaila i odrębne wymagania tworzenia hasła. Żaden obiekt klienta nie może trafić jako warunek wyszukiwania emaila. Błąd bazy/bcrypt nie ujawnia szczegółów wewnętrznych i nie pozostawia żądania bez odpowiedzi.

**Kryteria akceptacji:**

- Obiekt, tablica, null, brak wartości, pusty string lub błędny email zwracają 400 bez uruchomienia właściwego zapytania/hashowania. Nowe hasło krótsze niż przyjęte minimum jest odrzucane zarówno w FE, jak i BE.
- Starsze konto z prawidłowym krótszym hasłem może się zalogować; błędne hasło daje 401, istniejący email przy rejestracji kontrolowany 409. FE nie blokuje danych dozwolonych przez kontrakt logowania.
- Odrzucenie operacji bazy lub bcrypt daje kontrolowaną odpowiedź błędu; kolejne poprawne żądanie obsługuje ten sam proces. Poprawna rejestracja i logowanie nadal zwracają działającą sesję.

**Zależności i blokady:** niezależne od historii; wspólne reguły dla T5 i T6. Z5 jest proponowanym sposobem zachowania zgodności ze starszymi kontami.

**Weryfikacja:** test rzeczywistego routera z atrapami bazy/bcrypt, macierz niepoprawnych typów i test zgodności formularzy; test poprawnego oraz błędnego logowania starszego konta.

### T5 — Popraw zgodność haseł i świadomy wybór zapamiętania sesji

**Pokrycie / priorytet:** A05, P2.

**Cel i zakres:** dodać walidator grupowy rejestracji oraz rozdzielić `acceptTerms` od `rememberMe` w komponencie i kontrakcie `AuthService.register`.

**Założenia do implementacji:** Z4–Z5. Błąd zgodności pokazać przy potwierdzeniu po interakcji lub próbie wysłania, powiązać go z polem. Zgoda pozostaje osobnym wymaganiem formularza. Nie projektować sposobu ewidencjonowania zgód bez wymagań wynikających z docelowych treści.

**Kryteria akceptacji:**

- Dwa różne hasła blokują wywołanie API i wyświetlają komunikat; wyrównanie haseł usuwa ten błąd. Pozostałe błędy pola pozostają widoczne.
- Akceptacja regulaminu nie włącza trwałej sesji. Bez jawnego wyboru zapamiętania nowa sesja trafia do `sessionStorage`, a poprzedni token w `localStorage` nie pozostaje aktywny.
- Brak zgody blokuje rejestrację. Linki do docelowych treści po T6 działają anonimowo i pozwalają wrócić do rejestracji.

**Zależności i blokady:** kontrakt reguł T4; sama naprawa walidatora/storage może powstać wcześniej. Końcowy odbiór całej ścieżki zgody po T6; brak treści nie blokuje usunięcia błędnego powiązania storage.

**Weryfikacja:** test formularza z wywołaniami API oraz test storage po poprzednio zapamiętanym koncie; ręczna korekta niezgodnych haseł i sprawdzenie komunikatu klawiaturą.

### T6 — Udostępnij reset hasła przez e-mail oraz publiczne treści

**Pokrycie / priorytet:** A06, P2. **Stan: blokada materiałów i konfiguracji Q1–Q2.**

**Cel i zakres:** dodać działającą publiczną ścieżkę odzyskiwania hasła FE/BE oraz strony regulaminu i polityki prywatności. Poprawić istniejące linki zamiast kierować je do fallbacku logowania.

**Założenia do implementacji:** U5, Z5. Propozycja procesu: zgłoszenie emaila → ogólne potwierdzenie → wiadomość z linkiem → ustawienie nowego hasła → ponowne logowanie. Token losowy, jednorazowy, przechowywany jako hash i z terminem ważności; proponowane 30 minut. Wykorzystanie tokenu i zmiana hasła muszą być atomowe. Odpowiedź zgłoszenia nie ujawnia istnienia konta, a wysyłka i weryfikacja mają ograniczenia częstości. URL resetu budować z zaufanej konfiguracji. Bez wyboru dostawcy nie dodawać przypadkowego SDK. Przy zmianie hasła unieważnić wcześniejsze sesje, w tym sprawdzane obecnie JWT, przez spójny mechanizm BE; samo wyczyszczenie storage jednej karty nie wystarcza.

**Kryteria akceptacji:**

- Anonimowy użytkownik otwiera „Zapomniałeś hasła?”, zgłasza adres, otrzymuje wiadomość w kontrolowanej skrzynce, ustawia nowe hasło i loguje się nim; stare hasło przestaje działać.
- Brak konta nie jest ujawniany odpowiedzią formularza. Błąd wysyłki daje kontrolowany komunikat lub obsługę ponowienia bez ujawniania danych konta; limity ograniczają wielokrotne zgłoszenia.
- Token niepoprawny, wygasły lub wykorzystany nie zmienia hasła i daje zrozumiały następny krok. Z dwóch równoległych prób użycia tokenu tylko jedna może odnieść sukces. Hasła i tokeny nie pojawiają się w logach ani odpowiedziach API.
- Po resecie wcześniejszy token sesji nie autoryzuje API. Nowe logowanie działa; zachowanie wygaśnięcia sesji nie ujawnia danych poprzedniego konta.
- Regulamin i polityka prywatności zawierają dostarczone docelowe treści i są dostępne przez linki z rejestracji oraz bezpośredni URL bez sesji. Powrót do logowania i rejestracji działa.

**Zależności i blokady:** T4 dla reguł danych; Q1: dostawca, nadawca, konfiguracja i docelowa domena linków; Q2: treści lub zatwierdzone docelowe adresy. Można przygotować logikę i test z atrapą poczty, lecz nie deklarować pełnego ukończenia bez dostarczenia materiałów i kontrolowanej próby dostarczenia emaila.

**Weryfikacja:** test cyklu resetu z kontrolowanym zegarem, atrapą poczty, bazą testową i równoległym wykorzystaniem tokenu; test odrzucenia wcześniejszego JWT; scenariusz dostarczenia na własną testową skrzynkę po konfiguracji oraz sprawdzenie tras anonimowo. Bez wysyłania wiadomości prawdziwym użytkownikom podczas testów.

### T7 — Zapewnij obsługę podstawowych akcji klawiaturą i poprawne nazwy

**Pokrycie / priorytet:** A07, P2.

**Cel i zakres:** poprawić semantykę w toolbarze, przełączaniu logowania/rejestracji, polach integracji i nawigacji miesięcy; objąć wskazany w audycie focusowalny wiersz wspólnej tabeli Notion bez włączania modułu.

**Założenia do implementacji:** użyć natywnych przycisków do działań i linków z adresem do nawigacji, powiązać `label` i `id`. Wiersz Notion powinien mieć semantyczną akcję otwarcia dostępną klawiaturą, bez podwójnego uruchamiania interaktywnych kontrolek w środku. Zachować istniejące komponenty i style.

**Kryteria akceptacji:**

- Tab i właściwe klawisze aktywacji pozwalają przełączyć logowanie/rejestrację, otworzyć i zamknąć menu oraz wylogować się. Fokus jest widoczny i nie wpada w pułapkę.
- Drzewo dostępności ma właściwe nazwy menu, wylogowania, obu pól integracji oraz poprzedniego/następnego miesiąca; stan menu odpowiada otwarciu. Menu nie jest opisane jako „Save”.
- Akcja podglądu Notion w izolowanym komponencie działa klawiaturą; nie zmienia się dostępność modułu w routingu. Formularze pozostają używalne przy szerokości 360 px i zoomie 200%.

**Zależności i blokady:** brak; uzgodnić wspólne szablony z T5, T11 i T12, aby nie dublować zmian.

**Weryfikacja:** ręczna ścieżka bez myszy, kontrola drzewa dostępności i izolowanego komponentu tabeli. Sprawdzić fokus po zamknięciu menu i komunikaty formularzy; nie deklarować pełnej zgodności z WCAG na podstawie tej próby.

### T8 — Czyść historię przy zmianie konta i odświeżaj ją po aktywności

**Pokrycie / priorytet:** A08, P2.

**Cel i zakres:** poprawić `HabiticaHistoryService` i odbiorców historii, szczególnie dashboard i statystyki. Usunąć bezterminowe używanie odpowiedzi według samych filtrów.

**Założenia do implementacji:** U4, Z6. Resetować dane i cache na wylogowanie, zmianę sesji i integracji. Anulować/ignorować spóźnione odpowiedzi poprzedniej sesji, również po zalogowaniu ponownie na to samo konto. Samo dodanie ID do klucza cache nie wystarcza. Po błędzie możliwe jest nowe żądanie; nie utrwalać błędu. Odczyt historii nie może resetować Pomodoro.

**Kryteria akceptacji:**

- Po A → wylogowanie → B żaden widok ani cache nie ujawnia historii A. Opóźniona odpowiedź A nie zmienia stanu B; taki sam warunek dotyczy zakończonej i nowej sesji A.
- Po zapisaniu fixture zdarzenia użytkownik odświeża dane bez przeładowania aplikacji i widzi nowy wynik. Wejście na ekran, powrót do karty i lokalne wykonanie/cofnięcie uruchamiają właściwe odświeżenie.
- Opóźnienie webhooka nie utrwala nieaktualnego wyniku: kolejne odświeżenie po jego zapisie pobiera nowe dane. Szybkie zmiany filtrów nie pokazują odpowiedzi poprzedniego zapytania pod aktualnymi filtrami.

**Zależności i blokady:** kontrakt właściciela T2; można implementować równolegle na stubach. Końcowa weryfikacja izolacji po T2. T9 rozszerzy parametry odczytów o zakresy.

**Weryfikacja:** test serwisu i odbiorców z kontrolą kolejności odpowiedzi, dwiema sesjami/kontami, zmianą integracji, błędem i ponowieniem; ręczna próba odświeżenia po nowym zapisie.

### T9 — Licz aktywne dni z pełnego tygodnia i pobieraj pełne zakresy kalendarza

**Pokrycie / priorytet:** A09, P2.

**Cel i zakres:** zastąpić metrykę opartą o ostatnie 50 wpisów agregacją BE; dodać zakresy dat do odczytów historii i dane kalendarza dla wybranego miesiąca. Ujednolicić daty dashboardu, statystyk Habitica i trendu na `/statistics`.

**Założenia do implementacji:** Z2–Z3, Z6. Rozszerzyć kontrakt routera historii, DTO i serwisu FE; nazwy ewentualnych nowych endpointów pozostają wyborem implementacyjnym. Podsumowanie liczy pełny zakres, a lista zdarzeń może mieć walidowany, ograniczony limit i stabilny kursor po czasie oraz ID. Nie pobierać arbitralnej liczby wpisów jako substytutu miesiąca/roku. API zwraca jawny okres, strefę i informację o znanym pokryciu danych.

**Kryteria akceptacji:**

- W poniedziałek poprzednia niedziela nie zwiększa wyniku bieżącego tygodnia. Tydzień przechodzący przez rok i obie zmiany czasu ma poprawne granice.
- Ponad 50 zdarzeń jednego dnia nie ukrywa innych aktywnych dni. Ponad 365 zdarzeń nie ucina miesiąca kalendarza. Paginacja listy nie zmienia pełnego agregatu.
- Ten sam timestamp przy północy ma tę samą lokalną datę na dashboardzie, w kalendarzu i trendzie, także przy przeglądarce w innej strefie.
- Błędny zakres, typ, limit lub kursor daje kontrolowany błąd; owner obowiązuje w każdej agregacji. Brak pokrycia lub błąd nie udaje pewnego wyniku zerowego. UI opisuje tydzień i zakres dostępnej historii.

**Zależności i blokady:** T2, T3 i T8. Reguły Z2–Z3 przyjęto jako propozycję spójną z raportem skupienia i obecną intencją aktywności. Nie wymagają zmiany resetu Daily u dostawcy.

**Weryfikacja:** kontrolowane pełne zbiory o dużej liczbie zdarzeń, DST, przełom roku, północ, dwie strefy przeglądarki, granice kursora i izolacja kont; porównanie API z oczekiwaną liczbą unikalnych dni.

### T10 — Odtwarzaj stan ukończenia Daily po cofnięciach

**Pokrycie / priorytet:** A10, P2.

**Cel i zakres:** zmienić agregację kalendarza oraz interpretację wykresu w `habitica-stats.component.*`, korzystając z pełnych danych T9. Usunąć deduplikację po nazwie i liczenie wszystkich kierunków jako ukończeń.

**Założenia do implementacji:** Z2–Z3. Grupować według właściciela, ID zadania i dnia historii, z kolejnością wynikającą ze zweryfikowanego kontraktu T3. Nazwa jest etykietą. Propozycja: istniejący wykres aktywności nadal pokazuje liczbę akcji z jednoznacznym opisem kierunków, a kalendarz pokazuje ukończone Daily według zapisów. Nie przeliczać Habit `down` jako cofnięcia ukończenia Daily. Przy braku wiarygodnej kolejności/kompletności nie deklarować pewnego stanu.

**Kryteria akceptacji:**

- Dla tego samego Daily w jednym dniu `up → down` daje zero ukończeń, a `up → down → up` jedno. Same `down` nie tworzy ukończenia. Powtórzenie dostarczenia zdarzenia nie zwiększa wyniku.
- Dwa ID o identycznej nazwie pozostają dwiema pozycjami; zmiana nazwy tego samego ID nie tworzy nowego zadania. Zdarzenia różnych kont i dni nie mieszają stanu.
- Nagłówki, tooltipy i liczniki rozróżniają akcje od ukończeń. Kalendarz opisuje stan wynikający z dostępnych zapisów, a nie pełną prawdę o cyklu Habitiki przy brakach źródła.

**Zależności i blokady:** T9; wykorzystuje własność i uporządkowany zapis T2–T3. Nie tworzyć drugiej niezależnej implementacji tych samych reguł na FE i BE.

**Weryfikacja:** test sekwencji scoringu, remisu czasu zgodnie z ustalonym kontraktem, opóźnionych dostaw, identycznych nazw i zmiany nazwy; ręczne porównanie kalendarza oraz wykresu na tych samych fixture.

### T11 — Zachowuj działającą integrację do potwierdzenia nowych danych

**Pokrycie / priorytet:** A11, P2.

**Cel i zakres:** poprawić zapis `/api/user/habitica`, dodać odczyt bezpiecznego statusu i pokazać stan integracji w ustawieniach; dostosować rzeczywisty kontrakt odpowiedzi i typy `UserService`.

**Założenia do implementacji:** walidować stringi i format zgodnie z potwierdzonym kontraktem Habitiki. Najpierw sprawdzić proponowane dane u dostawcy i zgodność zwróconego konta, następnie atomowo zastąpić parę ID/klucz. Błąd, timeout lub niezgodność nie nadpisuje obecnej pary. Odczyt statusu nie zwraca sekretu; odróżnia zapisanie konfiguracji od bieżącej dostępności dostawcy, np. „nie udało się sprawdzić” zamiast pewnego braku połączenia.

**Kryteria akceptacji:**

- Puste dane, same spacje, zły typ/format, odrzucenie przez Habitica i timeout nie zmieniają działającej konfiguracji. Poprawna para zapisuje się razem i pozwala pobrać zadania.
- Ustawienia pokazują brak integracji, potwierdzone połączenie albo błąd/nieudane sprawdzenie z możliwością ponowienia. Po reloadzie status jest odczytany; pole sekretu jest puste i maskowane podczas wpisywania.
- Żadna odpowiedź odczytu statusu ani log nie zawiera klucza. Konto B nie odczytuje i nie zmienia konfiguracji A; spóźniona odpowiedź poprzedniej sesji nie ustawia statusu B.
- Zmiana powiązania konta Habitica respektuje mapowanie T2, nie przenosi starej historii do nowego właściciela i unieważnia właściwe odczyty FE. Niejednoznaczna konfiguracja nie jest potwierdzana jako poprawna.

**Zależności i blokady:** uzgodniony model mapowania T2 oraz reset T8; etykiety z T7. Testy API na atrapach niezależne; próba prawdziwego połączenia wymaga kontrolowanej testowej integracji, bez podmieniania kluczy użytkownika.

**Weryfikacja:** test kontrolera/routera z atrapą Habitiki i bazy, zachowanie poprzedniej pary na każdej awarii, testy statusów FE i wyścigu sesji; kontrolowane połączenie po dostarczeniu danych testowych.

### T12 — Pokaż ładowanie, błąd i ponowienie statystyk Habitica

**Pokrycie / priorytet:** A12, P2.

**Cel i zakres:** jawnie obsłużyć stany historii i bieżącego podsumowania w `habitica-stats.component.*`; usunąć nieobsłużone błędy HTTP i odczyty zasobu bez kontroli jego stanu.

**Założenia do implementacji:** osobny stan każdego źródła i ponowienie właściwego odczytu. Udany odczyt jednego źródła pozostaje używalny przy awarii drugiego. Jeżeli zostają poprzednie dane, opisać je jako nieodświeżone. 401 prowadzi do czytelnego ponownego logowania, a nie zapętlonego retry; nie wymaga to ogólnej przebudowy auth całej aplikacji.

**Kryteria akceptacji:**

- Podczas pierwszego odczytu widać ładowanie, nie „No daily” ani zerowe statystyki. Prawidłowy pusty wynik jest odróżniony od błędu i nieznanego pokrycia historii.
- Symulowane 401, 500 i błąd sieci dają zrozumiały komunikat i następny krok; błąd jednego źródła nie usuwa sukcesu drugiego.
- Po odzyskaniu sieci „Spróbuj ponownie” pobiera dane bez reloadu i usuwa stan błędu. Przycisk działa klawiaturą, a ponowienia nie tworzą niekontrolowanych równoległych odczytów.

**Zależności i blokady:** obsługę stanów można przygotować niezależnie na stubach; końcowa integracja z odświeżaniem T8 i kontraktami T9–T10. Uzgodnić zmiany tego samego komponentu z T7/T10.

**Weryfikacja:** test niezależnych stanów dwóch źródeł, błędów i udanego ponowienia; ręczna próba z kontrolowaną awarią, bez zakłócania prawdziwej usługi.

### T13 — Zastąp test szablonu istotnym sprawdzeniem wejścia do aplikacji

**Pokrycie / priorytet:** A13, P3.

**Cel i zakres:** poprawić `src/app/app.component.spec.ts`, aby badał bieżący host routingu i właściwe wejście użytkownika zamiast nagłówka startowego Angulara.

**Założenia do implementacji:** nie zmieniać UI, aby spełnić starą asercję; nie wyłączać testów ani guarda. Wykorzystać testową konfigurację routera i kontrolowany stan uwierzytelnienia.

**Kryteria akceptacji:**

- Test nie oczekuje „Hello, task-manager-notion-frontend”; sprawdza wyrenderowanie właściwego widoku przez routing.
- Wejście anonimowe na chronioną trasę kończy się logowaniem, a poprawnie zalogowane konto ma dostęp do domyślnej trasy aplikacji.
- Pełny zestaw FE przechodzi bez pomijania testów funkcjonalnych. Nowe regresje wykryte przy tej okazji nie są maskowane zmianą oczekiwanych wyników.

**Zależności i blokady:** brak; można wykonać wcześnie jako przywrócenie czytelnej bazy regresji, mimo niższego priorytetu produktu.

**Weryfikacja:** izolowany test aplikacji/routingu oraz pełne `npm test -- --watch=false --browsers=ChromeHeadless`.

## Kolejność i zależności

1. Najpierw T1 oraz natychmiastowa ochrona odczytu w T2. Nie czekać na migrację, pocztę ani pełne rozpoznanie webhooka. T13 można wykonać wcześnie.
2. Dokończyć T2 i powiązany reset FE T8; rozpoznać kontrakt T3, następnie wdrożyć poprawny zapis. T4 i T7 są niezależnymi obszarami pracy. Zmiany mapowania w T11 uzgodnić z T2.
3. Po kontrakcie T4 naprawić T5; przygotować T6, a zakończyć po Q1–Q2. T11 finalizować z T2 i T8. Te ścieżki nie wymagają ukończenia metryk.
4. Dostarczyć T9 po T2–T3/T8, następnie T10. T12 można przygotować wcześniej, a końcowo połączyć ze zmienionymi odczytami.

Główne zależności: `T2 → T3`, `T2 → T8`, `T2 + T3 + T8 → T9 → T10`, `T2 + T8 → T11`, `T4 → T5`, `T4 + Q1 + Q2 → T6`. Końcowy odbiór linków zgody T5 wymaga T6. T12 integruje wyniki T8–T10, lecz nie jest ich warunkiem. Zależności nie tworzą cyklu. Możliwość niezależnej realizacji nie oznacza zlecenia pracy agentom.

## Otwarte pytania, materiały i konkretne ryzyka

- **Q1 — Poczta:** jaki dostawca, adres nadawcy, konfiguracja środowiska testowego oraz zaufana domena linków resetu? Użytkownik dostarczy później. Blokuje integrację i końcowy odbiór T6; nie blokuje testów z atrapą poczty.
- **Q2 — Treści:** potrzebny regulamin i polityka prywatności lub ich docelowe zatwierdzone adresy. Użytkownik dostarczy później. Blokuje ukończenie stron w T6 i końcowy odbiór ścieżki zgody w T5. Plan nie obejmuje samodzielnego opracowania tych treści.
- **Dostęp do hostingu/sekretu:** potrzebny do warunkowego domknięcia T1/V1. Brak potwierdzonego incydentu; nie traktować wartości z `.env` jako na pewno aktywnej ani bezpiecznej.
- **Pochodzenie starej historii:** brak dowodów własności oznacza zachowanie rekordów poza odczytami, nie arbitralny backfill. Przy utracie pokrycia metryk UI musi o niej informować. T2 ma wydać raport migracji, a T9/T10 uwzględnić ograniczenie.
- **Kontrakt webhooków:** audyt nie daje dowodu tożsamości zdarzenia i kolejności. Rozpoznanie w T3 ma rozstrzygnąć wykonalny mechanizm; jeżeli wymaga zmiany sposobu zbierania lub nie pozwala zapewnić akceptacji, przed rozszerzeniem zakresu potrzebna jest decyzja. Nie zamykać T3 samą deklaracją deduplikacji.
- **Środowisko odbioru:** migracja i indeksy wymagają odizolowanej bazy oraz dwóch kont testowych; rzeczywiste próby integracji — kontrolowanych danych Habitiki i poczty. Testy na atrapach nie dowodzą migracji produkcyjnej ani dostarczenia wiadomości.

## Domknięcie i kontrola kompletności

| Problem z audytu | Zadanie | Główny dowód ukończenia |
| --- | --- | --- |
| A01 | T1 | czysty build, kontrola skażonego artefaktu, warunkowa kontrola hostingu |
| A02 | T2 | 401 przed odczytem, dwa konta, bezpieczna migracja |
| A03 | T3 | zweryfikowany kontrakt, autentyczność, równoległy duplikat i błąd bazy |
| A04 | T4 | walidacja routera, zgodność FE/BE i kontrolowany wyjątek |
| A05 | T5 | zgodność haseł i storage niezależny od zgody |
| A06 | T6 | dostarczony reset, ponowne logowanie, publiczne treści |
| A07 | T7 | klawiatura, fokus i nazwy w drzewie dostępności |
| A08 | T8 | zmiana konta, spóźniona odpowiedź i odświeżenie |
| A09 | T9 | pełne zakresy, tydzień i spójna strefa |
| A10 | T10 | sekwencje up/down oraz odrębne ID przy tej samej nazwie |
| A11 | T11 | zachowanie starej konfiguracji przy błędzie, status bez sekretu |
| A12 | T12 | osobne stany źródeł i udane ponowienie |
| A13 | T13 | rzeczywisty test routingu i zielony zestaw FE |

Każde zadanie ma zakres, założenia, obserwowalne kryteria, zależności i proporcjonalną weryfikację. Nie dodano osobnych zadań na ogólny refaktoring ani testowanie. Przy odbiorze całego pakietu wykonać produkcyjny build FE, pełne testy FE, BE `node --import tsx --test services/*.test.ts routes/*.test.ts` oraz `npx tsc --noEmit`; rozszerzyć wzorce testów o nowe pliki, jeśli powstaną gdzie indziej. Powtórzyć zmienione ścieżki użytkownika na danych testowych. Bez zielonych kontroli i wymaganych materiałów nie oznaczać całego zadania jako zakończonego.
