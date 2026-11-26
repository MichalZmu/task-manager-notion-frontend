# Task Manager — prezentacja projektu i publiczne demo

Status: **doprecyzowany**  
Data: **2026-11-24**

Dokument opisuje uzgodnione wymagania i kryteria akceptacji. Status oznacza brak blokujących niejasności produktowych. Sam zapis refinementu nie rozpoczyna implementacji, dekompozycji ani publikacji.

## Problem i cel

Odbiorca portfolio, np. rekruter lub programista przeglądający repozytorium, potrzebuje szybko zrozumieć problem rozwiązywany przez aplikację, zobaczyć działający produkt i ocenić wkład autora oraz decyzje techniczne. Obecny README jest głównie szablonem Angular CLI, a uruchomienie pełnej aplikacji wymaga prywatnego backendu. Nowe konto trafia do nieskonfigurowanej Habitiki i widzi błąd pobierania.

Celem jest czytelna prezentacja Task Manager oraz możliwość sprawdzenia przepływu od zadania przez Pomodoro do statystyk bez konta, kluczy API i prywatnego backendu. Zalogowany użytkownik ma zaczynać od własnej tablicy i móc korzystać z niej bez konfiguracji integracji. Po przygotowaniu prezentacji zakres obejmuje pomiar ładowania i niewielkie optymalizacje uzasadnione wynikiem.

## Kontekst obecnej aplikacji

- Własna tablica ze szczegółami kart już istnieje pod `/my-tasks` i jest ładowana leniwie. Kilka innych ekranów, w tym statystyki, jest importowanych bezpośrednio w routingu.
- Domyślna trasa wskazuje Habitikę. Moduł Habitica jest włączony, a moduł Notion wyłączony.
- Publiczny podgląd `/__habitica-daily-preview` pokazuje fikcyjne dane Habitiki i panel Pomodoro. Provider podglądu obsługuje zmianę stanów sesji, ale sam nie odlicza czasu ani nie dostarcza pełnego przepływu do statystyk. Istnienie panelu nie oznacza spełnienia wymagań nowego demo.
- `src/index.html` zawiera `lang="en"` i tytuł `TaskManagerNotionFrontend`.
- README podaje `ng e2e`; właściwe polecenie projektu to `npm run test:e2e`. Pełne E2E wymaga backendu i izolowanej MongoDB; publiczne demo ma działać niezależnie od tego środowiska.
- Dostępne są materiały portfolio ze zrzutami na fikcyjnych danych. Ich wykorzystanie nie wymaga odtwarzania prywatnego konta autora.
- Audyt z 24 listopada 2026 odnotował initial bundle 1,60 MB surowo i 373,95 kB szacowanego transferu oraz ostrzeżenia stylów: dashboard 5,30 kB i statistics 4,02 kB przy budżecie 4 kB. Są to dane historycznego buildu, a nie pomiar czasu ładowania ani ustalony cel wydajnościowy.

## User stories

### US1 — README jako wizytówka

Jako odbiorca portfolio chcę z README zrozumieć produkt, zobaczyć jego wygląd, uruchomić demo i poznać wkład autora, aby ocenić projekt bez przeszukiwania całego repozytorium.

### US2 — Start na własnej tablicy

Jako nowy lub powracający użytkownik chcę po zalogowaniu otworzyć własną tablicę, aby rozpocząć pracę bez obowiązku konfigurowania Habitiki.

### US3 — Interaktywne demo bez konta

Jako odbiorca portfolio lub osoba klonująca repozytorium chcę korzystać z demo na przykładowych danych, aby sprawdzić tablicę, Habitikę, Pomodoro i statystyki bez konta, kluczy API i dostępu do prywatnego backendu.

### US4 — Case study niezawodnego zapisu

Jako programista oceniający projekt chcę poznać konkretny problem ochrony edytowanej karty i rozwiązanie poparte kodem oraz testami, aby zrozumieć decyzje autora i ich konsekwencje.

### US5 — Spójna nazwa i podgląd linku

