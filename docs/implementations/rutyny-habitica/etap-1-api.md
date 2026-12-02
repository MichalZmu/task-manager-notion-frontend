# Rutyny Habitica — odbiór etapu 1/4

**Data:** 2026-11-28  
**Status:** zaakceptowany przez człowieka 2026-11-29  
**Zadania:** T1 i T2; pozostałe etapy nie są rozpoczęte  
**Koder:** `gpt-6-luna`, reasoning `high`  
**Rundy poprawek:** 2/2  
**Plan:** [Rutyny Habitica](../../tasks/rutyny-habitica.md)

## Działający rezultat

Backend udostępnia uwierzytelnione API odczytu i zarządzania kontenerami.
MongoDB przechowuje nazwę i uporządkowane identyfikatory nawyków osobno dla
właściciela aplikacji i konta Habitica. Odczyt wylicza bieżący dzień według
`timezoneOffset` i `dayStart`, a dodatnie wykonania rozpoznaje z liczbowej historii
Habitica. Wartość punktowa, pole `completed` i licznik okresowy nie zastępują
dzisiejszego dodatniego wykonania.

Katalog wyboru zawiera własne dodatnie nawyki bez zadań grupowych. Niedostępne
przypisania pozostają w kontenerze z miejscem i ID; można zachować, przestawić
lub usunąć je podczas edycji. Zmiana konta A → B → A przywraca zestaw A.
Odczyty nie łączą katalogu jednego konta z kontenerami drugiego.

### Kontrakt bieżącego etapu

Wymagany nagłówek `Authorization: Bearer <JWT>`. Ciała mutacji są JSON.
Właściciela wyznacza wyłącznie sesja. `habiticaUserId` w żądaniu to warunek
zgodności z aktualną integracją.

| Metoda | Trasa | Wejście i wynik |
| --- | --- | --- |
| GET | `/api/routines` | Zwraca `integration`, `day`, `routines` i `habits`. |
| POST | `/api/routines` | `{ habiticaUserId, name, habitIds }` → `{ routine }`. |
| PUT | `/api/routines/:routineId` | Pełne `{ habiticaUserId, name, habitIds }` → `{ routine }`. |
| DELETE | `/api/routines/:routineId` | `{ habiticaUserId }` → `{ deleted: true }`. |

`routine` zawiera `id` (Mongo ObjectId), `name` i uporządkowane `habitIds` (UUID).
Integracja ma `configured`, `state: configured | missing` i opcjonalne
`habiticaUserId`. Dzień ma `id`, `startsAt`, `endsAt`, `timezoneOffset`,
`dayStart`. Daty graniczne są UTC; `id` jest identyfikatorem początku dnia.
Nawyk ma `id`, `text`, `available` i stan `open | done`.

Brak integracji daje `day: null` i puste zestawy. Niedostępny przypisany nawyk
ma tekst „Niedostępny nawyk” i `available: false`. Błąd pobrania katalogu zwraca
błąd, a nie pusty katalog lub informację o usunięciu wszystkich nawyków.

Zapis odrzuca pustą nazwę, duplikaty, niepoprawne identyfikatory i nowo dodany
niedozwolony nawyk. Istniejące niedostępne przypisanie nie blokuje edycji.
Odpowiedzi sukcesu mają status 200. Walidacja: 400; brak sesji: 401;
niezgodna integracja: 409; brak dostępnego lokalnego rekordu: 404;
niepotwierdzone dane Habitica: 502; pozostałe błędy: 500. Błąd walidacji
wyboru nawyku w bieżącym adapterze również zwraca 502 z `INTEGRATION_ERROR`.

## Sposób uruchomienia i oceny bez prywatnych danych

W repozytorium backendu `task-manager-notion`:

```sh
node --import tsx --test services/routines.integration.ts
```

Test uruchamia router przez HTTP z JWT i własną tymczasową MongoDB.
Habitica jest podstawiona; test nie wymaga konta, klucza ani produkcyjnej bazy.
Sprawdza tworzenie, zmianę kolejności dwóch nawyków, odczyt z MongoDB,
niedostępne przypisanie, powrót do poprzedniego konta oraz odmowę mutacji
cudzego kontenera. Każde żądanie do Habitica musi być odczytem.

Do oceny etapu służą kontrakt i te scenariusze. Interfejs `/routines` oraz
`/demo/routines` pojawią się w etapie 2; zapis wykonań i ochrona scoringu
w etapie 3. Backend można uruchomić istniejącym `npm run dev` z lokalną
konfiguracją aplikacji, lecz odbiór opisany powyżej jej nie potrzebuje.

## Weryfikacja głównego agenta

Przeczytano nowe źródła, testy i diff montowania routera. Niezależna reprodukcja
mieszania kont A/B przechodzi po poprawce. Główny agent samodzielnie uzupełnił
testy dokładnych granic dnia, trwałej kolejności i odmowy edycji/usunięcia
cudzego kontenera, a następnie ponowił wymagane kontrole backendu.

| Kontrola | Backend | Frontend |
| --- | --- | --- |
| `npm run check` | PASS | PASS |
| `npm run lint` | PASS | PASS |
| `npm run test:coverage` | PASS — 165 testów | PASS — 351 testów przeglądarkowych i 2 testy Node |
| `npm run build` | PASS | PASS, wraz z kontrolą artefaktu |
| `npm run test:integration` | PASS — 16 testów | Nie dotyczy |
| `git diff --check` | PASS | PASS |

Pokrycie backendu: linie i instrukcje 3507/3507, funkcje 200/200,
gałęzie 1625/1625 — wszystkie **100%**. Każdy nowy moduł źródłowy rutyn także
ma 100% wszystkich czterech metryk. Nie zmieniano progów ani zakresu pomiaru.

Pokrycie frontendu: linie 3945/3945, instrukcje 4510/4510, funkcje 1164/1164,
gałęzie 2331/2331 — wszystkie **100%**. Kod produktu frontendu nie był zmieniany;
zmiany dotyczą planu, refinementu, indeksu wniosków i tego raportu.

Testy backendu wymagające lokalnych portów uruchomiono poza sandboxem po
odnotowanym `listen EPERM`. Frontend coverage i build uruchomiono poza
sandboxem według znanego ograniczenia opisanego w `docs/testing.md`.

## Granice i stan przekazania

- W tym etapie nie dodano endpointu scoringu, modelu potwierdzeń wykonań,
  widoku ani demo. Nie deklaruje się odbioru pełnych AC1–AC11.
- Nie wykonywano wizualnego odbioru ani E2E całej funkcji; należą do kolejnych
  etapów. HTTP routera, JWT i realną izolowaną MongoDB sprawdzają integracje.
- Mutacje zawsze dotyczą zamrożonego zakresu właściciela i konta. Kontrola
  konta po zapisie może zwrócić konflikt, mimo że zapis w poprzednim zestawie
  zdążył się zakończyć; nie przenosi danych do nowego zestawu.
- Zastane zmiany backendu `testing/e2e/scenarios.mjs` i `.DS_Store` zachowano.
- Zmiany są lokalne i niecommitowane; bez publikacji, merge i wdrożenia.
- Kolejny krok po akceptacji etapu 1 — etap 2, strona i demo Rutyn — został
  rozpoczęty; szczegóły bieżącego odbioru są w [raporcie etapu 2](etap-2-ui.md).
