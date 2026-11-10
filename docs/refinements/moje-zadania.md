# Moje zadania — tablica, plan dnia i Pomodoro

**Status** `doprecyzowany`  
**Data** 2026-11-09

## Problem i cel

Osoba korzystająca z Task Managera chce zarządzać własnymi zadaniami i trzymać przy nich dłuższe notatki oraz obrazy. Zadania mają być zapisane w bazie aplikacji i mieć własny przebieg pracy, a użytkownik chce uwzględniać je obok zadań Habitica w planie dnia oraz w Pomodoro.

Punktem odniesienia jest załączony zrzut widoku Board View z Notion, na którym karty są zgrupowane w kolumnach statusu. Nazwy kolumn, etykiety kart i dodatkowe widoki ze zrzutu służą za kontekst wizualny. Obecna aplikacja ma zakładkę „Zadania Habitica”, widok „Dzisiaj” z sekcją trzech priorytetów i wspólny panel Pomodoro. Istniejący moduł odczytu Notion jest wyłączony w interfejsie. [Konfiguracja modułów](../../src/app/config/app-modules.config.ts) · [Obecny plan dnia i Pomodoro](../habitica-extensions.md)

## User stories

- **US1 — Tablica i statusy.** Jako właściciel konta chcę tworzyć własne kolumny oraz przenosić między nimi zadania, aby widzieć stan swojej pracy.
- **US2 — Treść zadania.** Jako właściciel konta chcę otwierać kartę i układać w niej bloki tekstu, list i obrazków, aby przechowywać kontekst pracy w jednym miejscu.
- **US3 — Archiwum.** Jako właściciel konta chcę odkładać karty do archiwum i móc je przywrócić, aby uporządkować tablicę i zachować treść zadania.
- **US4 — Plan dnia i skupienie.** Jako właściciel konta chcę wybierać wspólne priorytety z własnych zadań i Habitiki oraz uruchamiać Pomodoro dla własnej karty, aby planować pracę w jednym miejscu.

## Zakres i zachowanie

### Tablica i statusy

- Zakładka **„Moje zadania”** w nawigacji otwiera tablicę zalogowanego użytkownika. Każde konto widzi i edytuje własne zadania. Dane tablicy i kart są zapisywane przez aplikację i dostępne po ponownym zalogowaniu.
- Przy pierwszym otwarciu tablica jest pusta. Użytkownik tworzy i nazywa pierwszą kolumnę, a następnie dodaje do niej zadania. Może dodawać kolejne kolumny i zmieniać ich kolejność.
- Każda aktywna karta należy do jednej kolumny, która określa jej status. Przeciągnięcie karty do innej kolumny zmienia status tej samej karty.
- Usunąć można kolumnę bez aktywnych kart. Przed usunięciem kolumny zawierającej karty użytkownik sam przenosi je do innych kolumn. Karta w archiwum nie zajmuje miejsca w poprzedniej kolumnie.
- Użytkownik może wskazać jedną kolumnę jako miejsce dla ukończonych zadań. Akcja **„Ukończ”** przenosi kartę do wskazanej kolumny. Przy pustej konfiguracji, w tym po usunięciu wskazanej pustej kolumny, akcja jest niedostępna i użytkownik widzi wskazówkę, jak ustawić kolumnę. Pomodoro pozostaje dostępne.

### Treść zadania

- Karta ma edytowalny tytuł i opcjonalną treść. Po otwarciu można dodawać, edytować, usuwać i przestawiać całe bloki tekstu, list i obrazków. Obrazek można umieścić między blokami tekstowymi.
- Obrazek można wybrać z urządzenia albo wkleić bezpośrednio ze schowka do edytora. Po zapisie obrazek jest częścią treści karty i pojawia się również po jej ponownym otwarciu.
- Zmiany tytułu i bloków zapisują się automatycznie. Karta pokazuje stan zapisu, a w razie niepowodzenia sygnalizuje błąd zamiast potwierdzenia.

### Archiwum i przywracanie

- Zarchiwizowana karta znika z aktywnej tablicy i jest dostępna w archiwum. Zachowuje tytuł, treść oraz informację o poprzedniej kolumnie.
- Przywrócenie odsyła kartę do poprzedniej kolumny, jeśli nadal istnieje. Jeśli została usunięta, użytkownik wybiera istniejącą kolumnę docelową. Gdy na tablicy nie ma kolumn, przywrócenie wymaga utworzenia jednej.

### Wspólny plan dnia i Pomodoro

- Widok **„Dzisiaj”** zawiera jedną wspólną sekcję **„Trzy priorytety”**. Można ręcznie przypiąć i odpiąć w niej własne zadanie oraz To Do z Habitiki. Łączny limit wynosi trzy pozycje.
- Własne zadanie pojawia się w planie po ręcznym przypięciu. Karta w pierwszej wersji zawiera tytuł i opcjonalną treść. Własne zadania, ich priorytety i Pomodoro są dostępne z konta aplikacji bez podłączonej Habitiki.
- Pomodoro dla własnego zadania korzysta z istniejącego panelu i ustawień. Zapisana sesja jest przypisana do karty, a akcja **„Ukończ”** dostępna w planie dnia i po zakończeniu fazy pracy zmienia status zadania zgodnie z konfiguracją tablicy. Zakończenie fazy pracy zapisuje czas, a użytkownik osobno decyduje o ukończeniu zadania.
- Tablica jest osobnym źródłem zadań. Ukończenie własnej karty zmienia stan tej karty w aplikacji. Ukończenie To Do z Habitiki działa na odpowiednim zadaniu Habitica.

