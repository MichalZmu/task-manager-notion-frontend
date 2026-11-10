---
name: component-creator
description: "Implementuj zmiany interfejsu stron i aplikacji webowych w kodzie projektu: twórz i modyfikuj widoki oraz komponenty, wykorzystując istniejące komponenty wielokrotnego użytku, style i kolory. Używaj przy dodawaniu elementów UI, zmianach układu, wyglądu i interakcji."
---

# Component Creator

Implementuj żądane zmiany UI w istniejącym projekcie, zachowując spójność z jego komponentami i systemem wizualnym. Doprowadź zmianę do działającego widoku, razem z potrzebnymi interakcjami.

## Rozpoznanie projektu

- Przed edycją sprawdź instrukcje repozytorium, stos technologiczny, zmieniany widok i podobne istniejące widoki.
- Przed zmianą UI sprawdź w katalogu głównym repozytorium plik `docs/best-practices.md`. Jeśli istnieje, przeczytaj go przed edycją, stosuj zasady dotyczące zmiany i wykorzystaj odpowiednie punkty checklisty podczas weryfikacji. Wartości przykładowe traktuj jako wskazówki i dobieraj je zgodnie z design systemem projektu.
- Znajdź komponenty współdzielone, używaną bibliotekę UI, style globalne, zmienne CSS/SCSS, tokeny, konfigurację motywu i klasy narzędziowe. Sprawdź ich faktyczne użycie; sama obecność biblioteki w zależnościach nie przesądza o sposobie implementacji.
- Dobierz rozwiązanie do konwencji projektu, zamiast narzucać nowy framework, bibliotekę UI lub sposób stylowania.

## Komponenty wielokrotnego użytku

- Korzystaj z istniejących komponentów projektu i używanej biblioteki UI, jeśli odpowiadają potrzebie. Nie kopiuj ich implementacji do nowego widoku.
- Jeśli komponentowi brakuje niewielkiej funkcji, rozszerz jego API zgodnie z konwencjami projektu, np. przez wariant, parametr, zdarzenie lub kompozycję. Zachowaj dotychczasowe zachowanie pozostałych miejsc użycia.
- Nowy komponent twórz, gdy brakuje odpowiedniego rozwiązania. Powtarzalny element UI umieść we właściwym katalogu współdzielonym i skonfiguruj przez czytelne API, zamiast tworzyć osobne kopie dla poszczególnych stron.
- Oddziel odpowiedzialność prezentacyjną od logiki konkretnej strony, jeśli umożliwia to ponowne użycie. Unikaj abstrakcji i rozbudowanych opcji dla hipotetycznych potrzeb.

## Style, kolory i motyw

- Korzystaj ze zdefiniowanych stylów, klas, zmiennych i tokenów, jeśli istnieją. Dotyczy to kolorów, typografii, odstępów, obramowań, promieni, cieni i stanów interakcji.
- Wybieraj token według znaczenia elementu, np. tło powierzchni, tekst pomocniczy lub błąd. Nie używaj tokenu o innym przeznaczeniu tylko dlatego, że ma podobny kolor.
- Nie wpisuj na sztywno wartości kolorów ani innych wartości wizualnych, jeżeli istnieje odpowiedni token. Nie duplikuj definicji globalnych w stylach lokalnych.
- Jeżeli potrzebna wartość nie istnieje, dodaj ją do właściwego źródła tokenów, gdy ma być współdzielona lub stanowi pojęcie motywu. Styl właściwy tylko dla jednego komponentu pozostaw lokalny. Uwzględnij istniejące warianty motywu, w tym tryb ciemny, jeśli projekt go obsługuje.
- Jeśli projekt nie ma wspólnych stylów ani tokenów, dopasuj zmianę do sąsiednich widoków. Wprowadź minimalne współdzielone definicje tam, gdzie są potrzebne; nie buduj pełnego systemu projektowego bez takiej potrzeby.
- Styluj w sposób przyjęty w repozytorium. Ogranicz zasięg zmian CSS do zamierzonych elementów; globalną zmianę oceń także w pozostałych miejscach użycia.

## Implementacja i sprawdzenie

- Podłącz komponent do docelowego widoku, istniejących danych i zdarzeń. Zachowaj działanie formularzy, nawigacji i obsługiwanych stanów, np. ładowania, braku danych i błędu, jeśli dotyczą zmiany.
- Zachowaj responsywność, semantykę HTML, etykiety kontrolek, obsługę klawiatury i widoczny fokus. Przy zmianie koloru uwzględnij czytelność tekstu.
- Uruchom dostępne sprawdzenia adekwatne do zmiany, np. kompilację, kontrolę typów lub lint. Przy zmianie zachowania wykonaj odpowiednie istniejące testy lub dodaj test rzeczywistego scenariusza, gdy jest potrzebny.
- Jeżeli dostępny jest podgląd aplikacji, sprawdź zmieniony widok przy odpowiednich szerokościach i stanach. Po zmianie współdzielonego komponentu lub tokenu sprawdź także reprezentatywne pozostałe miejsca użycia.
- W podsumowaniu krótko wskaż, co działa po zmianie, jakie komponenty i style wykorzystano oraz co sprawdzono. Jeśli weryfikacja była ograniczona, podaj konkretny brak.
