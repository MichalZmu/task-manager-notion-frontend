# Task Manager · Design System 1.0

Zaimportuj plik `task-manager-design-system.penpot` do projektu w Penpocie. Strona **Task Manager · Design System** zawiera fundamenty, komponenty i trzy makiety. W panelu **Assets** są lokalne komponenty i style typografii. W panelu **Tokens** są aktywne zestawy **01 Foundations**, **02 Light** i **03 Components**.

## Kierunek wizualny

Z [briefu](../docs/design-system/design-brief/design-idea.md) przejęto dwa rozwiązania. Pierwsza referencja porządkuje treść w sekcje z własnym nagłówkiem i grupą działań. Druga podpowiada powtarzalne kafelki do szybkiego porównywania wskaźników. W projekcie zachowano jasne powierzchnie, Roboto i fiolet marki `#4F2A93`. Fiolet łączy nawigację, główną akcję i zaznaczenie. Kolory statusów pełnią funkcję informacyjną, a etykiety przekazują ich znaczenie również bez koloru.

Decyzje oparto na [zasadach projektu](../docs/design-system/best-practices/best-practices.md). Zakres 1.0 obejmuje jasny motyw. Warstwa semantyczna oddziela role od surowych wartości, co pozwala później przygotować osobny zestaw dla innego motywu.

## Zasady użycia

| Obszar | Reguła |
| --- | --- |
| Tokeny | Przykładowy łańcuch to `palette.violet.700` → `action.primary` → `button.primary.fill`. Powierzchnie, tekst, statusy i fokus dobieraj według roli. |
| Typografia | Roboto 400 i 700. Tytuł strony 32/37, sekcja 24/30, kafelek 18/24, tekst 16/24, pomoc 14/20, metadane 12/16, metryka 36/40. Rozmiar 48 jest stylem ekspozycyjnym. Dla porównywanych metryk przewidź cyfry tabularyczne. |
| Przestrzeń | Skala 4, 8, 12, 16, 24, 32, 48 px. Stosuj 8 px między etykietą i polem, 24 px jako standardowy padding karty i 32–48 px między niezależnymi sekcjami. Przy 320 px użyj 12 px marginesu i jednej kolumny. |
| Kształt i warstwy | Promienie 8 px dla pól, 10 dla przycisków, 12 dla kafelków i 16 dla paneli. Karta ma dyskretny separator. Menu i dialogi mogą wykorzystywać odpowiednio istniejące `--shadow-md` i `--shadow-panel-lg`. |
| Akcje i fokus | Jedna główna akcja na sekcję. Przyciski i samodzielne cele dotykowe projektuj na 44 × 44 px lub więcej. Checkbox w wierszu ma znak 20 px, a etykieta powiększa obszar aktywny. Przycisk ma obrys fokusu 2 px z odstępem 3 px. W polu tekstowym pojedynczy fioletowy obrys 2 px zastępuje domyślną ramkę. Użyj przycisku do akcji i linku do nawigacji. |
| Formularze i feedback | Pole zawsze ma etykietę. Błąd wskazuje poprawkę przy polu, a stan zapisu blokuje kolejne wysłanie. Po potwierdzeniu serwera pokaż sukces. Komunikaty asynchroniczne ogłaszaj w odpowiednim obszarze statusu. |
| Kafelki i wykresy | Kafelek ma nazwę, wartość i kontekst. Wyrównuj porównywalne wartości. Wykres ma podpisy, jawne wartości i odpowiednik tekstowy. Na wąskim ekranie zachowaj kolejność informacji po przejściu do jednej kolumny. |
| Klawiatura i ruch | Kolejność Tab zgodna z kolejnością czytania. Dialog przejmuje fokus, zamyka się przez Escape i oddaje fokus do wyzwalacza. Podstawowe ikony pochodzą z zestawu aplikacji, a akcje ikonowe mają dostępne nazwy. Zbędny ruch usuń przy `prefers-reduced-motion`. |

## Powiązanie z frontendem

| Wzorzec | Punkt odniesienia | Zakres ewentualnego wdrożenia |
| --- | --- | --- |
| Kolor, font, fokus | `src/assets/scss/_variables.scss`, `src/styles.scss` | Zachować Roboto, fiolet i jasne powierzchnie. Dodać aliasy ról oraz mocniejszy obrys pola i kontrastowy placeholder. Obecny globalny fokus ma już obrys 2 px i odstęp 3 px. |
| Przyciski, pola, dialog | `src/assets/scss/myPreset.ts`, `src/app/app.config.ts`, `src/app/components/habitica-todo-form/` | Ujednolicić warianty PrimeNG i stany pól w istniejącym formularzu. Zachować integrację selektora tagów z dialogiem. |
| Sekcje i nawigacja | `src/app/layouts/main-layout/`, `src/app/components/navigation/` | Zachować punkty wejścia. Zastosować wspólną hierarchię i stan aktualnego widoku. |
| Kafelek KPI, postęp i wykres | `src/app/pages/dashboard/`, `src/app/pages/statistics-page/`, `src/app/components/focus-statistics/` | Wykorzystać istniejące metryki i siatki. Ujednolicić układ etykieta → wartość → kontekst, odstępy oraz tekstowe objaśnienia danych. |
| Wiersz i status | `src/app/components/task-list/`, `src/app/components/tasks-list-dash/`, `src/app/components/table/` | Zachować interakcje list i tabel. Ujednolicić czytelną etykietę, obszar aktywny i stany zadania. |

## Sprawdzenie projektu

Obliczono kontrast 20 par tokenów. Biały tekst na głównym fiolecie ma **10,07:1**, tekst pomocniczy na białym **7,58:1**, tekst statusów na przypisanych tłach **5,91–6,88:1**. Obrys pola ma **3,64:1** na bieli i **3,25:1** na tle aplikacji. Fokus ma **5,98–7,10:1** na sprawdzonych powierzchniach. Dane na makietach są demonstracyjne.

Makiety mają szerokości 1280 i 320 px. Zakres kontroli obejmuje statyczny układ i kolory. Obsługa klawiatury, powiększenie 400%, technologie asystujące oraz zachowanie podczas żądań sieciowych wymagają sprawdzenia po wdrożeniu.