### Późniejsza migracja

Pierwsza wersja służy do tworzenia nowych zadań w aplikacji. Zasilenie tablicy istniejącymi danymi z Notion jest osobną, późniejszą migracją. Zakres danych i sposób przeniesienia można ustalić w ramach tej migracji.

## Kryteria akceptacji

### US1 — Tablica i statusy

- **US1-AC1** — Zalogowany użytkownik może otworzyć „Moje zadania”. Na koncie bez danych tablica jest pusta i można z niej utworzyć pierwszą nazwaną kolumnę, a potem dodać do niej kartę z tytułem.
- **US1-AC2** — Po dodaniu drugiej kolumny i przeciągnięciu karty do niej karta ma nowy status. Po odświeżeniu pojawia się tylko w kolumnie docelowej, z tą samą treścią.
- **US1-AC3** — Użytkownik może zmienić kolejność kolumn. Po ponownym otwarciu tablicy kolejność jest zachowana.
- **US1-AC4** — Próba usunięcia kolumny z aktywną kartą pozostawia kolumnę i kartę na tablicy oraz informuje o konieczności przeniesienia karty. Po przeniesieniu ostatniej karty kolumnę można usunąć.
- **US1-AC5** — Drugie konto widzi własną tablicę i nie ma dostępu do kart ani obrazków pierwszego konta.

### US2 — Treść zadania

- **US2-AC1** — Po otwarciu karty użytkownik może zmienić tytuł, dodać bloki tekstu, listy i obrazka, przestawić je jako całe bloki i usunąć wybrany blok.
- **US2-AC2** — Użytkownik może wstawić jeden obrazek z pliku i drugi przez wklejenie ze schowka. Oba są wyświetlane w odpowiednich miejscach treści po ponownym otwarciu karty.
- **US2-AC3** — Po edycji tytułu lub bloków aplikacja zapisuje zmianę bez użycia przycisku „Zapisz”, informuje o wyniku i po ponownym otwarciu pokazuje zapisane dane w tej samej kolejności.
- **US2-AC4** — Gdy zapis nie powiedzie się, karta pokazuje błąd, a stan zapisu nie przedstawia niepotwierdzonej zmiany jako zapisanej.

### US3 — Archiwum

- **US3-AC1** — Po zarchiwizowaniu karta znika z aktywnej tablicy, pojawia się w archiwum i zachowuje zapisaną treść. Pozostaje dostępna po odświeżeniu.
- **US3-AC2** — Gdy poprzednia kolumna istnieje, przywrócenie pokazuje kartę w tej kolumnie i usuwa ją z widoku archiwum.
- **US3-AC3** — Gdy poprzednia kolumna została usunięta, użytkownik wybiera inną przed przywróceniem. Jeśli na tablicy brak kolumn, karta pozostaje w archiwum, dopóki użytkownik nie utworzy i nie wskaże kolumny.

### US4 — Plan dnia i skupienie

- **US4-AC1** — Własne zadanie pojawia się po przypięciu w tej samej sekcji co przypięte To Do z Habitiki. Przy dwóch przypiętych To Do i jednej własnej karcie dodanie czwartego priorytetu wymaga zwolnienia miejsca. Po odpięciu można przypiąć inny priorytet.
- **US4-AC2** — Własną kartę można utworzyć, przypiąć i użyć do uruchomienia Pomodoro na koncie bez skonfigurowanej Habitiki.
- **US4-AC3** — Użytkownik może uruchomić Pomodoro dla własnej karty. Zakończona faza pracy zapisuje czas przy tej karcie. Osobna akcja „Ukończ” po Pomodoro lub w planie dnia przenosi kartę do wskazanej kolumny, co widać na tablicy po ponownym otwarciu.
- **US4-AC4** — Gdy żadna kolumna nie jest wskazana jako ukończona, akcja „Ukończ” dla własnej karty jest niedostępna ze wskazówką, gdzie skonfigurować kolumnę. Użytkownik nadal może uruchomić i zakończyć Pomodoro.
- **US4-AC5** — W planie zawierającym zadania z obu źródeł ukończenie własnej karty aktualizuje właściwą kartę na tablicy, a ukończenie To Do aktualizuje właściwe zadanie Habitica.

## Szczegóły do ustalenia podczas projektowania

- Miejsce wejścia do wspólnego widoku „Dzisiaj”, pozycja karty w kolumnie po przeniesieniu i układ edytora na telefonie.
- Zachowanie przypięcia po przywróceniu z archiwum, obsługa archiwizacji podczas trwającego Pomodoro, formaty i limity obrazków oraz sposób prezentacji zapisanych sesji w raportach. Zakres obejmuje przypisanie sesji do karty i wspólny panel Pomodoro.
- `ngx-editor` jest kandydatem do sprawdzenia podczas planowania. Dokumentacja opisuje listy, obrazki i rozszerzenia. Z tej dokumentacji nie wynika gotowy interfejs do przestawiania całych bloków. Przy wyborze biblioteki trzeba sprawdzić ten scenariusz, wklejanie obrazka ze schowka i zgodność wybranej wersji z Angular 21 używanym w projekcie. Wydanie `ngx-editor` 19.0.0 wymaga Angular 22 lub nowszego. [Dokumentacja paska narzędzi](https://sibiraj-s.github.io/ngx-editor/menu/) · [Informacje o wydaniach](https://github.com/Sibiraj-S/ngx-editor/releases) · [Zależności projektu](../../package.json)
