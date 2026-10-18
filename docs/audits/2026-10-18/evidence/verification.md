# Dziennik weryfikacji — 2026-10-18

Środowisko: macOS, Node v22.13.1, lokalne FE 4200 i API 3000, wbudowana przeglądarka; pełne commity i ograniczenia w app-audit.md.

## Kontrole

- FE production build: exit 0. Initial 1.12 MB; transfer est. 271.47 kB. Ostrzeżenia komponentowych budżetów SCSS dla table, habitica-stats, dashboard.
- Artefakt: /tmp/task-manager-audit-build/browser/.env istnieje; porównanie SHA-256 ze src/.env daje równość (digest i treść celowo nie zapisane). 62 pliki .ts w artefakcie.
- FE pełny zestaw: 77 testów, 76 sukcesów, 1 błąd. AppComponent should render title: Expected undefined to contain 'Hello, task-manager-notion-frontend'. Źródło: src/app/app.component.spec.ts:27.
- FE izolowany AppComponent: 3 testy, 2 sukcesy i ten sam błąd. Komenda: npm test -- --watch=false --browsers=ChromeHeadless --include=src/app/app.component.spec.ts --reporters=dots.
- BE: node --import tsx --test services/*.test.ts routes/*.test.ts — exit 0, 48/48 sukcesów.
- BE: npx tsc --noEmit — exit 0.
- Pierwsze próby w sandboxie: Angular exit 134; BE 47/48 przez listen EPERM. Po wykonaniu poza sandboxem znikły ograniczenia środowiska; pozostał tylko powyższy test FE.

## Izolowane próby bez prawdziwej bazy i sieci

Zaimportowano rzeczywisty router Habitica i kontroler logowania w osobnym procesie z fikcyjną konfiguracją. Metody modeli zastąpiono atrapami tylko w tym procesie. Nie używano prawdziwych sekretów, połączeń bazy, żądań do API ani zapisów.

1. /history: router ma jeden handler. req.headers={} i query={} → status=200, count=1 z fixture AUDIT_FIXTURE. Przechwycone zapytanie nie miało filtra owner.
2. login: fixture użytkownika i password={} → odrzucony Promise (Error), bez wywołania res.status/res.json. To nie jest próba awarii działającego procesu.

## Ścieżki interfejsu

- Logowanie wskazanym kontem, wejścia dashboard/habitica-tasks/habitica-stats/statistics/settings.
- Wyszukanie nieistniejącej frazy → komunikat braku wyników; wyszukanie testowego To Do → jeden rekord.
- Testowe To Do: otwarte → ukończone (potwierdzenie) → cofnięte (potwierdzenie). Po reloadzie otwarte, trudność bez zmiany.
- Pomodoro dla testowego To Do: start → pauza (24:36 pozostałego czasu) → reload (ta sama pauza) → wznowienie → wcześniejszy koniec. Raport zadania: 28 s w tygodniu i łącznie, jedna zapisana sesja.
- Raport tygodnia → poprzedni tydzień: 0 min, jawny pusty stan; poprawne linki nawigacji.
- Dzisiaj: wejście klawiaturą z Daily (strzałka w prawo), brak priorytetów i pusty stan To Do z terminem/zaległych.
- Cele: ustawienie 0 w polu minut blokuje zapis i wyświetla komunikat; przywrócenie wcześniejszej wartości, zapis bez zmiany wartości, potwierdzenie; reload odczytuje ten sam komplet.
- Wylogowanie; wejście /statistics bez sesji wraca do /auth/login.
- /forgot-password i /terms wracają do logowania.
- Rejestracja: dwa różne hasła po 6+ znaków, brak błędu zgodności po opuszczeniu pola. Nie zaznaczono zgody i nie wysłano formularza.
- Preview Daily: Wszystkie ujawnia zadanie poza harmonogramem i nieznany harmonogram; operacje obu wyłączone z wyjaśnieniem. Zadanie grupowe również zablokowane. To kontrolowane dane demonstracyjne.

## Zmiany danych

Jedynie testowe To Do wykonano i cofnięto. Cele zapisano z wcześniejszymi wartościami. Dodana jedna ukończona faza pracy 28 s; pozostaje w historii testowego zadania. Nie usuwano danych, nie zmieniano kluczy integracji ani innych zadań. Konto wylogowano.
