# Screeny do portfolio — Work Dashboard

Zestaw przygotowany 24 listopada 2026. Otwórz `index.html`, aby przeglądać screeny i otwierać oryginały. Pliki PNG znajdują się w `screenshots/`.

10 wybranych ujęć oraz 4 dodatkowe zrzuty pełnych stron. Desktop: szerokość 1440 CSS px przy skali 2×; telefon: 390 CSS px przy skali 3×. Warianty mobilne przedstawiają responsywny interfejs webowy. Ujęcie raportu mobilnego pokazuje przewiniętą sekcję.

Do krótkiego case study polecam: **04 — pulpit**, **01 — tablica**, **02 — szczegóły zadania**, **06 — raport skupienia**, **07 — telefon**. Długie ujęcia pełnych stron są materiałem do prezentowania kolejnych sekcji.

## Dane i sposób przygotowania

Zrzuty wykonano w lokalnej kopii bieżącej aplikacji, na izolowanej, tymczasowej bazie MongoDB i fikcyjnym koncie. Zadania, treści kart, historia aktywności i sesje skupienia są danymi demonstracyjnymi. Odpowiedzi integracji Habitica i stan bez aktywnej sesji Pomodoro zostały kontrolowane lokalnie; nie korzystano z rzeczywistego konta Habitica. Tablica i szczegóły zadania pokazują zapauzowaną sesję. Układy statystyk wybrano istniejącą funkcją dostosowania ekranu. Nie zmieniano kodu ani stylów aplikacji na potrzeby zrzutów.

## Pliki

| Plik | Widok | Rozmiar PNG |
| --- | --- | --- |
| [01-tablica-desktop.png](screenshots/01-tablica-desktop.png) | Tablica zadań i Pomodoro | 2880 × 2000 |
| [02-szczegoly-zadania-desktop.png](screenshots/02-szczegoly-zadania-desktop.png) | Szczegóły zadania | 2880 × 2000 |
| [03-statystyki-desktop.png](screenshots/03-statystyki-desktop.png) | Podsumowanie i trend aktywności | 2880 × 2560 |
| [04-pulpit-desktop.png](screenshots/04-pulpit-desktop.png) | Pulpit i cele | 2880 × 2240 |
| [05-plan-dnia-desktop.png](screenshots/05-plan-dnia-desktop.png) | Plan dnia | 2880 × 2240 |
| [06-raport-skupienia-desktop.png](screenshots/06-raport-skupienia-desktop.png) | Tygodniowy raport skupienia | 2880 × 2880 |
| [07-plan-dnia-mobile.png](screenshots/07-plan-dnia-mobile.png) | Plan dnia · telefon | 1170 × 2700 |
| [08-tablica-mobile.png](screenshots/08-tablica-mobile.png) | Tablica · telefon | 1170 × 2700 |
| [09-szczegoly-zadania-mobile.png](screenshots/09-szczegoly-zadania-mobile.png) | Szczegóły zadania · telefon | 1170 × 2700 |
| [10-raport-skupienia-mobile.png](screenshots/10-raport-skupienia-mobile.png) | Raport skupienia · telefon | 1170 × 3000 |
| [03b-statystyki-pelne-desktop.png](screenshots/03b-statystyki-pelne-desktop.png) | Wszystkie statystyki · pełna strona | 2880 × 8568 |
| [04b-pulpit-pelny-desktop.png](screenshots/04b-pulpit-pelny-desktop.png) | Pulpit · pełna strona | 2880 × 3446 |
| [07b-plan-dnia-pelny-mobile.png](screenshots/07b-plan-dnia-pelny-mobile.png) | Plan dnia · pełna strona na telefonie | 1170 × 7545 |
| [10b-raport-skupienia-pelny-mobile.png](screenshots/10b-raport-skupienia-pelny-mobile.png) | Raport skupienia · pełna strona na telefonie | 1170 × 7938 |

## Weryfikacja

Obejrzano zapisane kadry. W końcowych widokach objętych kontrolą DOM nie było alertów błędów ani poziomego przepełnienia całej strony; mobilna tablica ma własne, zamierzone przewijanie kolumn.

Wymagane kontrole projektu zakończyły się powodzeniem: `npm run check`, `npm run lint`, `npm run test:coverage` (293 testy przeglądarkowe oraz 2 testy Node; 100% linii, instrukcji, funkcji i gałęzi), `npm run build` z kontrolą artefaktu. Build zgłosił istniejące ostrzeżenia budżetów stylów. Lokalny podgląd statyczny zgłaszał ostrzeżenia hydratacji Angulara. Pełnego scenariusza E2E nie uruchamiano; harness posłużył do utworzenia izolowanego środowiska do zrzutów.
