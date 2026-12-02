# Rutyny Habitica — odbiór etapu 2/4

**Data:** 2026-11-29  
**Status:** zaakceptowany przez człowieka 2026-11-29  
**Zakres:** T4 oraz część T6 — strona CRUD i izolowane demo  
**Koder:** `gpt-6-luna`, reasoning `high`  
**Rundy poprawek:** 1/2  
**Plan:** [Rutyny Habitica](../../tasks/rutyny-habitica.md)

## Działający rezultat

Dodano chronioną przez istniejący `AuthGuard` lazy trasę `/routines`, dostępną
przy włączonym module Habitica, i pozycję menu obok zadań Habitica. `/demo/routines`
używa tej samej strony, lecz ma oddzielny provider, handler HTTP i dane w pamięci;
zmiany widać podczas przechodzenia między ekranami demo, a pełne przeładowanie
przywraca seed.

Widok pozwala utworzyć, nazwać ponownie i potwierdzeniem usunąć rutynę. Do rutyny
można dodać dostępne własne nawyki przez wyszukiwarkę, usunąć przypisanie i
przestawić pozycję przyciskami „W górę” i „W dół”. Każda karta pokazuje postęp,
bez doliczania niedostępnych nawyków. Usunięte pozycje pozostają widoczne jako
niedostępne i można usunąć ich przypisanie. Obsłużone są ładowanie, pusty widok,
brak integracji, brak dopasowań, błędy odczytu/zapisu i oczekiwanie na zapis.
Walidacja nazwy jest połączona z właściwym polem, a status asynchroniczny jest
ogłaszany technologiom asystującym.

Operacje odświeżają lokalny widok dopiero po potwierdzeniu API. Błąd zapisu
zachowuje aktualną listę i wpisaną nazwę. Usunięcie rutyny nie modyfikuje Habitica.

## Sprawdzenie

| Kontrola | Wynik |
| --- | --- |
| `npm run check` | PASS |
| `npm run lint` | PASS |
| `npm run test:coverage` | PASS — 373 testy Chrome i 2 testy Node |
| `npm run build` | PASS, wraz z `postbuild` i kontrolą artefaktu |
| `npm run test:demo` | PASS — CRUD rutyn, demo bez API, pozostałe ekrany, reset demo, sesja, mobile |
| `git diff --check` | PASS |

Pokrycie całego frontendu wynosi **100%** linii, instrukcji, funkcji i gałęzi.
Niezależny przebieg głównego agenta: Chrome 3937/3937 linii, 4567/4567
instrukcji, 1244/1244 funkcji i 2413/2413 gałęzi; kontroler coverage obejmuje
również pliki Node i potwierdził wszystkie cztery progi 100%. Nie zmieniano
progów ani zakresu pomiaru.

Pełne testy przeglądarkowe blokują żądania `/api/**`. Przez realny
`RoutinesService` w `DemoHttpBackend` sprawdzono odczyt, tworzenie, przypisanie,
odczyt po zmianie, usuwanie i reset świeżego scope. E2E w Chrome obejmuje
wyszukiwanie i dodanie nawyku, kolejność, tworzenie/usunięcie rutyny,
potwierdzenie dialogu, powrót do seeda po reload oraz wejście do Rutyn z
mobilnego menu. Koder ręcznie sprawdził widok przy szerokości 320 px i brak
poziomego przewijania.

Kontrole coverage/build uruchomiono poza sandboxem zgodnie z `docs/testing.md`
po znanym błędzie allocatora Node w sandboxie. Główny agent niezależnie
sprawdził diff, ponowił wymagane kontrole i uruchomił `npm run test:demo`.

## Granice bieżącego etapu

- Odhaczanie nie jest jeszcze udostępnione. Strona wyświetla stan `open`/`done`
  zwrócony przez API w liczniku, lecz nie wysyła scoringu; endpoint i ochrona
  operacji należą do etapu 3.
- Nie implementowano synchronizacji na zmianę dnia, powrót do karty ani ochrony
  wyniku `uncertain`; to część T3/T5 w etapie 3.
- Nie wykonano E2E z prawdziwym API i MongoDB dla całego przebiegu. Należy do
  etapu 4; demo korzysta wyłącznie z lokalnego store i kontrolowanego transportu.
- Zmiany pozostają lokalne, bez commita, publikacji, merge i wdrożenia.

## Ocena

Do odbioru: `/routines` i `/demo/routines` na desktopie i mobile, utworzenie,
zmiana nazwy, dodawanie przez wyszukiwarkę, kolejność klawiaturą i przyciskami,
usuwanie przypisania, komunikaty stanów oraz potwierdzane usunięcie. Etap 3
rozpoczęto po akceptacji 2026-11-29.
