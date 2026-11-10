---
name: app-audit
description: Analizuj całą aplikację pod kątem braków funkcjonalnych, użyteczności i jakości technicznej. Używaj do przekrojowego audytu produktu, przeglądu ekranów i ścieżek użytkownika oraz szukania usprawnień UX i kodu. Przygotuj raport z dowodami, priorytetami i rekomendacjami; nie uruchamiaj do samej implementacji pojedynczej funkcji ani przeglądu jednego diffu.
---

# Analiza aplikacji

Przejdź przez dostępną aplikację i jej kod, aby znaleźć przeszkody w realizacji celów użytkownika, uzasadnione braki funkcjonalne i problemy techniczne. Wynikiem jest raport Markdown, który pomaga zdecydować, co naprawić i co rozwijać. Sam audyt nie obejmuje wdrażania poprawek.

## Ustal kontekst i dostęp

- Wykorzystaj rozmowę, instrukcje repozytorium i dokumentację, aby rozpoznać cel aplikacji, odbiorców, główne zadania i role. Oddziel deklarowane wymagania od własnych założeń.
- Sprawdź dostępne repozytorium, adres aplikacji, sposób uruchomienia, konta i dane testowe. Pytaj tylko o informacje, których nie da się ustalić i które faktycznie blokują dalszy przegląd. Kontynuuj niezależne części audytu.
- Jeśli masz kod, spróbuj uruchomić aplikację zgodnie z jej instrukcjami. Jeśli masz działający interfejs, przejdź przez niego dostępnym narzędziem przeglądarkowym lub narzędziem do sterowania aplikacją. Sam odczyt HTML albo kodu nie potwierdza działania interfejsu.
- Przy braku uruchomionej aplikacji wykonaj analizę statyczną, a przy braku kodu — przegląd produktu i UX. Wyraźnie zaznacz ograniczenie; nie uznawaj audytu za pełny i nie wnioskuj o architekturze z samego wyglądu.
- Zapisz wersję lub commit, środowisko oraz datę przeglądu, jeśli można je ustalić.

## Zbuduj mapę pokrycia

Zanim sformułujesz wnioski, zrób inwentarz modułów, ekranów, routingu, nawigacji, ról i najważniejszych procesów. Porównaj to, co widać w interfejsie, z trasami i modułami w kodzie; uwzględnij bezpośrednie adresy i funkcje niewidoczne w głównym menu.

Prowadź macierz: **obszar lub ścieżka × rola × istotny stan**, ze statusem „sprawdzone w działaniu”, „sprawdzone w kodzie”, „częściowo” lub „niesprawdzone” i przyczyną ograniczenia. Dla dynamicznych adresów sprawdzaj typ ekranu i reprezentatywne dane, zamiast wyliczać każdy rekord.

Najpierw przejdź wszerz po wszystkich odkrytych obszarach. Następnie sprawdź od początku do końca najważniejsze zadania użytkownika, w tym przerwanie, powrót i odzyskiwanie po błędach. Nie kończ na stronie głównej, kilku atrakcyjnych ekranach ani wyłącznie ścieżce sukcesu. Przy ograniczeniu czasu zachowaj mapę wszystkich odkrytych obszarów i wskaż, gdzie zastosowano próbkę.

## Sprawdź produkt, użyteczność i implementację

Użyj [references/review-guide.md](references/review-guide.md) jako listy obszarów do rozważenia. Dobieraj sprawdzenia do rzeczywistej aplikacji; nie traktuj listy jako obowiązkowych funkcji każdego produktu.

### Produkt i UX

- Wykonuj konkretne zadania właściwe dla odbiorców aplikacji. Oceń, czy użytkownik rozumie następny krok, może osiągnąć cel i rozpoznać rezultat.
- Sprawdź istotne stany: pierwszy kontakt, brak danych, ładowanie, błąd, sukces, brak uprawnień, duża ilość danych i wąski ekran, jeśli dotyczą produktu.
- Oceniaj dostępność przez interakcję i strukturę interfejsu, nie tylko wygląd. Zapisz, które testy faktycznie wykonano.
- Proponuj nowe funkcje w odpowiedzi na konkretną potrzebę, tarcie lub lukę w procesie. Wyjaśnij korzyść i najmniejszy użyteczny zakres. Uwzględnij istniejące obejścia i koszt dodatkowej złożoności.
- Nie nazywaj osobistej preferencji błędem. Bez potwierdzonego wymagania lub przerwanego procesu oznacz brak jako propozycję rozwoju albo hipotezę wymagającą walidacji.

### Kod i działanie systemu

