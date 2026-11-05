---
name: apply-frontend-design-system
description: Dostosuj całą aplikację frontendową w tym repozytorium do design systemu przekazanego jako link lub plik, stosując projektowe best practices UI/UX. Używaj do wdrożenia systemu we wszystkich widokach, układach i komponentach współdzielonych. Nie używaj do samego projektowania systemu, audytu bez wdrożenia ani zmiany pojedynczego ekranu.
---

# Wdrożenie design systemu w całym frontendzie

## Ustal źródła i rozstrzygnij wątpliwości

1. Otwórz link lub plik przekazany przez użytkownika. Ustal, które strony, wersje lub sekcje definiują docelowe tokeny, komponenty, warianty, stany i reguły układu. Przy linku użyj właściwego dostępu do źródła, np. integracji Figma lub Penpot. Jeśli nie możesz odczytać materiału, poproś o dostęp lub czytelną wersję. Nie wyprowadzaj dokładnych wartości tokenów z samego zrzutu ekranu, jeśli materiał ich nie określa.
2. Przed zmianami przeczytaj wszystkie pliki Markdown w katalogu [projektowych best practices](../../../docs/design-system/best-practices/). Dostarczony system określa docelowy wygląd i wzorce, a praktyki projektu kierują implementacją, dostępnością i weryfikacją. Odróżniaj przykłady i heurystyki od wymagań. Jeśli trzeba zmienić wspólne fundamenty lub komponenty, zastosuj też instrukcję [design-system](../design-system/SKILL.md).
3. Gdy brakuje decyzji wpływającej na wygląd, dostępność lub zachowanie, źródła się różnią albo reguła nie daje się zastosować w istniejącym widoku, zapytaj użytkownika przed zmianą tego obszaru. Zbierz powiązane pytania; podaj ekran, konkretne źródła, możliwe rozwiązania i ich skutki. Nie przyjmuj milczenia za odpowiedź i nie wdrażaj wybranej przez siebie interpretacji. W międzyczasie zinwentaryzuj resztę lub wdrażaj niezależne, jednoznaczne zmiany. Bez dostępnego design systemu nie rozpoczynaj wdrożenia wizualnego.

## Przejdź przez całą aplikację

1. Zacznij od [tras Angulara](../../../src/app/app.routes.ts) i [konfiguracji modułów](../../../src/app/config/app-modules.config.ts); przejrzyj też nawigację, układy i komponenty. Zbuduj listę pokrycia: widoki publiczne i po zalogowaniu, trasy warunkowe, wspólne elementy nawigacji, formularze, modale i menu oraz istotne stany, np. ładowanie, brak danych, błąd i niedostępność. Oznacz trasy wyłączone, techniczne i niedostępne oraz powód. Nie zmieniaj flag ani dostępu tylko na potrzeby migracji. Ustal z użytkownikiem zakres obszarów, których przeznaczenie lub status są niejasne.
2. Zmapuj źródło na motyw PrimeNG, semantyczne tokeny i komponenty. Sprawdź [konfigurację motywu](../../../src/app/app.config.ts), [preset](../../../src/assets/scss/myPreset.ts), [zmienne SCSS](../../../src/assets/scss/_variables.scss), [style globalne](../../../src/styles.scss) oraz [komponenty współdzielone](../../../src/app/components/). Wprowadzaj wspólne zmiany centralnie, sprawdź je najpierw na reprezentatywnych widokach, a potem wdrażaj ekran po ekranie. Unikaj lokalnych kopii stylów i przypadkowych wartości.
3. Zachowaj funkcje produktu, przepływy, uprawnienia i integracje. Jeśli dostosowanie wymaga zmiany zachowania produktu, najpierw uzgodnij ją z użytkownikiem. Przy każdej zmianie wspólnego elementu sprawdź również pozostałe miejsca, w których jest używany.

## Zweryfikuj pokrycie i rezultat

- Uruchom build i testy istotne dla zmienionych ścieżek. Porównaj każdy dostępny widok ze źródłem w uruchomionej aplikacji. Sprawdź obsługiwane motywy, wąski i szeroki ekran, istotne stany, kontrast, widoczność fokusu i obsługę klawiatury, stosując projektową checklistę.
- Dla każdego obszaru oznacz wynik: wdrożono, już zgodny, wyłączony lub poza ustalonym zakresem, zablokowany albo niezweryfikowany. Rozróżnij sprawdzenie w kodzie od sprawdzenia w przeglądarce. Jeśli brakuje dostępu lub danych testowych, wskaż, których widoków lub stanów nie udało się obejrzeć i czego potrzeba, by to zrobić.
- Na koniec podaj wykorzystane źródła, najważniejsze zmiany, pokrycie widoków i wynik weryfikacji. Wymień uzgodnione odstępstwa oraz otwarte decyzje. Nie deklaruj pełnej zgodności, jeśli część zakresu czeka na decyzję albo nie została sprawdzona.
