# Rutyny Habitica — odbiór etapu 3/4

**Data:** 2026-11-29  
**Status:** zaimplementowany i sprawdzony; oczekuje na akceptację człowieka  
**Zakres:** T3, T5 oraz pozostała część T6 — scoring, synchronizacja i wykonanie w demo  
**Koder:** `gpt-6-luna`, reasoning `high`  
**Rundy poprawek:** 1/2  
**Plan:** [Rutyny Habitica](../../tasks/rutyny-habitica.md)

## Działający rezultat

Odhaczenie zapisuje wyłącznie dodatnie `score/up` Habitica. Backend ponownie
sprawdza połączone konto, dzień Habitica, przypisanie, typ, własność, flagę `+`
i historię nawyku. Dzisiejszy dodatni wpis historii kończy się stanem `done`
bez wysyłania kolejnego scoringu. Sam wynik punktowy, licznik tygodniowy i
wykonanie ujemne nie są traktowane jako dzisiejsze wykonanie.

Nowa kolekcja `RoutineExecution` utrwala stan `pending`, `done` lub `uncertain`,
unikalną blokadę na właściciela, konto Habitica, nawyk i dzień oraz identyfikatory
operacji. Obejmuje ponowienia żądań i równoczesne karty/procesy. Przy błędzie po
możliwym wysłaniu backend ponownie odczytuje historię. Bez potwierdzenia stan
pozostaje niepewny i nie uruchamia automatycznego kolejnego `+`. Odczyt Rutyn
reconciliuje dodatnią historię i utrwalony stan operacji.

Frontend blokuje ten sam nawyk we wszystkich kontenerach podczas zapisu i
oznacza go jako wykonany dopiero po potwierdzeniu. Przy niepewnym wyniku
udostępnia „Sprawdź ponownie”, które tylko odczytuje dane. Zmiana dnia, sesji
lub konta unieważnia spóźnione odpowiedzi; dzień odświeża się na podstawie
serwerowego `endsAt`, przy powrocie do karty i ręcznie.

Demo ma osobny handler HTTP i lokalny stan wspólny dla kontenerów; jego
wykonania resetują się po pełnym przeładowaniu. Nie korzysta z prawdziwego API
Rutyn ani nie modyfikuje zalogowanej sesji.

## Sprawdzenie

| Kontrola | Wynik |
| --- | --- |
| Frontend `npm run check` | PASS |
| Frontend `npm run lint` | PASS |
| Frontend `npm run test:coverage` | PASS — 389 testów Chrome i 2 Node; 100% linii, instrukcji, funkcji i gałęzi |
| Frontend `npm run build` | PASS |
| Frontend `npm run test:demo` | PASS — wspólne wykonanie, reset po reload i izolacja od API/sesji |
| Backend `npm run check` | PASS |
| Backend `npm run lint` | PASS |
| Backend `npm run test:coverage` | PASS — 178 testów; 100% linii, instrukcji, funkcji i gałęzi |
| Backend `npm run build` | PASS |
| Backend `npm run test:integration` | PASS — 16 scenariuszy na izolowanej MongoDB |
| `git diff --check` w obu repozytoriach | PASS |

Testy obejmują granicę dnia, niestandardową godzinę rozpoczęcia, oba znaki
offsetu, wpisy historii i potwierdzenia Habitica, niepewny wynik, brak
potwierdzenia, ponowienie tej samej operacji, współbieżne żądania, zmianę konta
i dnia w trakcie zapisu oraz odświeżenie po zmianie dnia w przeglądarce.
Wszystkie wywołania Habitica w testach jednostkowych są izolowane. Integracje
backendu korzystają z izolowanej MongoDB.

Znane problemy uruchomienia w sandboxie (Chrome abort i ograniczenie lokalnego
portu) zostały rozwiązane przez ponowienie dokładnych poleceń poza sandboxem,
zgodnie z `docs/testing.md`. Końcowe pełne kontrole wykonano na finalnym diffie.

## Granice bieżącego etapu

- Niepewne wykonanie może pozostać `uncertain`, gdy historia Habitica nie daje
  potwierdzenia; użytkownik może sprawdzić stan ponownie, a aplikacja nie wysyła
  kolejnego `+` automatycznie.
- Jednoczesne wykonanie bezpośrednio w Habitica jest poza blokadą aplikacji,
  zgodnie z przyjętym zakresem.
- Etap 4/T7 — pełny E2E głównego przebiegu przez oba repozytoria, pełne API i
  izolowaną MongoDB — nie został rozpoczęty.
- Zmiany pozostają lokalne, bez commita, publikacji, merge i wdrożenia.

## Ocena

Etap 3 jest gotowy do odbioru: można wykonać nawyk w dowolnym kontenerze,
zobaczyć wspólny stan, bezpiecznie obsłużyć ponowienie i wynik niepewny oraz
zresetować widok według dnia Habitica. Po akceptacji można rozpocząć etap 4.
