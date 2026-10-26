# Wspólne statystyki z własnym układem i odświeżona nawigacja

Status: **zaimplementowany i zweryfikowany lokalnie (T1–T5)**  
Data: 2026-10-22  
Dokument zawiera specyfikację wdrożonej lokalnie zmiany. Wyniki i ograniczenia weryfikacji: [raport implementacji](../implementations/scalenie-statystyk/README.md).

## Cel i zakres

Scalić „Habitica's stats” i „Statistics” w jeden ekran statystyk, zachowując wszystkie unikalne informacje i usuwając powtórzenia. Użytkownik może dobierać gotowe kafelki, ukrywać je i zmieniać ich kolejność. Układ jest zapisany na koncie i dostępny na innych urządzeniach. Odświeżyć `app-side-navigation` w stylu ekranu zadań Habitica: jasne powierzchnie, fioletowe akcenty i spójne stany interakcji.

Zakres obejmuje frontend oraz backend zapisu układu. Nie obejmuje kreatora własnych wskaźników, nowych źródeł statystyk, zmiany zasad liczenia czasu i historii, swobodnego pozycjonowania lub zmiany rozmiarów kafelków ani przebudowy pozostałych ekranów.

## Wspólne ustalenia i założenia

### Potwierdzone wymagania

- **U1:** Jeden ekran z sekcjami, wszystkie unikalne dane z obu widoków, bez powtórzeń — prośba i odpowiedź użytkownika.
- **U2:** Personalizacja przez dodawanie do ekranu gotowych kafelków, ukrywanie i zmianę kolejności — odpowiedź użytkownika. „Usunięcie” dotyczy kafelka na ekranie, nie danych historycznych.
- **U3:** Układ zapisany na koncie i dostępny na różnych urządzeniach — odpowiedź użytkownika.
- **U4:** Nawigacja dopasowana do zadań Habitica: fioletowe akcenty i jasne powierzchnie — odpowiedź użytkownika.

### Stan potwierdzony w kodzie

Repozytoria:

- **FE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend`.
- **BE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion`.

Ścieżki poniżej są względne wobec oznaczonego repozytorium. Sprawdzono lokalny kod; nie sprawdzano wdrożenia ani wyglądu uruchomionej aplikacji.

