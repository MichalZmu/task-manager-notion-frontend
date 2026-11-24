# Przegląd powtarzalnych elementów interfejsu

Zakres: szablony Angulara w `src/app`, ze szczególnym uwzględnieniem formularzy.
Przegląd dotyczy współdzielenia prezentacji i interakcji; reguły biznesowe i wywołania
API powinny pozostać w komponentach funkcjonalnych lub serwisach.

## Powtarzalne pola formularzy

Znaleziono **9 pól wyboru w 6 komponentach**:

| Komponent                       | Zastosowanie             | Zachowanie wymagające zachowania                                                    |
| ------------------------------- | ------------------------ | ----------------------------------------------------------------------------------- |
| `pages/my-tasks/card-fields`    | Priorytet                | Pusta wartość oznacza brak priorytetu; etykieta, tooltip i blokada przez `fieldset` |
| `components/task-details`       | Trudność                 | Wartość potwierdzona przez serwer pozostaje widoczna w trakcie zapisu i po błędzie  |
| `components/habitica-todo-form` | Trudność, atrybut        | Reactive Forms; trudność jest liczbą, a nie tekstem                                 |
| `pages/habitica-tasks`          | Tag, sortowanie          | Dynamiczne tagi; pusta wartość usuwa filtr                                          |
| `pages/statistics-page`         | Zakres, sposób agregacji | Powiązanie `ngModel` z sygnałami widoku                                             |
| `pages/my-tasks/task-archive`   | Kolumna docelowa         | Natywna walidacja `required`, odczyt wybranej kolumny przy wysłaniu formularza      |

Wzorce formularzy korzystają teraz ze współdzielonego `FormFieldComponent`.
Komponent renderuje widoczną etykietę, opcjonalny `InfoTooltipComponent`, tekst
pomocniczy i błąd, a natywny `input`, `select` lub `textarea` pozostaje
projekcją. Dzięki temu Angular Forms, walidacja HTML, `fieldset[disabled]`,
wartości liczbowe `[ngValue]` i natywne zdarzenia nadal należą do formularza.

```html
<app-form-field
  #priorityField
  [controlId]="prefix + '-priority'"
  label="Priorytet"
  helpLabel="Jak działa priorytet karty"
  helpText="Opis wyboru"
>
  <select
    [id]="prefix + '-priority'"
    [value]="values.priority ?? ''"
    [attr.aria-describedby]="priorityField.describedBy()"
    (change)="priority($any($event.target).value)"
  >
    <option value="">Bez priorytetu</option>
    <option value="high">Wysoki</option>
  </select>
</app-form-field>
```

- Wymagane `controlId` i `label` generują programowo powiązaną etykietę.
- Opcjonalne `helpText`, `hint` i `error` tworzą identyfikatory `-help`, `-hint`
  i `-error`. `describedBy()` zwraca tylko identyfikatory elementów aktualnie
  wyrenderowanych; przypisz wynik do `aria-describedby` kontrolki.
- Kontrolka i jej Angular Forms binding są w widoku korzystającym. Komponent
  nie implementuje `ControlValueAccessor` ani własnego API opcji.
- Migracja obejmuje priorytet karty, trudność i atrybut Habitiki, filtry tagu
  i sortowania, zakres oraz widok statystyk, kolumnę archiwizacji, pola logowania
  i rejestracji, ustawienia celów/integracji oraz długości faz Pomodoro.

## Pozostałe powtórzenia i rekomendacje

Poniższe elementy są propozycjami kolejnych zmian, a nie częścią bieżącej
refaktoryzacji selectów.

| Priorytet | Dowody w kodzie                                                                                                                                      | Proponowany komponent                                                                        | Granica odpowiedzialności                                                                                                                                                              |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Średni    | `pages/my-tasks/card-fields/card-fields.component.html`: formularze zmiany nazwy pola/tagu i dodawania pola/tagu                                     | `NameFormComponent` z wartością, limitem długości, etykietą akcji i zdarzeniem zatwierdzenia | Konfiguracja tagów, potwierdzanie usunięcia i HTTP pozostają w `CardFieldsComponent`; warto rozważyć rozszerzenie istniejącego `TaskDraftFormComponent`, jeśli API pozostanie czytelne |
| Średni    | `pages/notion-tasks/notion-tasks.component.html`: dwa zbiory przycisków filtrujących status i priorytet                                              | `FilterGroupComponent` z opcjami, wybraną wartością i zdarzeniem zmiany                      | Filtrowanie danych pozostaje w widoku; należy zachować dostępne nazwy i przekazywać wybór przez `aria-pressed`                                                                         |
| Niski     | `components/task-list`, `components/focus-statistics`, `components/task-progress`, `pages/statistics-page`: komunikaty ładowania, błędu i ponowienia | Mały `FeedbackComponent` z projekcją akcji, jeśli zostaną ujednolicone style                 | Nie scalać pobierania danych; odróżniać `role=status` od `role=alert` i unikać wielokrotnych ogłoszeń                                                                                  |

## Istniejące elementy do dalszego wykorzystania

- `ButtonComponent` — wspólne warianty przycisków na natywnych elementach.
  Logowanie, rejestracja i ustawienia nadal mają własne style części przycisków;
  ich migracja wymaga sprawdzenia rozmiaru i stanu zapisu w tych widokach.
- `InfoTooltipComponent` — `FormFieldComponent` używa go do ujednolicenia
  etykiety i opcjonalnej pomocy przy polu.
- `TaskDraftFormComponent` — już współdzielony przy dodawaniu kolumny i karty.
- `TaskListComponent` oraz `TableComponent` — istniejące prezentacje list i tabel.
  Mają różne interakcje, więc sam wspólny tag HTML nie uzasadnia ich łączenia.

Nie ma potrzeby budowania osobnych komponentów dla każdego natywnego `input`,
`label` czy krótkiego komunikatu. Największą korzyść daje współdzielenie całego
powtarzalnego wzorca wraz z jego dostępnością i zachowaniem.
