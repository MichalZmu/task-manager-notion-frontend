# Plan i wiedza z implementacji

Ten plik w katalogu skilla jest wzorem do inicjalizacji
`<katalog-projektu>/references/implementation-knowledge.md`. Podczas pracy
czytaj i stosuj wersję z projektu aplikacji; możesz ją dostosować do jego konwencji.

## Wybierz dokumenty projektu

Wszystkie poniższe ścieżki odnoszą się do projektu aplikacji, nad którym pracujesz.
Nie zapisuj jego planów ani wniosków w katalogu skilla lub repozytorium źródłowym
`cookie-sdlc`.

1. Wykorzystaj plan wskazany przez użytkownika albo istniejący plan tej samej
   zmiany, np. wynik `decompose-tasks`. Przeczytaj go przed aktualizacją.
2. Jeśli planu brakuje, użyj katalogu planów przyjętego w projekcie; domyślnie
   `docs/tasks/<temat>.md`. Dla innej zmiany o tej samej nazwie wybierz inną nazwę.
3. Indeks odszukaj według instrukcji projektu; domyślnie to
   `docs/implementation-notes.md`. Utwórz go przy pierwszym istotnym wniosku,
   wykorzystując `assets/implementation-notes.md` z katalogu skilla
   `change-delivery`, jeśli brak istniejącego odpowiednika. Ścieżkę do tego wzoru
   licz względem `SKILL.md`, nie względem tego dokumentu. Nie nadpisuj zastanych
   dokumentów wzorem.

Zapisz cel, zakres, etapy, rezultaty i kryteria odbioru oraz bieżący stan pracy.
Przy aktualizacji zachowaj identyfikatory zadań, ustalenia, uwagi człowieka,
status akceptacji etapu i licznik poprawek kodera. Gotowość planu do implementacji
nie oznacza wykonania zadań ani akceptacji etapu.

## Zapisuj wnioski na bieżąco

Utrwalaj obserwacje przydatne w dalszej pracy: potwierdzone ograniczenia,
powtarzalne rozwiązania, uzasadnienia wyborów i usprawnienia poza zakresem.
Pomijaj dziennik czynności i spekulacje bez związku z kodem. Nie wymagaj wpisu,
gdy etap nie przyniósł istotnej obserwacji.

W planie dodaj sekcję `Wnioski z implementacji`. Każdemu wpisowi nadaj stabilne
ID, np. W1, unikalne w tym planie, oraz kotwicę `wniosek-w1`. Tożsamość wpisu
stanowi ścieżka planu i ID; różne plany mogą mieć własne W1. Kotwicy nie zmieniaj
przy zmianie tytułu. Przykład jest ilustracją formatu, nie rzeczywistym wnioskiem:

```markdown
## Wnioski z implementacji

<a id="wniosek-w1"></a>
### W1 — Wspólna obsługa stanu formularza

- Obszar: formularze / komponenty współdzielone.
- Powiązanie: T2, etap 1.
- Obserwacja: dwa formularze powtarzają obsługę zapisu i błędów.
- Dowody: [formularz A](../../src/forms/a.ts), [formularz B](../../src/forms/b.ts).
- Propozycja: sprawdzić różnice wymagań przed wydzieleniem wspólnego komponentu.
- Status: otwarty.
- Rozstrzygnięcie: poza zakresem bieżącej zmiany; propozycja do oceny.
```

Podawaj rzeczywiste ścieżki i dowody; nie kopiuj przykładowych plików. Odnośniki
w planie licz względem jego katalogu. Oddziel obserwację od hipotezy rozwiązania.
Samo podobieństwo kodu nie przesądza o potrzebie wspólnej abstrakcji.

## Rozróżniaj statusy

| Status | Znaczenie |
|---|---|
| `otwarty` | Obserwacja lub propozycja wymaga oceny; nie jest obowiązującą zasadą. |
| `przyjęty` | Rozwiązanie lub ustalenie przyjęto w ramach uprawnionej decyzji; nie oznacza wykonania. |
| `odrzucony` | Propozycję odrzucono; zachowaj uzasadnienie. |
| `zrealizowany` | Zmianę wykonano i zweryfikowano; podaj rezultat i dowód sprawdzenia. |

Przy rozstrzygnięciu zapisz uzasadnienie i podstawę decyzji, np. uzgodnienie
z użytkownikiem lub odnośnik do obowiązującej dokumentacji. Rutynowy wybór
techniczny w zaakceptowanym zakresie może podjąć agent; decyzje wymagające
akceptacji człowieka nadal jej wymagają. Zapis i przyjęcie wniosku nie oznaczają
rozszerzenia zakresu, akceptacji etapu ani zgody na publikację.

Jeśli powstanie osobna dokumentacja decyzji lub zadanie, dodaj odnośnik w polu
`Rozstrzygnięcie` oraz w indeksie. Nie zamieniaj otwartej propozycji w zasadę
w `AGENTS.md` ani `docs/best-practices.md`.

## Utrzymuj indeks i odczyt przy kolejnej zmianie

Po zapisaniu wpisu dodaj w indeksie jeden wiersz z obszarem, krótkim tytułem,
statusem i odnośnikiem do kotwicy w planie. Opcjonalna kolumna `Decyzja / zadanie`
wskazuje powstały dokument lub zadanie. Linki licz względem katalogu indeksu,
np. `tasks/edycja-formularza.md#wniosek-w1`. Nie kopiuj całej obserwacji do indeksu.

Przed dodaniem poszukaj tego samego problemu w indeksie i powiązanych planach.
Uzupełnij istniejący wpis o nowe dowody i powiązanie z bieżącym planem, zamiast
tworzyć duplikat. Przy zmianie statusu zaktualizuj wpis źródłowy i indeks w tej
samej partii edycji. Zachowuj również odrzucone i zrealizowane pozycje, żeby
kolejny agent znał rozstrzygnięcie. Jeśli kod podważa wcześniejsze ustalenie,
zapisz nowe dowody i potrzebę ponownej oceny, zachowując historię decyzji.

Przed przekazaniem etapu człowiekowi lub przerwaniem pracy sprawdź zapis nowych
wniosków, zgodność statusów i poprawność odnośników. W raporcie wskaż tylko nowe
istotne wnioski i link do planu. Gdy zapis jest niedostępny albo użytkownik
wymaga wyniku tylko w rozmowie, podaj treść oraz jasno zaznacz brak trwałego
zapisu; nie deklaruj aktualizacji indeksu.

Przy następnej zmianie przeczytaj indeks i otwórz wpisy dotyczące zmienianego
obszaru oraz powiązanych komponentów, wraz z dokumentacją decyzji. Zweryfikuj
ich aktualność w kodzie. Odnotuj w planie, które ustalenia wpłynęły na rozwiązanie;
propozycje poza zakresem pozostają kontekstem, nie automatycznymi zadaniami.