- **S1:** FE używa Angulara 21, RxJS, PrimeNG i `ng-apexcharts`; dostępny jest też `@angular/cdk` (`package.json`). W sprawdzanym kodzie aplikacji nie znaleziono użycia `cdkDrag` lub `cdkDropList`.
- **S2:** FE `src/app/app.routes.ts` definiuje `/habitica-stats` i `/statistics` wewnątrz chronionego `MainLayoutComponent`.
- **S3:** FE `src/app/pages/habitica-stats/habitica-stats.component.*` prezentuje bieżące Daily i To Do: wykonane, wszystkie, pozostałe i procent; wykres akcji według typów i dni; miesięczny kalendarz Daily z wyborem dnia i listą ukończeń. Miesięczny odczyt obejmuje 42 dni siatki. Podsumowanie i historia mają niezależne stany oraz ponawianie.
- **S4:** FE `src/app/pages/statistics-page/statistics-page.component.*` prezentuje raport skupienia, liczbę Daily ukończonych dzisiaj, liczbę akcji w bieżącym tygodniu, trend up/down, sumy akcji według typów oraz warunkowe statystyki Notion. Część danych pokrywa się z S3. Wykresy tej strony są obecnie objęte wspólnym warunkiem ładowania kilku zasobów.
- **S5:** FE `src/app/components/focus-statistics/focus-statistics.component.*` i `src/app/services/focus-statistics.service.ts` obsługują tygodnie, czas zadań i sesje. Parametry URL to `week`, `taskId`, `taskType`. FE `src/app/pages/habitica-tasks/habitica-tasks.component.ts` kieruje do szczegółów na `/statistics`. Komponent raportu ma własnego providera stanu, niezależnego od dziennego podsumowania dashboardu.
- **S6:** FE `src/app/services/habitica-history.service.ts` udostępnia `watchSummary(start?, end?)`, `updates$` i `refresh()`, obsługę zmiany konta/integracji, wznowienia karty oraz 401. Historia dotyczy zapisów aplikacji, nie pełnej historii Habitiki. Widoki opisują strefę `Europe/Warsaw`; kalendarz interpretuje późniejsze cofnięcie jako usunięcie ukończenia Daily danego dnia.
- **S7:** FE `src/app/components/navigation/side-navigation.component.*` używa `p-menu`; lokalny SCSS jest pusty. Obie pozycje statystyk są zdefiniowane w `createMenuItems()`. Menu ma `routerLink`, `command` i `itemSelected`. FE `src/app/layouts/main-layout/main-layout.component.html` osadza je w `p-drawer` z szablonem `headless` i zamyka po wyborze pozycji.
- **S8:** FE `src/assets/scss/_variables.scss` definiuje istniejące kolory, tła, teksty, obramowania, cienie i promienie. `src/assets/scss/myPreset.ts` zawiera już tokeny PrimeNG dla menu/drawera. Punktem odniesienia są `src/app/pages/habitica-tasks/habitica-tasks.component.scss` i toolbar. Nie trzeba tworzyć nowej palety.
- **S9:** FE `src/app/config/app-modules.config.ts` ma Habitica włączoną, Notion wyłączone. Scalenie nie powinno włączać modułu Notion.
- **S10:** BE `models/User.ts` przechowuje cele i `habiticaPreferences`, ale nie ma ustawień układu statystyk. BE `routes/user.routes.ts` ma uwierzytelnione odczyty/zapisy celów i preferencji, a `services/productivity-contract.ts` walidację Zod. FE `src/app/services/user.service.ts` jest istniejącym punktem komunikacji dla ustawień konta.
- **S11:** Istnieją testy FE: `src/app/pages/statistics-page/statistics-page.component.spec.ts`, `src/app/pages/habitica-stats/habitica-stats.component.spec.ts`, `src/app/components/focus-statistics/focus-statistics.component.spec.ts`, `src/app/services/focus-statistics.service.spec.ts` oraz `src/app/app.component.spec.ts`. Ostatni sprawdza zamknięcie menu także po wybraniu aktualnej strony. BE `routes/productivity.test.ts` zawiera wzorce testów ustawień przypisanych do właściciela JWT.
- **S12:** W repozytoriach są wcześniejsze zmiany robocze; BE obejmuje m.in. `models/User.ts` i logowanie Google. Przy implementacji dopisać nowe pola bez nadpisywania istniejącej pracy. W ramach planowania nie uruchamiano testów.

### Proponowane wybory implementacyjne

Poniższe decyzje są jawnymi założeniami, nie dodatkowymi wymaganiami zatwierdzonymi przez użytkownika. Są wystarczająco określone do rozpoczęcia implementacji.

