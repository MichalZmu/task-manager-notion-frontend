# Konwencje kodowania w Angularze

Przy edycji istniejącego pliku zachowaj jego konwencje. W nowym kodzie dobieraj nazwy i strukturę zgodnie z sąsiednimi plikami oraz poniższymi wskazówkami. [Angular Coding Style Guide](https://angular.dev/style-guide)

## Nazwy i struktura plików

- Zapisuj nazwy plików w `kebab-case`. Dobieraj nazwę do głównej klasy albo wspólnej odpowiedzialności kodu. Zamiast ogólnego `utils.ts` użyj nazwy opisującej zadanie pliku, np. `format-task-duration.ts`.
- Trzymaj klasę komponentu, szablon, style i test jednostkowy w tym samym katalogu. Zachowaj wspólny rdzeń nazwy, np. `focus-panel.component.ts`, `focus-panel.component.html`, `focus-panel.component.scss` i `focus-panel.component.spec.ts`. Dodatkowy plik stylów nazwij według jego przeznaczenia.
- Kod aplikacji umieszczaj w `src/`, a skrypty narzędziowe i konfigurację projektu poza nim. Punktem wejścia aplikacji jest `src/main.ts`.
- Grupuj pliki związane z jedną funkcją blisko siebie. W istniejących częściach frontendu zachowuj podział repozytorium na `pages/`, `components/` i `services/`. W obrębie większej funkcji wydzielaj podkatalogi według odpowiedzialności.
- Poświęć plik jednej odpowiedzialności. Zwykle oznacza to jeden komponent, jedną dyrektywę lub jeden serwis. Drobne klasy mogą zostać razem, jeśli realizują tę samą funkcję i łatwiej je zrozumieć w jednym miejscu.

## Wstrzykiwanie zależności

- W nowym kodzie preferuj `inject()` w inicjalizatorach pól, np. `private readonly tasksService = inject(TasksService)`. Zależność, jej typ i przypisanie są wtedy widoczne w jednej deklaracji.
- Gdy edytujesz klasę korzystającą z wstrzykiwania przez konstruktor, zachowaj spójny sposób deklarowania jej zależności.

## Komponenty i dyrektywy

- Stosuj prefiks projektu `app`. Selektor elementu zapisuj z łącznikami, np. `app-focus-panel`, a selektor atrybutowy dyrektywy w `camelCase`, np. `[appTooltip]`.
- Nadaj wejściom nazwy opisujące przekazywane dane, np. `taskId`. Wyjścia nazwij według zdarzenia, np. `taskSaved`. Grupuj wstrzyknięte zależności, wejścia, wyjścia i zapytania Angulara nad metodami klasy.
- Ogranicz komponenty i dyrektywy do prezentacji oraz obsługi interakcji. Walidację domenową i przekształcenia danych wydzielaj, gdy mają sens niezależnie od widoku.
- Używaj `protected` dla pól i metod przeznaczonych wyłącznie dla szablonu. Oznacz przez `readonly` pola tworzone przez `input()`, `model()`, `output()` i zapytania, np. `viewChild()`. W API z dekoratorami stosuj tę zasadę do `@Output` i zapytań. Pole z `@Input` pozostaw zapisywalne. `readonly` chroni przypisanie pola. Wartość zapisywalnego sygnału nadal można aktualizować przez jego API.

## Szablony i obsługa zdarzeń

- Zostaw w szablonie proste warunki i wiązania. Złożone wartości pochodne obliczaj w TypeScripcie, np. przez `computed()` dla danych opartych na sygnałach.
- Preferuj wbudowane wiązania `[class.nazwa]`, `[style.właściwość]`, `[class]` i `[style]` zamiast `ngClass` i `ngStyle`.
- Nazywaj metody według akcji, którą wykonują. Dla skrótów klawiaturowych używaj modyfikatorów zdarzeń Angulara, np. `(keydown.control.enter)="saveTask()"`. Jeśli jeden handler obsługuje wiele kombinacji, może delegować do metod nazwanych według poszczególnych akcji.

```html
<button type="button" [class.is-selected]="isSelected()" (click)="selectTask()">
  Wybierz zadanie
</button>
```

## Cykl życia

- W hookach cyklu życia zostaw wywołania metod, których nazwy opisują wykonywaną pracę. Przykładowo `ngOnInit()` może wywołać `loadTask()`.
- Implementuj interfejs odpowiadający użytemu hookowi, np. `OnInit` dla `ngOnInit()`. TypeScript sprawdzi sygnaturę i nazwę metody.