- Prześledź reprezentatywne kluczowe przepływy od interfejsu przez API i logikę do danych. Weryfikuj walidację, autoryzację i obsługę błędów także po stronie serwera, jeśli jest dostępny.
- Powiąż problemy techniczne z konkretnym skutkiem: błędny wynik, utrata danych, niedozwolony dostęp, wolne działanie albo utrudniona zmiana. Sam rozmiar pliku lub odmienny styl nie dowodzi problemu.
- Sprawdź architekturę, spójność modeli i kontraktów, zarządzanie stanem, zapytania, testy krytycznych zachowań, diagnostykę i proces uruchamiania w zakresie istotnym dla produktu.
- Uruchom istniejące, odpowiednie kontrole zgodnie z instrukcjami projektu. Zapisz wynik i zakres. Niepowodzenie z powodu konfiguracji lub braku usługi odróżnij od błędu aplikacji; zaliczone testy nie potwierdzają automatycznie całego produktu.
- Problemy bezpieczeństwa i wydajności zgłaszaj na podstawie konkretnej ścieżki lub pomiaru. Nieweryfikowalny sygnał oznacz jako hipotezę. Nie przypisuj podatności zależności wyłącznie na podstawie jej wieku.

## Zbieraj dowody i zachowaj zakres audytu

- Dla obserwacji zapisuj ekran lub adres, rolę, stan, kroki i rezultat. Dla ustaleń z kodu podawaj plik, aktualną linię lub symbol oraz istotny przepływ wywołań. Zrzuty ekranu dodawaj, gdy ułatwiają ocenę.
- Stosuj oddzielne etykiety dowodów: **odtworzone w działaniu**, **potwierdzone w kodzie**, **hipoteza**. Dla hipotezy podaj brakujący dowód i sposób weryfikacji.
- Brak znalezionego elementu nie jest dowodem jego nieistnienia. Przed zgłoszeniem sprawdź wyszukiwanie, ustawienia, inne role i alternatywne ścieżki w dostępnym zakresie; opisz, gdzie szukano.
- Nie zmieniaj kodu produktu ani danych produkcyjnych w celu audytu. Do interakcji zmieniających dane używaj rozpoznanego środowiska i konta testowego oraz danych przeznaczonych do takich prób. Przy niejasnym środowisku wykonuj sprawdzenia odczytowe i odnotuj pominięte kroki.
- Audyt nie upoważnia do płatności, wysyłania wiadomości innym osobom, zmiany uprawnień ani operacji destrukcyjnych. Jeśli nie ma wcześniejszej zgody na konkretną potrzebną operację, pomiń ją lub poproś o nią po przygotowaniu pozostałych ustaleń. Nie zatrzymuj całego audytu.
- Nie umieszczaj w raporcie sekretów ani zbędnych danych osobowych. Nie wykonuj aktywnych prób ataku na zewnętrzne systemy w ramach tego przeglądu.

## Oceń i przedstaw wyniki

Użyj struktury z [references/report-format.md](references/report-format.md). Zapisz raport w uzgodnionym miejscu, a w braku wskazania — w katalogu na wyniki danego środowiska lub jako `app-audit.md` w katalogu roboczym. Nie nadpisuj wcześniejszego audytu bez potrzeby.

- Oddziel **problemy do naprawy**, **propozycje rozwoju** i **kwestie do weryfikacji**. Łącz objawy tej samej przyczyny, zachowując listę dotkniętych miejsc.
- Nadaj problemom priorytety: **P0** — potwierdzony incydent wymagający natychmiastowej reakcji, np. trwająca utrata danych lub aktywne ujawnienie; **P1** — blokada kluczowego zadania albo poważne ryzyko danych lub dostępu; **P2** — istotne utrudnienie z obejściem; **P3** — drobna niedogodność. Uzasadnij priorytet skutkiem, zasięgiem i częstotliwością, jeśli są znane. Nie przypisuj wysokiej pewności na podstawie samej wagi ryzyka.
- Propozycje rozwoju porządkuj według wartości dla użytkownika, liczby dotkniętych osób, zgodności z celem produktu i nakładu. Nie nadaj pomysłom statusu awarii.
- Nakład oceniaj orientacyjnie jako S/M/L z założeniami i zależnościami albo oznacz jako nieznany. Unikaj pozornej precyzji i terminów bez podstaw.
- Każda rekomendacja powinna wskazywać konkretną zmianę i obserwowalne kryterium akceptacji. Nie ograniczaj się do „poprawić UX” lub „dodać testy”.
- Na końcu sprawdź zgodność raportu z mapą pokrycia. Zakończ po przeglądzie wszystkich odkrytych obszarów w dostępnym zakresie lub po jawnym odnotowaniu blokad i limitów. Nie dopisuj ustaleń dla osiągnięcia określonej liczby.

W odpowiedzi dla użytkownika podaj link do raportu, najważniejsze ustalenia i ograniczenia. Nie przedstawiaj propozycji jako wdrożonych poprawek.