Jako odbiorca udostępnionego projektu chcę widzieć spójną nazwę, polski opis i podgląd linku oraz jasny zakres integracji, aby poprawnie rozumieć obecne możliwości produktu.

### US6 — Zmierzone usprawnienia ładowania

Jako osoba otwierająca aplikację chcę sprawnego wejścia do produktu i demo, aby obejrzeć je bez zbędnego oczekiwania. Jako autor chcę porównywalnego pomiaru przed i po małych optymalizacjach, aby wykazać ich rzeczywisty efekt.

## Zakres i zachowanie

### Prezentacja i autorstwo

- Wspólna nazwa produktu: **Task Manager**.
- README opisuje problem organizacji zadań i mierzenia skupienia, główne możliwości, screenshot, link do publicznego demo, zakres prac autora, architekturę i najciekawsze decyzje techniczne.
- Potwierdzony przez autora zakres jego wkładu: **frontend, backend, UX/UI, testy i wdrożenie**. Opis stosuje ten zakres, bez dopisywania niepotwierdzonych efektów biznesowych czy liczby użytkowników.
- README rozróżnia uruchomienie samodzielnego demo od pełnej aplikacji i pełnych testów E2E. Wymagania środowiska oraz ograniczenia dostępu do prywatnego backendu są jawne.
- Case study jest krótkim materiałem dostępnym z README. Jego forma i umiejscowienie pozostają wyborem redakcyjnym.

### Zalogowane konto i wskazówka

- Po rejestracji zakończonej utworzeniem sesji oraz po każdym poprawnym logowaniu użytkownik trafia na własną tablicę. Reguła obowiązuje również konto z już skonfigurowaną Habitiką i dostępne metody logowania.
- Własna tablica stanowi domyślny ekran aplikacji dla zalogowanego użytkownika. Poszczególne ekrany pozostają dostępne przez nawigację i ich bezpośrednie adresy.
- Wskazówka na pustej tablicy krótko prowadzi do dodania kolumny i pierwszego zadania, stosownie do aktualnego stanu tablicy. Nie jest osobnym onboardingiem ani warunkiem korzystania z aplikacji.
- Wskazówka jest widoczna, gdy aktywna tablica nie ma zadań, także gdy istnieją już puste kolumny. Znika po dodaniu pierwszego zadania i wraca po opróżnieniu tablicy. Archiwum zachowuje własny komunikat pustego widoku.
- Brak konfiguracji Habitiki nie jest warunkiem blokującym utworzenie i edycję własnego zadania.

### Wejście do demo i granice danych

- Przycisk **„Zobacz demo”** jest dostępny na ekranach logowania i rejestracji. README prowadzi do tego samego demo.
- Wejście prowadzi bezpośrednio do przykładowej tablicy. Nie powstaje dodatkowa strona powitalna.
- Demo ma bezpośredni publiczny adres, który można otworzyć i odświeżyć bez wcześniejszego logowania.
- Demo obejmuje **tablicę ze szczegółami kart, Habitikę, Pomodoro i statystyki**. Samodzielne ekrany pulpitu, planu dnia i ustawień konta nie wchodzą do tego zakresu.
- Widoczna informacja wyjaśnia, że dane są demonstracyjne, zmiany obowiązują w bieżącym demo, a odświeżenie przywraca stan początkowy.
- Dane i operacje demo są niezależne od kont aplikacji oraz rzeczywistych usług Habitica i Notion. Demo nie wymaga prywatnego API ani kluczy, również po sklonowaniu publicznego repozytorium.
- Otwarcie demo nie usuwa istniejącej sesji użytkownika i nie zmienia jego prawdziwych danych. Akcje demonstracyjne nie są wysyłane do jego konta.
- Przejścia między ekranami demo zachowują jego bieżący stan. Pełne odświeżenie resetuje zadania, edycje, ustawienia demonstracyjne, historię i aktywną sesję do przygotowanego przykładu. Odwiedzający mają niezależne dane.

### Interakcje w demo