- **A1 — Miejsce:** zachować `/statistics` jako adres docelowy i jedną pozycję „Statystyki”. `/habitica-stats` przekierowuje do niego. Nowe i zmieniane etykiety tego obszaru oraz menu są po polsku; nie rozszerzać tłumaczenia na całą aplikację.
- **A2 — Kompozycja:** jeden nagłówek i responsywna siatka gotowych kafelków. Kafelek jest spójnym blokiem informacji; „Skupienie” pozostaje jednym blokiem z dotychczasową nawigacją i szczegółami. Kolejność jest liniowa, zachowana również na telefonie; rozmiary wynikają z rodzaju treści, nie z ustawień użytkownika.
- **A3 — Domyślny układ:** pokazuje wszystkie unikalne bloki dostępne dla włączonych modułów. Wspólną liczbę ukończonych Daily prezentować raz. Dwa sposoby analizy typów akcji zachować w jednym kafelku z przełączaniem „Suma w okresie” / „Według dni”, zamiast osobnych podobnych wykresów.
- **A4 — Okresy:** bieżące podsumowanie, tygodniowe akcje, miesięczny kalendarz i wybierany tydzień skupienia zachowują własne zakresy. Każdy blok opisuje okres i źródło. Wykres typów akcji dla zachowania dotychczasowych danych pozwala wybrać bieżący tydzień albo miesiąc widoczny w kalendarzu; oba sposoby prezentacji liczą ten sam wybrany zakres. Brak globalnego filtra, który sugerowałby wspólny zakres wszystkich danych.
- **A5 — Katalog:** stabilne ID kafelków, dostępność według modułów, domyślna kolejność i widoczność. Każdy kafelek może wystąpić raz. Wyłączenie modułu nie kasuje jego zapisanej konfiguracji. Nowe kafelki dodane w przyszłości są dostępne w katalogu, ale nie zmieniają samoczynnie świadomie zapisanego układu.
- **A6 — Edycja:** przycisk „Dostosuj”, katalog „Dodaj kafelek”, ukrywanie, przeciąganie za uchwyt oraz przyciski zmiany kolejności dostępne z klawiatury i dotykiem. Zmiany pozostają szkicem do „Zapisz”; „Anuluj” je odrzuca. „Przywróć domyślny układ” zmienia szkic, który też trzeba zapisać. Można ukryć wszystkie kafelki; pusty ekran nadal udostępnia dostosowanie i przywrócenie.
- **A7 — Zapis:** osobne ustawienie konta zawierające wersję formatu oraz uporządkowaną listę ID i widoczności. Proponowany kontrakt: `GET/PUT /api/user/statistics-layout`, nowe pole `statisticsLayout` w `User`; to nazwy do wprowadzenia, nie istniejące API. Brak ustawienia daje domyślny układ bez migracji wszystkich kont. Zapis zastępuje wyłącznie konfigurację statystyk. Przy równoległych zapisach wygrywa ostatni udany zapis; automatyczne scalanie i synchronizacja na żywo są poza zakresem. Inne urządzenie pobiera układ po wejściu na ekran lub przeładowaniu.
- **A8 — Linki do skupienia:** link z `taskId` i `taskType` otwiera właściwe szczegóły także przy ukrytym kafelku „Skupienie”. W tym przypadku sekcja jest tymczasowo pokazana i otrzymuje fokus; nie nadpisuje to preferencji. Powrót do raportu pozostawia go dostępnym w bieżącym wejściu, a kolejne zwykłe wejście respektuje zapisany układ.
- **A9 — Nawigacja:** zachować wysuwany drawer i przycisk w toolbarze. Dodać uporządkowany nagłówek panelu, jawny przycisk zamknięcia, jednolite wiersze z ikoną i tekstem, fioletowy stan aktywny oraz oddzielenie ustawień. Nie dodawać nowego trybu stałego lub zwijanego sidebara. Wybrać lokalny szablon menu albo semantyczne linki z `RouterLinkActive`, zależnie od prostoty i dostępności; nie zmieniać globalnego motywu wszystkich menu.

## Katalog pierwszej wersji

ID poniżej są propozycją kontraktu FE/BE; nie nazwami istniejących komponentów.

| ID | Zawartość i zakres | Źródło do wykorzystania |
| --- | --- | --- |
| `daily-summary` | Dzisiejsze Daily: wykonane/wszystkie/pozostałe/procent | S3, bieżące `getDailys` |
| `todo-summary` | Bieżące To Do: wykonane/wszystkie/pozostałe/procent | S3, ten sam odczyt podsumowania |
| `activity-count` | Liczba zapisanych akcji w bieżącym tygodniu | S4, `watchSummary()` |
| `activity-trend` | Akcje up i down w dniach bieżącego tygodnia | S4, ten sam odczyt tygodnia |
| `activity-types` | Typy akcji: suma lub podział na dni, dla tygodnia albo miesiąca kalendarza | S3–S4, współdzielone podsumowania odpowiednich zakresów |
| `daily-calendar` | Miesiąc Daily, wybór dnia i szczegóły ukończeń | S3, odczyt siatki 42 dni |
| `focus-report` | Tydzień skupienia, czas zadań i historia sesji | S5, istniejący raport |
| `notion-summary` | Liczby ukończonych, aktywnych i wszystkich zadań | S4, tylko po włączeniu Notion |
| `notion-status` | Rozkład statusów | S4, tylko po włączeniu Notion |
| `notion-priority` | Rozkład priorytetów | S4, tylko po włączeniu Notion |

