# Obszary przeglądu

Wybierz sprawdzenia odpowiednie do celu i technologii aplikacji. Lista pomaga odkrywać problemy, ale nie ustanawia wymagań produktu.

## Funkcje i ścieżki użytkownika

- Czy każda główna rola może wykonać swoje zadania od początku do końca? Sprawdź wejście, wynik i kolejny krok, w tym przejścia między modułami.
- Czy tworzenie, odczyt, edycja, archiwizacja lub usuwanie mają sens dla danego obiektu? Nie każdy obiekt potrzebuje pełnego zestawu operacji.
- Czy wyszukiwanie, filtry, sortowanie i stronicowanie odpowiadają rzeczywistej skali danych? Czy użytkownik odzyskuje kontekst po powrocie?
- Czy onboarding, ustawienia, pomoc, import, eksport, historia lub powiadomienia rozwiązują rozpoznaną potrzebę? Zgłaszaj ich brak dopiero po uzasadnieniu.
- Czy dostępne są właściwe role, a różnice między rolami i ograniczenia planów są zrozumiałe?
- Czy użytkownik może poprawić pomyłkę, wznowić pracę lub rozpoznać nieodwracalny skutek?

## Użyteczność i dostępność

- Nawigacja: orientacja w aplikacji, nazwy, aktywne miejsce, działanie „wstecz”, bezpośrednie adresy, brak ślepych zaułków.
- Formularze: etykiety, wymagane pola, formaty danych, zachowanie wpisanych wartości po błędzie, informacja przy właściwym polu, ochrona przed podwójnym wysłaniem.
- Komunikacja: widoczny stan zapisu i ładowania, sensowne komunikaty błędów z kolejnym krokiem, sukces i stany puste.
- Spójność: podobne akcje zachowują się podobnie; hierarchia przycisków, nazwy i formaty są czytelne.
- Klawiatura: kolejność i widoczność fokusu, obsługa dialogów, zamykanie i przywrócenie fokusu, brak pułapek.
- Semantyka: nazwy dostępne, etykiety formularzy, przyciski i linki, nagłówki, komunikaty dynamiczne. Test czytnikiem ekranu deklaruj wyłącznie, jeśli wykonany.
- Czytelność: kontrast, skalowanie tekstu, informacja niezależna od samego koloru, rozmiary celów dotykowych. Zgodność z normą deklaruj tylko w zakresie faktycznie wykonanych sprawdzeń.
- Układ: reprezentatywny szeroki i wąski ekran, długie treści i nazwy, przewijanie, tabele, modale, menu i ekrany bez danych. Dla aplikacji natywnej uwzględnij właściwe rozmiary okien lub urządzeń.

## Poprawność i niezawodność

- Walidacja klienta i serwera; wartości graniczne, brakujące i niepoprawne dane.
- Spójność reguł domenowych oraz kontraktów API, typów i modeli danych.
- Strefy czasowe, daty, waluty, zaokrąglenia i lokalizacja, jeśli występują.
- Błędy sieci, timeouty, ponowienia, anulowanie, częściowy sukces i odzyskiwanie stanu.
- Równoległe zmiany, wielokrotne kliknięcie, idempotencja, transakcje, wyścigi i nieaktualne dane.
- Błędy przy odświeżeniu strony lub bezpośrednim wejściu, wygasła sesja, brak uprawnień, brak zasobu.

## Jakość implementacji

- Granice modułów, przepływ zależności, nadmiarowe powiązania, powielone reguły biznesowe i odpowiedzialność za stan.
- Ponowne użycie istniejących komponentów i wzorców; rozbieżności powodujące błędy lub koszt utrzymania.
- Obsługa asynchroniczności, sprzątanie subskrypcji i zasobów, cache i jego unieważnianie.
- Testy kluczowych reguł i przepływów oraz rzeczywiste luki w ochronie przed regresją. Sama niska liczba testów nie dowodzi błędu produktu.
- Logowanie, monitoring i możliwość diagnozy awarii bez ujawniania sekretów i danych osobowych.
- Odtwarzalne uruchomienie, konfiguracja, migracje i istniejące kontrole CI w dostępnym zakresie.

## Dane, bezpieczeństwo i wydajność

- Egzekwowanie dostępu do operacji i konkretnych obiektów po stronie serwera, izolacja użytkowników lub organizacji, jeśli występuje.
- Sesje, wylogowanie, przechowywanie sekretów, walidacja wejścia i ujawnianie wrażliwych danych w odpowiedziach lub logach.
- Miejsca podatne na wstrzyknięcia, XSS albo CSRF stosownie do architektury; zgłoszenie wymaga wskazania przepływu i brakującej ochrony.
- Zapytania N+1, brak paginacji, nadmiarowy transfer i renderowanie, kosztowne operacje oraz indeksy powiązane z rzeczywistym wzorcem zapytań.
- Czasy kluczowych interakcji, liczba żądań i błędy w konsoli lub sieci. Podaj warunki pomiaru; pojedynczej obserwacji nie przedstawiaj jako wyniku dla całej populacji.
- Nie wykonuj testów obciążeniowych ani ingerencji w zewnętrzne systemy bez odpowiedniego zakresu i upoważnienia.