- Tablica pozwala wykonywać prezentowane w niej operacje na kolumnach i kartach, w tym dodawać zadanie, otwierać i edytować szczegóły oraz przenosić karty. Widoczne akcje działają na danych demo.
- Moduł Habitica działa na fikcyjnych zadaniach. Prezentowane operacje nie wymagają konfiguracji integracji ani nie sugerują połączenia z prawdziwym kontem Habitica.
- Pomodoro rzeczywiście odlicza czas; można rozpocząć, wstrzymać, wznowić, zakończyć i anulować sesję dla obsługiwanego zadania. Reguły zaliczania czasu odpowiadają regułom pełnej aplikacji.
- Statystyki zaczynają od przykładowej historii, a działania wykonane w bieżącym demo aktualizują odpowiednie wyniki. Można przejść od zadania przez sesję Pomodoro do jej wyniku w statystykach.
- Elementy prowadzące do ekranów spoza zakresu demo nie mogą udawać dostępnych funkcji demonstracyjnych. Sposób ich oznaczenia lub pominięcia pozostaje do projektu UI.

### Case study i materiały udostępniania

- Case study przedstawia problem, rozwiązanie, kompromis oraz linki do odpowiadającego mu kodu i testów.
- Dwa konkretne scenariusze to zachowanie edycji i otwartego panelu przy błędzie zapisu oraz ochrona zapisanego tytułu, kiedy spóźniona odpowiedź przenoszenia karty przynosi starszy tytuł.
- Opis odróżnia zachowania potwierdzone testami od ograniczeń rozwiązania. Kompromis ma wynikać z rzeczywistej implementacji.
- Dokument HTML deklaruje język polski. Tytuł strony, README i materiały udostępniania używają nazwy Task Manager.
- Udostępniany publiczny link otrzymuje podgląd z tytułem, krótkim opisem i grafiką, dostępny także dla odbiorcy niezalogowanego.
- Opis integracji jasno mówi, że Habitica jest opcjonalna i wymaga konfiguracji w pełnej aplikacji, demo ją symuluje, a moduł Notion jest obecnie wyłączony.

### Wydajność i granice porządków

- Po przygotowaniu prezentacji należy zmierzyć ładowanie produkcyjnego buildu dla wejścia do aplikacji oraz demo, uwzględniając profil mobilny.
- Raport podaje warunki i metodę pomiaru, początkowy rozmiar zasobów oraz metryki ładowania, aby umożliwić porównanie przed i po zmianach. Nie utożsamia surowej wielkości bundla z czasem ładowania.
- Zakres obejmuje małe optymalizacje ładowania cięższych ekranów i uporządkowanie stylów związanych z obecnymi ostrzeżeniami. Należy sprawdzić, co rzeczywiście ładuje się przy pierwszym wejściu.
- Budżety nie są podnoszone w celu usunięcia ostrzeżeń. Zmiany zachowują wygląd i działanie objętych nimi ekranów.
- Nie ustalono arbitralnego wyniku Lighthouse ani docelowej liczby milisekund. Efekt należy wykazać porównywalnymi wynikami; dalsze większe zmiany wymagają osobnego zakresu.

### Poza zakresem

- Implementacja w ramach samego refinementu, tworzenie zadań w zewnętrznym systemie, commit i publikacja.
- Osobna strona powitalna, wieloetapowy onboarding i trwałe zapisywanie zmian demo.
- Podłączanie rzeczywistych kont i kluczy do demo, włączanie modułu Notion oraz udostępnianie prywatnego backendu.
- Nowe funkcje produktu niezwiązane z prezentacją, przepisanie architektury i szeroki refaktoring.

## Kryteria akceptacji

### US1 — README

