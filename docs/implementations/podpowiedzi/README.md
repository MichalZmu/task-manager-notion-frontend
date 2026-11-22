# Podpowiedzi przy polach i akcjach

Zaimplementowano lokalnie 2026-11-22. Wspólny `InfoTooltipComponent` korzysta z istniejącego `ButtonComponent`, PrimeNG Tooltip oraz tokenów odstępów i kolorów. Zastępuje także wcześniejszą ikonkę przy estymacie.

Dodane miejsca:

1. Priorytet własnej karty — znaczenie ważności i osobne przypinanie do planu dnia.
2. Pola i tagi — wspólne definicje na koncie, osobne przypisania każdej karty; widoczne również w ustawieniach tablicy.
3. Cel liczby To Do w ustawieniach — porównanie ze stanem listy Habitiki.
4. Dni konsekwencji w ustawieniach — aktywne dni tygodnia, bez wymagania kolejnych dni.
5. Filtr „Tylko na dziś” dla To Do — dzisiejszy termin, bez zaległych i bezterminowych zadań.
6. Czas wpisu w dzienniku postępów — niezależny od czasu zapisanego przez Pomodoro.
7. Długość faz Pomodoro — ikonka przy polu pracy objaśnia zmianę obu długości dla kolejnych faz.

Dymki otwierają się po najechaniu, ustawieniu fokusu i kliknięciu. Ikonki mają dostępne nazwy i odrębne przyciski `type="button"`. Podpowiedzi pól są dodatkowo powiązane z kontrolkami przez `aria-describedby`. Escape zamyka dymek, zatrzymując propagację do nadrzędnego panelu. Ikonki nie są zagnieżdżone w przyciskach filtrowania, etykietach kontrolek ani elementach `summary`.

Weryfikacja: kontrola typów, **144/144** testów ChromeHeadless, produkcyjny build z kontrolą artefaktu oraz `git diff --check` — poprawnie. Pozostają wcześniejsze ostrzeżenia budżetu SCSS pulpitu i statystyk. Nowe testy wspólnego komponentu obejmują fokus, hover, kliknięcie bez wysłania formularza i zamykanie przez Escape bez uruchomienia nadrzędnej obsługi.

W aplikacji sprawdzono dymki obu celów, priorytetu, tagów i długości faz, w tym pozostawienie panelu karty otwartego po Escape. Filtr i formularz dziennika zostały podłączone do tego samego komponentu i objęte kompilacją oraz pełną istniejącą paczką testów; nie ukończono ich osobnego ręcznego sprawdzenia w przeglądarce.

Zrzuty: [karta](karta.jpg), [cele](cele.jpg). Nie wdrażano aplikacji i nie zmieniano wartości ustawień podczas sprawdzania ikonek.
