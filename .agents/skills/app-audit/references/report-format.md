# Struktura raportu z analizy aplikacji

Skaluj szczegółowość do aplikacji. Puste kategorie oznacz jako „nie stwierdzono w sprawdzonym zakresie” albo „nie sprawdzono”, zgodnie z faktami. Nie twórz fikcyjnych ustaleń ani wyników.

## 1. Najważniejsze wnioski

Opisz główne przeszkody i rekomendowaną kolejność działań. Krótko oddziel potwierdzone problemy od szans rozwoju. Podaj cel aplikacji i założenia wpływające na ocenę. Unikaj jednej zbiorczej oceny liczbowej bez zdefiniowanej metody.

## 2. Zakres i pokrycie

Podaj datę, środowisko, wersję lub commit, dostępne role, źródła oraz wykonane kontrole. Wymień brakujące dostępy i ograniczenia.

| Moduł / ekran / ścieżka | Rola | Stany / warianty | Status i metoda | Dowód / ograniczenie |
| --- | --- | --- | --- | --- |

Rozróżnij sprawdzenie działania i kodu; jeśli wykonano oba, odnotuj oba. Wskaż procesy sprawdzone od początku do końca oraz te, których nie udało się ukończyć. Opisz sposób próbkowania dynamicznych ekranów. Nie podawaj procentu kompletności bez wiarygodnego mianownika.

## 3. Problemy do naprawy

Najpierw podaj krótką tabelę ułatwiającą porównanie:

| ID | Problem | Obszar: UX / funkcje / technika | Priorytet | Dowód | Nakład |
| --- | --- | --- | --- | --- | --- |

Dla każdego ustalenia opisz:

- **Kontekst:** ekran lub moduł, rola, stan i potrzebne warunki.
- **Dowód:** „odtworzone w działaniu” albo „potwierdzone w kodzie”; kroki odtworzenia i rezultat lub plik, linia/symbol i ścieżka wykonania. Załącz odpowiedni zrzut lub wynik kontroli, jeśli dostępny.
- **Oczekiwane zachowanie i podstawa:** wymaganie, reguła produktu albo potrzeba użytkownika, którą narusza problem.
- **Wpływ:** kto i w jakim zadaniu odczuwa problem; konsekwencje oraz znany zasięg. Nie zgaduj częstotliwości.
- **Priorytet:** P0–P3 z uzasadnieniem.
- **Rekomendacja:** najmniejsza zmiana rozwiązująca przyczynę; odróżnij potwierdzoną przyczynę od przypuszczenia.
- **Kryterium akceptacji:** obserwowalny wynik sprawdzający skuteczność poprawki.
- **Nakład i zależności:** S/M/L lub nieznany, z istotnymi założeniami.

Ten sam problem może mieć etykietę UX i techniczną. Nie raportuj go dwukrotnie tylko dlatego, że ma objaw w interfejsie i przyczynę w kodzie.

## 4. Propozycje rozwoju

| ID | Potrzeba i odbiorca | Co już jest / gdzie sprawdzono | Propozycja i minimalny zakres | Korzyść / podstawa | Nakład / zależności | Kolejność |
| --- | --- | --- | --- | --- | --- | --- |

Przy każdej propozycji wskaż kryterium akceptacji. Jeśli korzyść jest hipotezą, nazwij ją tak i podaj sposób sprawdzenia, np. rozmowy z odbiorcami, analiza zdarzeń lub próba prototypu. Nie sugeruj danych analitycznych, których nie masz. Preferencje wizualne bez wykazanego tarcia traktuj jako opcjonalne propozycje.

## 5. Kwestie do weryfikacji

| Sygnał / hipoteza | Dostępna przesłanka | Brakujący dowód / dostęp | Następny sposób weryfikacji | Możliwy skutek, jeśli się potwierdzi |
| --- | --- | --- | --- | --- |

## 6. Kolejność działań

Zaproponuj kolejność: pilne naprawy, pozostałe usprawnienia i rozwój. Odwołuj się do ID, uwzględnij zależności oraz nakład; rozdziel priorytet problemu od kolejności implementacji. Zakończ konkretnymi krokami pozwalającymi zamknąć luki w pokryciu. Przygotowanie raportu nie oznacza zgody na wykonanie rekomendacji.
