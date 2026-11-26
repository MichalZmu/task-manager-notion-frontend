# Reguły Pomodoro używane przez samodzielne demo

Źródłem są istniejące reguły pełnego API (`focus-service`, `focus-clock` i
`focus-statistics` w backendzie), sprawdzone podczas implementacji. Demo nie
importuje tych plików ani nie wymaga dostępu do prywatnego repozytorium.

- Jednocześnie trwa jedna faza: praca lub przerwa. Faza może być uruchomiona,
  wstrzymana, zakończona lub anulowana.
- Start pracy wymaga dostępnego, nieukończonego zadania. Dla własnej karty
  dostępność oznacza aktywną tablicę i kolumnę inną niż oznaczona jako ukończona.
  Dla Daily obowiązują reguły terminu i obsługiwanych zadań osobistych.
- Przerwę można rozpocząć po zakończonej fazie pracy tego samego zadania.
- Pauza zamyka bieżący przedział pracy. Wznowienie rozpoczyna następny.
  Czas pauzy nie wchodzi do sumy.
- Wcześniejsze zakończenie zalicza rzeczywisty czas uruchomionych przedziałów,
  maksymalnie do planowanej długości. Automatyczne wygaśnięcie także kończy fazę
  na jej planowanej granicy, nawet po powrocie do nieaktywnej wcześniej karty.
- Anulowana faza nie zwiększa statystyk. Faza przerwy, faza nadal uruchomiona
  i faza wstrzymana również nie są zapisanym czasem pracy.
- Zakończenie sesji nie oznacza ukończenia zadania. To dwie osobne akcje.
- Powtórzenie tego samego identyfikatora operacji nie tworzy nowej fazy ani
  kolejnego zapisu. Nieaktualna wersja sesji wywołuje konflikt, a klient
  odtwarza jej bieżący stan.
- Dzienny czas sesji jest częścią przedziałów przypadającą na dany dzień
  `Europe/Warsaw`; tydzień trwa od poniedziałku do poniedziałku. Dni zmiany
  czasu mogą mieć 23 lub 25 godzin. Sumy nie zależą od strony historii sesji.
- Sekundy mogą być ułamkowe; wartość minut w podsumowaniu dnia jest zaokrąglana
  w dół. Interfejs raportu korzysta z istniejącego formatowania czasu.

Testy lokalnego modelu mają kontrolować zegar: start, pauzę i wznowienie,
wcześniejsze zakończenie, wygaśnięcie, anulowanie, przerwę, powtórzoną operację,
konflikt wersji i podział przedziału na granicy dnia. Odświeżenie strony demo
usuwa zmiany odwiedzającego i odtwarza przygotowane przykłady.