- **US1-AC1:** README zawiera opis problemu i produktu, screenshot odpowiadający obecnej aplikacji, działający link do publicznego demo, zakres autorstwa oraz opis architektury i decyzji technicznych.
- **US1-AC2:** Zakres autorstwa obejmuje frontend, backend, UX/UI, testy i wdrożenie. Deklaracje zachowania i jakości mają odniesienie do implementacji, testów lub pomiarów.
- **US1-AC3:** Osoba z publiczną kopią repo może wykonać udokumentowane polecenia i otworzyć lokalne demo bez prywatnego backendu, konta i kluczy API.
- **US1-AC4:** Instrukcja E2E podaje `npm run test:e2e`, opisuje wymaganie pełnego API i izolowanej MongoDB oraz odsyła do `docs/testing.md`. `ng e2e` nie jest przedstawione jako polecenie testów projektu.

### US2 — Pierwsze wejście i logowanie

- **US2-AC1:** Nowe konto po uzyskaniu sesji trafia na własną tablicę bez automatycznego otwierania Habitiki i błędu wynikającego z braku jej konfiguracji.
- **US2-AC2:** Powracające konto po logowaniu trafia na własną tablicę zarówno ze skonfigurowaną Habitiką, jak i bez niej. Reguła obejmuje dostępne metody logowania oraz domyślne wejście zalogowanego użytkownika do aplikacji.
- **US2-AC3:** Pusta aktywna tablica pokazuje krótką wskazówkę rozpoczęcia. Po dodaniu kolumny wskazówka nadal pomaga utworzyć pierwsze zadanie; po utworzeniu zadania znika, a po opróżnieniu tablicy wraca.
- **US2-AC4:** Użytkownik bez skonfigurowanej Habitiki może dodać kolumnę, utworzyć zadanie, edytować jego szczegóły i ponownie odczytać zapisane dane na swoim koncie.

### US3 — Demo

- **US3-AC1:** „Zobacz demo” na logowaniu i rejestracji oraz link w README prowadzą bezpośrednio do przykładowej tablicy, bez logowania i dodatkowej strony powitalnej.
- **US3-AC2:** Bezpośrednie otwarcie i odświeżenie adresu demo działa bez prywatnego backendu. Przejście między czterema obszarami demo nie wymaga konta ani kluczy API.
- **US3-AC3:** Odwiedzający może dodać i edytować kartę w szczegółach, przenieść ją do innej kolumny i zobaczyć wynik po przejściu między ekranami demo. Pozostałe prezentowane akcje działają na fikcyjnych danych.
- **US3-AC4:** Prezentowane działania na fikcyjnych zadaniach Habitica działają bez konfiguracji integracji i bez połączenia z rzeczywistym kontem Habitica.
- **US3-AC5:** Pomodoro odlicza czas, obsługuje pauzę, wznowienie, zakończenie i anulowanie. Po zakończeniu sesji, która zgodnie z regułami aplikacji zalicza czas pracy, odpowiedni wynik pojawia się w statystykach demo.
- **US3-AC6:** Przejścia wewnątrz demo zachowują bieżące dane i stan sesji. Po pełnym odświeżeniu wraca zestaw początkowy, a zmiany i sesja odwiedzającego znikają. Ta zasada jest opisana w interfejsie.
- **US3-AC7:** Działania jednej osoby nie zmieniają demo innej. Otwarcie i użycie demo przy istniejącej sesji konta nie zmienia prawdziwych danych ani nie wylogowuje użytkownika.
- **US3-AC8:** W objętych zakresem ekranach nie ma pozornie aktywnych akcji wymagających prywatnego backendu. Nawigacja demo jasno przedstawia dostępny zakres.

### US4 — Case study

- **US4-AC1:** Materiał dostępny z README przedstawia problem ochrony edytowanej karty, zastosowane rozwiązanie, rzeczywisty kompromis i linki do kodu oraz testów.
- **US4-AC2:** Opis i odnośniki obejmują błąd zapisu z zachowaniem edycji i panelu oraz spóźnioną odpowiedź przeniesienia, która nie nadpisuje nowszego zapisanego tytułu.

### US5 — Nazwa i udostępnianie

