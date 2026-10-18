# Rozszerzenia Habitica: T1, T2, T7, T8

Implementacja obejmuje oba repozytoria: frontend oraz sąsiedni `task-manager-notion`.

- Zakładka **Dzisiaj** na obecnej stronie zadań: do trzech przypiętych To Do, Daily na bieżący dzień Habitiki, dzisiejsze i zaległe To Do oraz Daily z nieznanym harmonogramem. Domyślna trasa pozostaje bez zmian.
- Filtry statusu, zakresu i tagu (ID) są osobne dla To Do i Daily. To Do mają stabilne sortowanie po terminie lub trudności. Wyszukiwanie nie jest zapisywane na koncie.
- Wspólny panel **Pomodoro** w głównym układzie aplikacji: praca 25 min / przerwa 5 min, własne długości, jawna pauza, wznowienie, wcześniejszy koniec i anulowanie. Po pracy są oddzielne przyciski przerwy, kolejnej sesji oraz wykonania zadania.
- Dashboard pokazuje zapisane minuty, cel oraz sesje z migawką nazwy zadania. Raport stosuje `Europe/Warsaw`; sumuje czas przed zaokrągleniem do minut. Przerwy, pauzy, anulowane i aktywne fazy nie zasilają celu.

## API i trwałość

Wszystkie nowe endpointy wymagają `Authorization: Bearer …` i ustalają właściciela z JWT.

| Endpoint                                 | Kontrakt                                                                                                                               |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `GET/PUT /api/user/habitica-preferences` | `{ preferences }`; PUT przesyła wyłącznie zmienione pola: `pinnedTaskIds`, `todos`, `dailys`, `pomodoro`.                              |
| `GET/PUT /api/user/goals`                | `{ message, goals }`; PUT przyjmuje wszystkie cztery istniejące pola celu, każde jako liczbę całkowitą lub `null`.                     |
| `GET /api/focus`                         | `{ session, serverNow }`; aktywna albo ostatnia faza.                                                                                  |
| `POST /api/focus`                        | `taskId`, `taskType`, `phase`, `operationId`; przerwa wymaga `previousSessionId` zapisanej pracy.                                      |
| `POST /api/focus/:id/action`             | `action` (`pause/resume/finish/cancel`), `version`, `operationId`. Konflikt zwraca 409 i wymaga odtworzenia stanu.                     |
| `GET /api/focus/summary?date=YYYY-MM-DD` | `date`, `timezone`, `seconds`, `minutes`, `sessions`; domyślnie dzisiaj w Warszawie. Lista i suma używają tego samego przedziału dnia. |

Preferencje i cele są polami modelu `User`. Fazy są osobnymi dokumentami `FocusSession`; unikalny częściowy indeks właściciela wymusza jedną aktywną fazę. Unikalny indeks `(owner, startOperationId)` chroni ponowienie startu. Zmiany stanu używają atomowego warunku właściciel + wersja oraz zapisanego ID operacji.

Indeks aktywnej fazy ma jawną nazwę `one_active_focus_per_owner`. Może współistnieć ze starszym, nieunikalnym indeksem `owner_1`; aktualizacja nie wymaga usuwania indeksów ani danych.

Odczyt stanu, start i raport rozliczają zakończoną fazę do zaplanowanej chwili końca bez zadania cyklicznego. Faza pracy jest jednocześnie źródłem raportu, dlatego ponowienie odczytu/zakończenia nie dopisuje dodatkowych minut. Zmiana długości dotyczy kolejnej fazy.

Przy wdrożeniu należy dostarczyć FE i BE razem oraz umożliwić utworzenie indeksów `FocusSession` przez Mongoose. Start czeka na inicjalizację modelu. Istniejące konta otrzymują domyślne preferencje i puste cele bez migracji danych. Rejestracja i logowanie zwracają identyfikator konta, a oba tokeny zawierają `userId`.

## Weryfikacja

Frontend: kompilacja Angulara oraz testy listy Habitica, usług zadań i produktywności, panelu Pomodoro, dashboardu i ustawień. Backend: `tsc --noEmit` oraz:

```sh
node --import tsx --test routes/productivity.test.ts services/focus-clock.test.ts services/focus-service.test.ts services/habitica.test.ts
```

Testy obejmują izolację kont, zakres zapisów preferencji, konflikty i ponowienia, zamkniętą kartę, pauzy, przerwy, anulowanie, północ oraz zmianę czasu. Testy BE zastępują bazę i Habitica kontrolowanymi implementacjami; nie zastępują próby z prawdziwym MongoDB i dwoma urządzeniami.

Istniejący adres `/__habitica-daily-preview` jest podglądem UI z przykładowymi danymi i panelem Pomodoro, bez zapisu na konto. Pozwala sprawdzić listę, układ mobilny oraz stany kontrolek. Nie potwierdza integracji z serwerem. T3–T6 pozostają poza zakresem.