Kontrolka miesiąca musi być dostępna również w `activity-types`, kiedy kalendarz jest ukryty. Zmiana miesiąca współdzieli stan z kalendarzem, jeśli oba kafelki są widoczne. Wykresy miesiąca uwzględniają tylko dni miesiąca, a nie dodatkowe dni siatki kalendarza. Informacja o ograniczonym pokryciu historii pozostaje widoczna przy kafelkach historii, również po ukryciu innych bloków.

## Zadania do implementacji

### T1 — Zbuduj wspólny ekran i katalog statystyk bez duplikowania danych

**Cel i zakres:** przenieść unikalną zawartość obu stron do jednego ekranu `/statistics`, uporządkowanego według katalogu. Przygotować spójne bloki nadające się do personalizacji w T4.

**Założenia do implementacji:** U1, S3–S6, S9, A2–A5. Wykorzystać obecne komponenty i obliczenia; wydzielać bloki tylko w zakresie potrzebnym do kompozycji. Współdzielić bieżące podsumowanie dla Daily/To Do oraz odczyty historii dla tego samego zakresu. Usunąć odczyty, których wynik nie jest już prezentowany. Nie osadzać obu pełnych stron z dwoma nagłówkami. Pozostawić raport skupienia niezależny od pozostałych źródeł. Style wspólnego ekranu i kafelków opierać na istniejących tokenach.

**Kryteria akceptacji:**

- Domyślny ekran zawiera wszystkie dostępne bloki katalogu; ukończone Daily nie pojawiają się drugi raz w dodatkowej karcie tego samego podsumowania.
- W podsumowaniach zachowane są wartości wykonane/wszystkie/pozostałe/procent, a zero wszystkich zadań nie daje dzielenia przez zero.
- Trend up/down, liczba akcji, oba tryby wykresu typów oraz kalendarz i szczegóły dnia są dostępne; miesiące da się zmieniać także przy ukrytym kalendarzu.
- Zmiana zakresu lub trybu wykresu nie miesza dni miesiąca z dodatkowymi dniami siatki. Każdy blok pokazuje swój zakres, a historia opisuje ograniczone pokrycie i `Europe/Warsaw`.
- Błąd/ładowanie podsumowania Habitica, historii albo Notion nie zasłania prawidłowo dostępnych bloków innych źródeł. Błąd nie udaje poprawnego wyniku zero; dostępne jest ponowienie właściwego odczytu.
- Jeden cykl odświeżenia nie uruchamia osobnych identycznych odczytów podsumowania dla każdego kafelka. Szybka zmiana miesiąca nie podmienia widoku spóźnioną odpowiedzią poprzedniego miesiąca.
- Notion pozostaje ukryte i nie wykonuje odczytów przy wyłączonym module. Działanie raportu skupienia, jego tygodni i sesji zostaje zachowane.

**Zależności i blokady:** brak blokujących pytań; katalog ID jest kontraktem dla T3 i T4. Układ domyślny można przygotować przed zapisem preferencji.

**Weryfikacja:** dostosować istniejące testy obu stron do wspólnego widoku; sprawdzić niezależne błędy i ponawianie, kontrolowane dane w obu okresach, zmianę miesiąca, zerowe podsumowanie i liczbę wywołań usług. Przejść raport skupienia z dotychczasowymi testami. Obejrzeć wspólny widok na szerokim i wąskim ekranie.

### T2 — Zostaw jedną pozycję statystyk i zachowaj dotychczasowe linki

**Cel i zakres:** uporządkować routing i wejścia do wspólnego ekranu, bez utraty istniejących adresów oraz linków do czasu zadania.

