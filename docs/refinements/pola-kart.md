# Pola kart w „Moich zadaniach”

**Status** `doprecyzowany`

**Data** 2026-11-10

## Problem i cel

Właściciel tablicy chce po otwarciu zadania sprawdzić, do kiedy ma je wykonać, jak ważne jest i ile czasu na nie przewiduje. Chce też wielokrotnie używać tych samych etykiet, np. wybierać projekt albo nagrodę z własnej listy. Obecnie karta ma tytuł, treść i status wynikający z kolumny. [Dotychczasowe wymagania „Moich zadań”](moje-zadania.md)

## User stories

- **PK-US1 — Dane do planowania.** Jako właściciel tablicy chcę ustawiać termin, priorytet i estymatę w szczegółach karty, aby móc zaplanować wykonanie zadania.
- **PK-US2 — Własne pola typu tag.** Jako właściciel tablicy chcę tworzyć nazwane pola z osobnymi listami tagów i przypisywać kilka wartości z każdej listy, aby opisywać karty według własnych kategorii i korzystać ze wspólnych etykiet.

## Zakres i zachowanie

### Termin, priorytet i estymata

- Termin to data z opcjonalną godziną. Można zapisać samą datę, dodać lub usunąć godzinę oraz wyczyścić cały termin.
- Priorytet można ustawić na poziom niski, średni lub wysoki. Pole można wyczyścić. Poziom priorytetu jest zapisywany przy karcie. Przypięcie do „Trzech priorytetów” w widoku „Dzisiaj” jest osobną akcją.
- Estymata to przewidywany czas pracy podany w godzinach i minutach. Można ustawić np. 45 minut lub 1 godzinę i 30 minut, a także wyczyścić wartość.
- Wszystkie nowe pola są opcjonalne. Starsze karty otwierają się z pustymi wartościami. Użytkownik może nadal utworzyć kartę, podając tytuł w istniejącym formularzu, i uzupełnić pola później.
- Wartości pól można przeglądać i edytować w szczegółach karty.

### Konfigurowalne pola typu tag

- Użytkownik może dodać dowolną liczbę pól typu tag, nadać każdemu własną nazwę i zdefiniować dla niego osobną listę dostępnych wartości. Definicje pól i listy są wspólne dla kart w „Moich zadaniach” danego konta. Przypisania są ustawiane osobno dla każdej karty.
- Z ustawień tablicy i ze szczegółów karty można dodawać, zmieniać nazwy i usuwać zarówno pola, jak i tagi. W obu miejscach edytuje się tę samą konfigurację.
- W szczegółach karty użytkownik może wybrać kilka tagów z listy danego pola, odpiąć wybrany tag lub pozostawić pole puste. Odpięcie tagu od karty pozostawia go na liście pola.
- „Nagroda” jest przykładem pola typu tag. Użytkownik może dodać do niego np. „Kawa” i „Odcinek serialu”, a następnie przypisać te wartości do dowolnych kart.
- Przed usunięciem używanego pola lub tagu aplikacja informuje, że operacja usunie też przypisania z kart, i prosi o potwierdzenie. Usunięcie tagu usuwa tylko jego przypisania. Usunięcie pola usuwa jego listę wartości i wszystkie przypisania tego pola. Anulowanie zachowuje konfigurację i przypisania.
- Zakres obejmuje szczegóły kart i konfigurację pól w ustawieniach tablicy. Hierarchię kart odłożono.

## Kryteria akceptacji

### PK-US1 — Dane do planowania

- **PK-US1-AC1** — Starsza karta otwiera się z zachowanym tytułem i treścią oraz pustymi polami. Nową kartę można utworzyć, podając sam tytuł.
- **PK-US1-AC2** — Użytkownik zapisuje samą datę, później dodaje godzinę, następnie usuwa samą godzinę, a na końcu czyści cały termin. Po ponownym otwarciu karty widzi ostatnią zapisaną wartość na każdym etapie.
- **PK-US1-AC3** — Użytkownik ustawia niski, średni lub wysoki priorytet, zmienia go i czyści. Po ponownym otwarciu karty widzi ostatnią zapisaną wartość na każdym etapie. Przypięcie w „Dzisiaj” wykonuje osobną akcją.
- **PK-US1-AC4** — Użytkownik ustawia estymatę na 45 minut, zmienia ją na 1 godzinę i 30 minut, a potem ją czyści. Każda zapisana wartość jest widoczna po ponownym otwarciu karty.
- **PK-US1-AC5** — Po edycji wartości w szczegółach karty aplikacja zapisuje zmianę automatycznie. Przy nieudanym zapisie pokazuje błąd i stan niezapisanych zmian.

### PK-US2 — Własne pola typu tag

- **PK-US2-AC1** — Użytkownik tworzy w ustawieniach pole „Projekt” z tagami „Dom” i „Praca”, a w szczegółach karty pole „Nagroda” z tagami „Kawa” i „Odcinek serialu”. Oba pola są dostępne w ustawieniach i na innej karcie, a każde pokazuje własną listę wartości.
- **PK-US2-AC2** — Użytkownik przypisuje karcie oba tagi z pola „Nagroda”. Po ponownym otwarciu widzi oba. Może odpiąć jeden lub oba, a odpięte wartości pozostają dostępne na liście. Inne karty zachowują swoje przypisania.
- **PK-US2-AC3** — Użytkownik zmienia nazwę pola lub tagu z jednego miejsca konfiguracji i widzi nową nazwę w drugim oraz na kartach, na których wartości były już przypisane.
- **PK-US2-AC4** — Użytkownik rozpoczyna usuwanie tagu używanego na dwóch kartach. Po anulowaniu tag i oba przypisania nadal istnieją. Po potwierdzeniu tag znika z listy oraz z obu kart, a pozostałe tagi i ich przypisania są zachowane.
- **PK-US2-AC5** — Po potwierdzeniu usunięcia pola używanego na kartach jego lista wartości i przypisania znikają. Pozostałe pola, ich wartości i przypisania są nadal dostępne.

## Przyjęte zasady interakcji

- Zmiany wartości w szczegółach karty zapisują się automatycznie i korzystają z tego samego stanu zapisu co tytuł i treść. [Istniejące szczegóły karty](../../src/app/pages/my-tasks/card-details/card-details.component.html)
- Zmiana nazwy pola lub tagu zachowuje dotychczasowe przypisania.
