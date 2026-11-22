# Pola kart w „Moich zadaniach”

Status: **zaimplementowane i zweryfikowane lokalnie**, 2026-11-22.

Źródło: [wymagania pól kart](../../refinements/pola-kart.md). Zmiana obejmuje frontend i sąsiedni backend `task-manager-notion`.

## Działanie

- Szczegóły karty: termin z opcjonalną godziną, priorytet niski/średni/wysoki i estymata w godzinach oraz minutach. Wartości można wyczyścić. Priorytet nie zmienia przypięć w widoku „Dzisiaj”.
- Wartości zapisują się automatycznie razem z tytułem i blokami, z dotychczasową kontrolą wersji, komunikatem niezapisanych zmian i ponowieniem po błędzie. Niepoprawna estymata blokuje zapis i zamknięcie ze stanem sukcesu.
- „Ustawienia pól” na tablicy i „Zarządzaj polami i tagami” na karcie używają wspólnego komponentu `CardFieldsComponent`. Można tworzyć, zmieniać nazwy i usuwać pola oraz ich tagi. Karta obsługuje wielokrotny wybór; odpięcie tagu nie usuwa go z konfiguracji.
- Zmiany nazw zachowują identyfikatory i przypisania. Konfiguracja synchronizuje się między otwartymi komponentami bieżącego konta.
- Backend sprawdza użycie przed usunięciem. Używane pola i tagi wymagają potwierdzenia; anulowanie nie zmienia danych. Potwierdzenie usuwa przypisania również z kart w archiwum, zachowując pozostałe pola, treść i wartości.
- Zapis karty i zmiany konfiguracji korzystają ze wspólnej transakcji tablicy. Równoległy zapis nie może odtworzyć usuniętych odwołań.
- Wykorzystano istniejący `ButtonComponent`, panel `TaskSidebarComponent`, globalne kontrolki i semantyczne tokeny. Bez nowych zależności.

## API i zgodność

- `GET /api/my-tasks/fields` zwraca `{ fields: [{ id, name, tags: [{ id, name }] }] }` dla zalogowanego właściciela.
- `POST /api/my-tasks/fields` przyjmuje akcje `addField`, `renameField`, `deleteField`, `addTag`, `renameTag`, `deleteTag`. Usunięcie używanej definicji bez `confirm: true` zwraca `409 CONFIRM_DELETE` i nie zmienia danych.
- Odczyt i zapis `/cards/:cardId/content` rozszerzono o `planning`: `dueDate`, `dueTime`, `priority`, `estimateMinutes` oraz `tags: [{ fieldId, tagIds }]`.
- Data i godzina są zapisane jako data kalendarzowa i opcjonalna godzina, bez konwersji daty na UTC. Estymata jest całkowitą liczbą minut.
- Starsze karty otrzymują puste wartości przy odczycie. Starszy klient pomijający `planning` zachowuje obecne wartości. Utworzenie karty nadal wymaga wyłącznie tytułu i wskazania kolumny.
- Nie jest potrzebna migracja danych ani nowy indeks. Obowiązuje istniejące wymaganie MongoDB z obsługą transakcji. Do uruchomienia zmiany należy wdrożyć backend przed frontendem.

## Weryfikacja

- Frontend: `npx tsc --noEmit -p tsconfig.spec.json`, **140/140** testów ChromeHeadless oraz produkcyjny build i kontrola artefaktu — poprawnie. Pozostają istniejące ostrzeżenia budżetów SCSS pulpitu i statystyk.
- Nowy test interfejsu obejmuje automatyczny zapis planowania wraz z treścią, wielokrotny wybór, błąd i ponowienie zapisu, zmianę estymaty z 45 na 90 minut oraz czyszczenie wartości.
- Backend: `npm run check`, **70/70** testów jednostkowych/routerów, **15/15** testów integracyjnych (w tym zagnieżdżone scenariusze) oraz build — poprawnie.
- Nowy test API na odizolowanej MongoDB obejmuje starsze dokumenty i klientów, zachowanie wartości po odczycie, walidację daty/godziny/estymaty, izolację kont, nazwy i przypisania tagów, potwierdzenie/anulowanie, czyszczenie dwóch kart w tym jednej zarchiwizowanej oraz wyścig zapisu i usunięcia pola.
- Podgląd przeglądarkowy korzystał wyłącznie z jednorazowej bazy testowej: odtworzenie zapisanych pól po ponownym otwarciu, utworzenie pola/tagu z ustawień i dostęp na karcie, zmiana nazwy wybranego tagu i anulowanie usunięcia. Przy szerokości **320 px** panel miał `scrollWidth = clientWidth = 301`, a strona `scrollWidth = clientWidth = 320`.
- [Widok desktopowy](desktop.jpg), [widok 320 px](mobile.jpg). Dane na zrzutach są demonstracyjne. Nie przeprowadzano wdrożenia ani testu na danych użytkownika; powiększenie 400% i pełny audyt dostępności pozostają poza wykonaną kontrolą.

## Korekta kontrolek — 2026-11-22

Estymata korzysta z jednego pola tekstowego. Przyjmuje np. `45 min`, `1h 30min`, `1:30` lub `90` (sama liczba oznacza minuty); pusty wpis usuwa wartość. Zapis następuje po zatwierdzeniu Enterem albo opuszczeniu pola, a niepoprawny format pokazuje błąd przy kontrolce. Format zapisu API nadal jest całkowitą liczbą minut.

Strzałka priorytetu ma osobną ikonę SVG z odsunięciem zgodnym z tokenem `--space-3`. Kontener dopasowuje się do wysokości kontrolki. W rzeczywistym widoku Chrome potwierdzono wysokość kontrolki i kontenera 44 px oraz różnicę środków ikony i kontrolki 0 px; wcześniejszy kontener miał 58 px przy kontrolce 44 px.

Kontrola typów, **142/142** testów frontendu oraz produkcyjny build z kontrolą artefaktu przeszły. [Aktualny widok pól w aplikacji](planning-controls.jpg). Weryfikacja wizualna nie zmieniała wartości zapisanych na otwartej karcie.