**Założenia do implementacji:** U1, S2, S5, S7, A1, A8. Zmienić FE `src/app/app.routes.ts` i listę pozycji w `SideNavigationComponent`: jedna pozycja „Statystyki” prowadzi do `/statistics`; stara trasa przekierowuje w ramach dotychczasowej ochrony logowania. Usunąć odwołania do starego komponentu strony dopiero po przeniesieniu jego funkcji; komponenty wydzielone do ponownego użycia mogą pozostać.

**Kryteria akceptacji:**

- W menu jest jeden link do statystyk, a wejście na `/habitica-stats` kończy się na wspólnym ekranie, również po odświeżeniu strony.
- Przekierowanie zachowuje parametry zapytania i fragment URL, jeśli występują; nie omija wymogu logowania.
- Akcja „Czas skupienia” z listy zadań nadal otwiera wskazany tydzień i zadanie na `/statistics`. Poprawny link działa także przy ukrytym `focus-report`, zgodnie z A8.
- Nawigacja wstecz/dalej i zmiana tygodnia pozostają użyteczne; wejście z linku nie zapisuje samoczynnie zmiany układu.

**Zależności i blokady:** T1 dla docelowego ekranu; scenariusz ukrytego skupienia domknąć z T4. Usunięcie starej pozycji należy do T2, a jej wygląd do T5.

**Weryfikacja:** testy routingu starego i nowego adresu z parametrami i ochroną; istniejące testy linków z listy zadań oraz nawigacji skupienia; ręczne wejście ze starego adresu i ze szczegółów zadania.

### T3 — Dodaj zapis układu statystyk na koncie

**Cel i zakres:** udostępnić trwały, walidowany odczyt i zapis wersjonowanej konfiguracji statystyk przypisanej do zalogowanego użytkownika.

**Założenia do implementacji:** U3, S10, A5, A7. Dodać osobne pole w BE `models/User.ts`, kontrakt Zod i obsługę w `routes/user.routes.ts`, wzorując się na istniejących preferencjach. Ustalić wspólny kontrakt ID z T1. FE rozszerzyć o typy i metody odczytu/zapisu, wykorzystując `UserService` lub dedykowany serwis tego obszaru. Nie dodawać tej konfiguracji do `habiticaPreferences`: układ obejmuje również skupienie i potencjalnie Notion.

**Kryteria akceptacji:**

- Konto bez konfiguracji otrzymuje ustalony układ domyślny. Zapis i ponowny odczyt zachowują kolejność i widoczność, również pusty widok.
- ID są unikalne i należą do katalogu; błędne ID, wersja formatu, typ widoczności lub duplikaty są odrzucane bez zmiany zapisu. Rozmiar listy ogranicza katalog.
- Nieobecny kafelek ma określone zachowanie normalizacji; dla wcześniej zapisanego układu nowe pozycje katalogu trafiają do dostępnych, ukrytych kafelków. Wyłączony moduł nie usuwa jego konfiguracji.
- Odczyt/zapis wymaga sesji; właściciel wynika z JWT. Konto A nie odczytuje ani nie zmienia układu konta B, a podanie właściciela w treści nie rozszerza dostępu.
- Zapis układu nie zmienia celów, integracji Habitica, preferencji list/Pomodoro ani pól logowania Google. Nie wymaga masowej migracji kont.
- Układ zapisany na urządzeniu A jest zwracany na urządzeniu B po ponownym wejściu lub przeładowaniu. Przy dwóch zapisach obowiązuje ostatni udany zapis, zgodnie z A7.

**Zależności i blokady:** katalog/format uzgodniony w T1; po ustaleniu kontraktu może być realizowane równolegle z komponowaniem UI. Uwzględnić istniejące zmiany robocze w modelu użytkownika.

**Weryfikacja:** testy kontraktu, wartości domyślnych, pustego układu, walidacji, izolacji kont i zachowania innych pól, wzorowane na BE `routes/productivity.test.ts`; `npm run check` w BE oraz testy zmienionego obszaru.

### T4 — Udostępnij edycję i odtwarzanie własnego ekranu statystyk