- **US5-AC1:** README, tytuł dokumentu HTML oraz materiały podglądu linku używają nazwy Task Manager. Dokument HTML ma `lang="pl"`.
- **US5-AC2:** Publiczny link udostępniany jako prezentacja projektu zapewnia niezalogowanemu odbiorcy metadane tytułu, opisu i dostępnej grafiki. Podgląd zostaje sprawdzony dla docelowego adresu w narzędziu podglądu udostępniania.
- **US5-AC3:** README i opis demo jasno wyjaśniają opcjonalność i konfigurację rzeczywistej Habitiki, jej symulację w demo oraz wyłączenie modułu Notion. Nie przedstawiają Notion jako aktualnie dostępnej funkcji.

### US6 — Wydajność

- **US6-AC1:** Raport z produkcyjnego buildu pokazuje pomiar przed i po optymalizacjach przy tej samej metodzie i porównywalnych warunkach dla wejścia do aplikacji i demo, z uwzględnieniem profilu mobilnego. Podaje rozmiary zasobów i metryki ładowania.
- **US6-AC2:** Raport wskazuje rezultat sprawdzenia ładowania cięższych ekranów. Dla zastosowanych optymalizacji wykazuje ograniczenie zasobów ładowanych na wejściu lub poprawę mierzonego ładowania i opisuje ewentualne ograniczenia pomiaru.
- **US6-AC3:** Produkcyjny build nie zgłasza obecnych dwóch ostrzeżeń rozmiaru stylów, a budżety nie zostały podniesione. Objęte zmianami ekrany zachowują wygląd, nawigację i działanie.

## Wymagania jakościowe projektu

- Nowe funkcje i zmiany zachowania mają izolowane testy jednostkowe zapewniające 100% pokrycia zmienianego lub dodawanego kodu dla linii, instrukcji, funkcji i gałęzi. E2E i testy integracyjne nie zastępują tego wymagania.
- Pomiar pokrycia obejmuje wszystkie pliki źródłowe, również nieimportowane w testach. Nie wolno obniżać progów ani wyłączać kodu w celu uzyskania zielonego wyniku.
- Przed zakończeniem implementacji obowiązują `npm run check`, `npm run lint`, `npm run test:coverage` i `npm run build`.
- Pełne E2E korzysta z pełnego API i izolowanej MongoDB, zgodnie z `docs/testing.md`. Weryfikacja samodzielności demo obejmuje uruchomienie bez prywatnego API; nie jest zamiennikiem pełnego E2E produktu.

## Materiały źródłowe

- [Audyt portfolio z 24 listopada 2026](../audits/portfolio-2026-11-24/raport.md) — punkt wyjścia, obserwacje i historyczny wynik buildu.
- [Materiały portfolio](../portfolio/README.md) — dostępne zrzuty i sposób przygotowania fikcyjnych danych.
- [Routing](../../src/app/app.routes.ts) i [konfiguracja modułów](../../src/app/config/app-modules.config.ts) — obecna nawigacja i wyłączenie Notion.
- [Istniejący podgląd](../../src/app/pages/habitica-tasks/habitica-preview.ts) — obecny zakres i ograniczenia przykładu.
- [Testy tablicy](../../src/app/pages/my-tasks/my-tasks.component.spec.ts) — scenariusze `keeps the drawer open until the current edit is saved` i `keeps the saved title when a pending board move returns an older title`.
- [Kod tablicy](../../src/app/pages/my-tasks/my-tasks.component.ts), [kod szczegółów karty](../../src/app/pages/my-tasks/card-details/card-details.component.ts) oraz [testy zapisu i konfliktów](../../src/app/pages/my-tasks/card-details/card-persistence.spec.ts) — źródła do case study.
- [Testy i środowisko](../testing.md), [wdrożenie](../deployment.md), [instrukcje projektu](../../AGENTS.md).

Nie pozostały blokujące pytania produktowe. Dokładna treść wskazówki, wybór kadru i grafiki udostępniania, adres ścieżki demo, szczegóły układu oraz metoda pomiaru pozostają do opracowania w ramach powyższych kryteriów. Dokument nie stanowi planu technicznego ani listy zadań implementacyjnych.
