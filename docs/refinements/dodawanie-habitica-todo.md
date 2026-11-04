# Dodawanie osobistego To Do w Habitice

**Status** — doprecyzowany  
**Data** — 2026-11-04

## Problem i cel

Użytkownik przegląda zadania Habitica w aplikacji, a nowe To Do zakłada obecnie bezpośrednio w Habitice. Dodawanie z poziomu listy pozwoli mu zapisać zadanie wraz z potrzebnymi ustawieniami w jednym formularzu.

## User story

**US1** — Jako użytkownik z połączonym kontem Habitica chcę dodać osobiste To Do i ustawić jego opcje przed zapisem, aby zaplanować zadanie bez opuszczania aplikacji.

## Zakres i zachowanie

W zakładce **To Do** na ekranie **Habitica → Zadania** przycisk **Dodaj To Do** otwiera modal tworzenia osobistego zadania. Zakres obejmuje tworzenie osobistych To Do oraz wybór istniejących tagów z połączonego konta. Punktem odniesienia dla pól jest webowy formularz Habitiki.

| Pole | Zachowanie |
| --- | --- |
| Tytuł | Jedyne pole wymagające uzupełnienia. Pusty tytuł i tytuł z samych białych znaków blokują zapis. |
| Notatki | Opcjonalna treść zadania. |
| Checklista | Opcjonalna. W modalu można dodawać i usuwać pozycje, zmieniać ich treść i kolejność oraz zaznaczać i odznaczać ich ukończenie. |
| Trudność | Bardzo łatwe, Łatwe, Średnie lub Trudne. Domyślnie Łatwe. |
| Termin | Opcjonalna data kalendarzowa. Wybrany termin można wyczyścić przed zapisem. |
| Tagi | Wybór z wszystkich istniejących tagów połączonego konta, również tych, które nie występują na widocznej liście zadań. Można wybrać zero, jeden lub kilka tagów. |
| Atrybut postaci | Wybór siły, inteligencji, percepcji lub kondycji. Pole jest dostępne, gdy w Habitice działa automatyczny przydział punktów według zadań. |
| Alias zadania | Opcjonalny krótki identyfikator. Pole jest dostępne, gdy w Habitice włączono tryb deweloperski. |

Po potwierdzonym zapisie aplikacja zamyka modal i odświeża listę **To Do**, zachowując filtry, wyszukiwanie i sortowanie. Nowe zadanie pojawia się na liście, jeżeli spełnia aktywne filtry. Jest zapisane na połączonym koncie Habitica jako otwarte To Do.

Jeśli zapis się nie powiedzie, modal pozostaje otwarty, pokazuje komunikat i zachowuje wprowadzone wartości, aby użytkownik mógł poprawić dane lub spróbować ponownie.

Jeśli użytkownik wybierze **Anuluj** po wprowadzeniu zmian, formularz pyta o ich odrzucenie. Potwierdzenie zamyka modal i porzuca zmiany. Powrót do formularza zachowuje dane.

## Kryteria akceptacji

1. **US1-AC1** — W zakładce **To Do** na ekranie **Habitica → Zadania** przycisk **Dodaj To Do** otwiera modal nowego zadania z domyślną trudnością **Łatwe**.
2. **US1-AC2** — Próba zapisu z pustym tytułem lub samymi białymi znakami jest zablokowana. Podanie samego poprawnego tytułu wystarcza do utworzenia otwartego To Do o trudności **Łatwe** na połączonym koncie Habitica.
3. **US1-AC3** — Gdy użytkownik poda notatki, termin, trudność i wybierze kilka istniejących tagów, zapisane zadanie ma wybrane wartości. Wybór tagów obejmuje również tagi nieprzypisane do żadnego To Do na liście.
4. **US1-AC4** — Gdy użytkownik doda pozycje checklisty, zmieni ich kolejność lub zaznaczy wykonanie, w zapisanym To Do pozostają pozycje w końcowej kolejności z wybranymi stanami ukończenia. Usunięte w formularzu pozycje są pomijane.
5. **US1-AC5** — Każde pole zaawansowane jest dostępne w warunkach podanych w tabeli. Ustawiony atrybut lub podany alias zapisuje się wraz z To Do.
6. **US1-AC6** — Po udanym zapisie modal się zamyka, a lista odświeża się z dotychczasowymi filtrami, wyszukiwaniem i sortowaniem. Zadanie spełniające te warunki staje się widoczne bez ręcznego odświeżania.
7. **US1-AC7** — Po błędzie zapisu użytkownik widzi komunikat, a modal zachowuje wpisane dane i pozwala ponowić zapis.
8. **US1-AC8** — Po wybraniu **Anuluj** w zmienionym formularzu użytkownik może wrócić do edycji z zachowanymi danymi lub potwierdzić odrzucenie i zamknąć modal bez utworzenia To Do.

## Materiały

- [Ekran zadań Habitica w aplikacji](../../src/app/pages/habitica-tasks/habitica-tasks.component.html)
- [Webowy formularz Habitiki](https://github.com/HabitRPG/habitica/blob/develop/website/client/src/components/tasks/taskModal.vue)
- [Webowa checklista Habitiki](https://github.com/HabitRPG/habitica/blob/develop/website/client/src/components/tasks/modal-controls/checklist.vue)
- [Dokumentacja tworzenia zadania w Habitice](https://apidoc.habitica.com/#api-Task-CreateUserTasks)