**Cel i zakres:** połączyć katalog T1 i zapis T3 z interfejsem dodawania, ukrywania i zmiany kolejności kafelków na wspólnym ekranie.

**Założenia do implementacji:** U2–U3, A2, A5–A8. Użyć stabilnych ID zamiast indeksów. Do przeciągania można wykorzystać dostępny Angular CDK; przyciski przesunięcia zapewniają równoważną obsługę bez przeciągania. Obsłużyć szkic, zapis, anulowanie i przywrócenie. Odczyt preferencji rozdzielić od odczytu danych; błąd konfiguracji nie ma blokować przeglądania statystyk. Nie pobierać zasobów potrzebnych wyłącznie ukrytym kafelkom, z wyjątkiem wejścia do szczegółów według A8.

**Kryteria akceptacji:**

- Użytkownik dodaje dostępny kafelek, ukrywa go i ustawia kolejność; widoczny kafelek nie jest oferowany do ponownego dodania. Ukrywanie nie usuwa danych źródłowych.
- Zapisany układ odtwarza się po przeładowaniu i na drugim urządzeniu. „Anuluj” nie wysyła zmian, a przywrócenie domyślnego układu jest zapisywane dopiero przez „Zapisz”.
- Przeciąganie oraz przyciski zmiany kolejności dają tę samą kolejność DOM i odczytu; operacje mają opisowe nazwy, widoczny fokus i komunikat o zmianie. Kafelek nie znika z katalogu po ukryciu.
- Wszystkie kafelki można ukryć; widoczny jest pusty stan z akcją dodawania/przywrócenia. Długi kalendarz i raport skupienia mieszczą się bez poziomego przewijania całej strony na szerokości 360 px.
- Błąd zapisu pozostawia szkic i umożliwia ponowienie; UI nie informuje o sukcesie przed odpowiedzią serwera. Kolejne zapisy nie mogą zmienić kolejności przez spóźnioną odpowiedź.
- Błąd odczytu udostępnia układ domyślny do przeglądania i ponowienie odczytu, ale nie nadpisuje nim zapisanego układu. Edycja jest dostępna po poprawnym odczycie konfiguracji.
- Wylogowanie/zmiana konta czyści konfigurację i szkic; odpowiedź poprzedniego konta jest ignorowana. Konfiguracja niedostępnego modułu jest zachowana, lecz jego kafelki nie są oferowane do dodania.
- Wejście do ukrytego skupienia działa zgodnie z T2/A8; otwarcie linku nie powoduje zapisu preferencji ani resetu układu. Ukryty błąd innego źródła nie blokuje tego wejścia.

**Zależności i blokady:** T1 i T3; integracja linków z T2. Bez dodatkowych pytań blokujących.

**Weryfikacja:** testy odtwarzania i normalizacji układu, zapisu/anulowania, błędów i zmiany konta; scenariusz na dwóch sesjach tego samego konta, klawiatura i dotyk; pusty widok, wszystkie kafelki, ukryte skupienie z linkiem oraz widoki 360 px i desktop. Bez testów kopiujących strukturę CSS.

### T5 — Dopasuj nawigację boczną do stylu zadań Habitica

**Cel i zakres:** poprawić wygląd i czytelność `app-side-navigation` oraz jego osadzenia w drawerze bez zmiany podstawowego sposobu otwierania panelu.

**Założenia do implementacji:** U4, S7–S8, A9. Wykorzystać `--color-primary`, `--color-primary-dark`, `--color-highlight`, `--bg-highlight-soft`, `--bg-surface`, tokeny tekstów, obramowań, promieni i cieni. Zapewnić spójne odstępy, wyrównanie ikon i tekstów oraz wysokość pozycji co najmniej 44 px. Aktywną stronę wyróżnić tłem i dodatkowym sygnałem, np. znacznikiem lub grubością tekstu; aktywność wynika z routera, również po bezpośrednim wejściu i przekierowaniu. Zakres plików: `side-navigation.component.*`, w razie potrzeby `main-layout.component.*`; unikać globalnych zmian menu PrimeNG wpływających na resztę aplikacji.

