# Własny układ rzędów w statystykach

Status **doprecyzowany**

Data **2026-11-08**

## Problem i cel

W widoku „Statystyki” użytkownik może zmienić kolejność kafelków, ale na szerokim ekranie aplikacja sama grupuje kolejne małe kafelki po maksymalnie trzy w rzędzie. Sama zmiana kolejności nie pozwala wydzielić wybranych statystyk do osobnego rzędu.

Celem jest możliwość ustawienia najważniejszych statystyk na górze oraz grupowania powiązanych małych kafelków według własnych potrzeb.

## US1 — Układanie kafelków w rzędach

Jako użytkownik widoku „Statystyki” chcę wybierać, które kafelki są obok siebie i które widzę wyżej lub niżej, aby ułożyć statystyki według tego, jak z nich korzystam.

## Zakres i zachowanie

- W trybie „Dostosuj” użytkownik wybiera skład rzędów i kolejność kafelków. Może przenieść mały kafelek do innego rzędu z miejscem na kolejny element albo utworzyć dla niego osobny rząd w wybranym miejscu.
- Na szerokim ekranie rząd małych kafelków zawiera od jednego do trzech elementów. Rozdzielają dostępną szerokość równo. Jeden kafelek zajmuje cały rząd, dwa zajmują po połowie, a trzy po jednej trzeciej, z uwzględnieniem odstępów. Skład rzędu wynika z wyboru użytkownika.
- Upuszczenie małego kafelka w innym rzędzie, który zawiera już trzy kafelki, pozostawia wszystkie kafelki na dotychczasowych pozycjach. Użytkownik może utworzyć osobny rząd dla przenoszonego kafelka.
- Duży kafelek zajmuje pełną szerokość własnego rzędu. Użytkownik może umieścić go wyżej lub niżej względem innych rzędów.
- Punktem wyjścia jest obecna klasyfikacja kafelków. Przykładowe małe kafelki to „Daily w Habitice”, „Bieżące To Do” i „Akcje w tym tygodniu”. Duże to „Trend aktywności”, „Typy akcji”, „Kalendarz Daily” i „Skupienie”. [Katalog kafelków](../../src/app/models/statistics-layout.model.ts)
- Układ korzysta z obecnego trybu edycji. „Zapisz” zachowuje układ na koncie, „Anuluj” odrzuca szkic, a „Przywróć domyślny układ” przywraca go w szkicu. [Obecne zasady personalizacji](../tasks/scalenie-statystyk-nawigacja.md)

## Kryteria akceptacji

- **US1-AC1** — Mając trzy małe kafelki A, B i C w jednym rzędzie, użytkownik może ustawić A i B obok siebie, a C w osobnym rzędzie. Na szerokim ekranie A i B dzielą dostępną szerokość po połowie, a C zajmuje całą szerokość swojego rzędu.
- **US1-AC2** — Użytkownik może zmieniać kolejność małych kafelków w obrębie rzędu oraz przenosić je między rzędami z miejscem na kolejny element. Na szerokim ekranie trzy małe kafelki w jednym rzędzie mają jednakową szerokość i razem z odstępami wypełniają cały rząd.
- **US1-AC3** — Użytkownik może przenieść duży kafelek nad rząd małych kafelków lub pod niego. Duży kafelek w każdej pozycji zajmuje cały swój rząd.
- **US1-AC4** — Po zapisaniu i ponownym otwarciu „Statystyk” na szerokim ekranie konto odtwarza skład i kolejność rzędów oraz kolejność kafelków w każdym rzędzie. Po anulowaniu zmian widok odtwarza ostatni zapisany układ.
- **US1-AC5** — Gdy użytkownik upuści mały kafelek z innego rzędu na rząd z trzema małymi kafelkami, każdy kafelek pozostaje na dotychczasowej pozycji. Użytkownik może następnie przenieść ten kafelek do nowego rzędu nad pełnym rzędem lub pod nim.
- **US1-AC6** — Jeśli na szerokim ekranie A i B tworzą pierwszy rząd, a C kolejny, na wąskim ekranie widok pokazuje A, B i C w tej kolejności w jednej kolumnie. Po powrocie do szerokiego widoku A i B znów są w jednym rzędzie, a C w osobnym.
- **US1-AC7** — Przy pierwszym otwarciu „Statystyk” z układem zapisanym przed wprowadzeniem edycji rzędów widok odtwarza dotychczasową kolejność, widoczność i podział kafelków na rzędy. Użytkownik może zmienić ten podział w trybie „Dostosuj”.

## Założenia

- Na wąskim ekranie kafelki są wyświetlane w jednej kolumnie w kolejności od górnego rzędu do dolnego, a w obrębie rzędu od lewej do prawej. Przy większej szerokości widok odtwarza ustawione grupy.
- Dla wcześniej zapisanego układu punktem wyjścia są dotychczasowa widoczność, kolejność i grupowanie kafelków. Do tak odtworzonych rzędów stosuje się nowe reguły szerokości.
