---
name: design-system
description: Twórz, dokumentuj i rozwijaj design system frontendu na podstawie wytycznych projektowych. Używaj do prac nad fundamentami wizualnymi, tokenami oraz wzorcami współdzielonych komponentów. Przy zmianie pojedynczego ekranu używaj go tylko wtedy, gdy zmiana wymaga rozszerzenia design systemu.
---

# Design system frontendu

## Wytyczne projektowe

Przed podjęciem decyzji projektowych odczytaj pliki Markdown (`*.md`) z katalogu [best-practices](../../../docs/design-system/best-practices/). Nazwy plików są dowolne. Wyprowadź docelowe fundamenty wizualne, tokeny i wzorce komponentów z zasad dotyczących bieżącego zadania oraz decyzji użytkownika.

Jeśli katalog jest pusty, niedostępny lub brakuje w nim zasad potrzebnych do wykonania zadania, zinwentaryzuj istniejące rozwiązania i wskaż brakujące decyzje. Ustal z użytkownikiem zasady potrzebne do zaprojektowania danego obszaru. Jeśli wytyczne są sprzeczne, wskaż konflikt i poproś o rozstrzygnięcie przed przyjęciem docelowej zasady.

## Kontekst obecnego frontendu

Frontend używa Angulara i PrimeNG. Konfigurację motywu znajdziesz w `src/app/app.config.ts` i `src/assets/scss/myPreset.ts`, wspólne style w `src/assets/scss/_variables.scss` i `src/styles.scss`, a współdzielone komponenty w `src/app/components/`. Sprawdź te miejsca i reprezentatywne ekrany, żeby ustalić stan obecny i zakres migracji.

## Projektowanie

1. Zdefiniuj fundamenty w zakresie zadania. Nadaj tokenom semantyczne nazwy odpowiadające ich roli, np. kolor tekstu drugorzędnego lub obramowanie pola. Wskaż wytyczną lub decyzję użytkownika, z której wynika dana reguła.
2. Opisz przeznaczenie, warianty i stany współdzielonych komponentów, w tym istotne stany interakcji i błędów. Wskaż, które istniejące komponenty spełniają docelowe zasady, a które wymagają dostosowania.
3. Dla specyfikacji zapisz zasady użycia, przykłady i mapowanie na kod. Przy wdrażaniu zacznij od wspólnych definicji i sprawdź zastosowanie na reprezentatywnym widoku. Zweryfikuj kontrast, widoczność fokusu, obsługę klawiatury oraz układ na wąskim i szerokim ekranie w zakresie zmiany. Odnotuj, co faktycznie udało się sprawdzić.