**Kryteria akceptacji:**

- Nawigacja ma jasne tło, fioletowe akcenty, spójne wiersze i nagłówek oraz wyraźnie oddzielone ustawienia. Nazwy są czytelne, ikony rzeczywiście się renderują.
- Dokładnie jedna właściwa pozycja wskazuje bieżącą stronę; „Statystyki” pozostaje aktywne dla parametrów skupienia i po przekierowaniu starego adresu. Aktywny link ma `aria-current="page"`.
- Hover, aktywność i fokus są rozróżnialne. Teksty mają kontrast co najmniej 4,5:1, a widoczne wskaźniki fokusu są czytelne na jasnym i aktywnym tle.
- Wybór strony, także aktualnej, zamyka drawer. Działa jawny przycisk zamknięcia, Escape, blokada fokusu w otwartym panelu i powrót fokusu na przycisk menu po zamknięciu. `aria-expanded` w toolbarze odzwierciedla stan.
- Panel mieści się na ekranie 360 px, przy małej wysokości przewija zawartość, a powiększenie 200% nie odcina linków ani przycisku zamknięcia. Zamknięty panel nie zasłania i nie przesuwa treści.
- Warunkowa widoczność modułów pozostaje zachowana. Menu ma jedną pozycję statystyk zgodnie z T2.

**Zależności i blokady:** może powstawać niezależnie od danych i zapisu układu; końcowe sprawdzenie pozycji statystyk wymaga T2.

**Weryfikacja:** rozszerzyć istniejący scenariusz menu w `src/app/app.component.spec.ts` o aktywną trasę i sprawdzić zachowanie dostępności w przeglądarce; porównać z ekranem zadań Habitica na desktopie i telefonie, także przy obsłudze klawiaturą i powiększeniu.

## Kolejność i zależności

1. T1: ustalić katalog i zbudować wspólną kompozycję. Po ustaleniu ID i kontraktu można równolegle realizować T3 i T5.
2. T2: podłączyć docelowy ekran, przekierowanie i pojedynczy link.
3. T4 po T1 i T3: dodać edycję, odtwarzanie oraz wspólnie z T2 obsłużyć link do ukrytego skupienia.
4. Domknąć weryfikację każdego zadania i sprawdzić łączny scenariusz: stary adres → jedna aktywna pozycja menu → własny układ → zapis na konto → odtworzenie w drugiej sesji → wejście z zadania do ukrytego skupienia.

W implementacji uruchomić właściwe testy Jasmine/Karma FE i testy zmienionych ustawień BE, `npm run build` FE (z istniejącym `postbuild`) oraz `npm run check` BE. Oględziny UI są niezbędne do oceny wyglądu; sam build nie potwierdza efektu wizualnego.

## Otwarte pytania i konkretne ryzyka

Brak pytań blokujących. Wyżej opisane założenia wyznaczają pierwszą wersję.

- **R1 — Różne okresy:** tydzień akcji, miesiąc kalendarza i wybrany tydzień skupienia nie są równoważne. Ograniczenie: jawne etykiety, wspólny miesiąc dla kalendarza/wykresu i brak globalnego filtra (T1).
- **R2 — Regresja linków:** ukrycie skupienia lub zmiana routingu mogłyby odciąć szczegóły czasu. Ograniczenie: zachować parametry i tymczasowo pokazywać docelowy blok (T2/T4).
- **R3 — Zapis konfiguracji:** błąd pobrania nie może nadpisać istniejącego układu domyślnym; dane poprzedniego konta nie mogą wejść do bieżącego widoku (T3/T4).
- **R4 — Wcześniejsze zmiany robocze:** model użytkownika jest już edytowany w innym zakresie. Nowe preferencje dopisać do bieżącego modelu, zachowując m.in. pola logowania Google (T3).
- **R5 — Ukrywanie nie oznacza usunięcia źródła:** komunikaty UI muszą mówić o ukrywaniu kafelków; zapisany czas, ukończenia i historia pozostają dostępne po ponownym dodaniu (T4).
