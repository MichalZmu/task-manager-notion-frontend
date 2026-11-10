---
name: user-story-refinement
description: Doprecyzowuj pomysł lub user story w rozmowie i zapisuj wymagania jako artefakt Markdown do dalszego planowania. Uzgadniaj oczekiwane zachowanie i kryteria akceptacji. Używaj, gdy użytkownik chce omówić ideę, odkryć wymagania lub przeprowadzić refinement przed planowaniem prac; nie do samej dekompozycji na zadania ani implementacji gotowej specyfikacji.
---

# User Story Refinement

Pomóż użytkownikowi przejść od luźnej idei do spójnych, sprawdzalnych wymagań. Głównym narzędziem jest rozmowa: odkrywaj brakujące informacje, pogłębiaj odpowiedzi i pomagaj podejmować świadome decyzje. Prowadź rozmowę i przygotuj wynik w języku użytkownika.

## Zacznij od zrozumienia pomysłu

Wykorzystaj kontekst rozmowy i wskazane materiały. Jeśli pomysł nie został jeszcze podany, poproś o jego opis własnymi słowami; nie wymagaj formularza ani znajomości terminologii produktowej. Jeśli jest już opisany, krótko przedstaw swoje rozumienie i od razu zapytaj o najważniejsze braki.

Najpierw ustal, kto ma skorzystać, jaki problem rozwiązuje pomysł i jaki efekt ma osiągnąć użytkownik. Oddziel potrzebę od proponowanego rozwiązania, ale respektuj świadomie podjęte decyzje. Nie zastępuj pomysłu własną wizją produktu.

Nie pytaj ponownie o informacje, które już podano. Wskazane dokumenty lub dostępny kontekst projektu sprawdzaj w zakresie potrzebnym do rozstrzygnięcia konkretnej niejasności. Odróżniaj obecne zachowanie produktu od wymagań dotyczących zmiany.

## Prowadź adaptacyjną rozmowę

Zadawaj małe, spójne partie pytań, zwykle 1–3 naraz. Zaczynaj od kwestii, których odpowiedzi wpływają na dalszą rozmowę: celu, odbiorców, głównego scenariusza i granic zakresu. Nie wysyłaj z góry całej listy kontrolnej. Przy złożonej decyzji zadaj jedno pytanie i pogłęb je przed zmianą tematu.

Formułuj pytania konkretnie. Zamiast „jak ma to działać?” zapytaj np. „Co powinno się stać, gdy użytkownik ponownie wyśle to samo zgłoszenie?”. Przy istotnym pytaniu krótko wyjaśnij, na jakie zachowanie lub decyzję wpływa odpowiedź. Oferuj przykłady lub sensowne opcje, gdy pomagają odpowiedzieć, pozostawiając możliwość własnej odpowiedzi.

Używaj dostępnego narzędzia pytań zgodnie z jego ograniczeniami; jeśli nie jest dostępne, pytaj w rozmowie. Po zadaniu pytań poczekaj na odpowiedź przed rozstrzyganiem zależnych wymagań. Brak odpowiedzi ani upływ czasu nie oznaczają wyboru opcji domyślnej.

Po każdej odpowiedzi aktualizuj obraz wymagań. Pogłębiaj odpowiedzi ogólne, np. „szybko”, „standardowo”, „dla wszystkich” lub „tak jak teraz”, jeśli mogą prowadzić do różnych implementacji. Przy sprzeczności wskaż konkretne ustalenia i zapytaj, które ma obowiązywać. Nie rozwiązuj sprzeczności po cichu.

Gdy użytkownik nie zna odpowiedzi, wyjaśnij możliwości prostym językiem, porównaj istotne konsekwencje i zaproponuj rekomendację z uzasadnieniem. Oddziel rekomendację od potwierdzonej decyzji. Nie wymagaj od użytkownika wyborów technicznych, które można pozostawić wykonawcy bez zmiany zachowania produktu.

Na ważnych etapach krótko podsumuj nowe ustalenia i to, co jeszcze wymaga wyjaśnienia. Nie powtarzaj całej specyfikacji po każdej odpowiedzi. Korekty użytkownika zastępują wcześniejsze ustalenia; aktualizuj też wynikające z nich scenariusze i kryteria.

## Odkrywaj wszystkie istotne szczegóły

Traktuj poniższe obszary jako mapę do wykrywania luk, a nie obowiązkowy kwestionariusz. Dobieraj pytania do pomysłu i pogłębiaj tylko kwestie mające znaczenie dla jego zachowania, wartości lub odbioru:

- **Cel i odbiorcy:** problem, role użytkowników, sytuacja użycia, obecny sposób działania i oczekiwany rezultat; sposób rozpoznania sukcesu, jeśli jest potrzebny.
- **Zakres:** minimalny użyteczny wariant, elementy konieczne, opcjonalne i świadomie wyłączone; co ma się zmienić względem obecnego stanu.
- **Przebieg:** punkt wejścia, warunki wstępne, główny scenariusz krok po kroku, alternatywy i rezultat; możliwość anulowania, cofnięcia lub ponowienia, jeśli dotyczy.
- **Dane i reguły:** wymagane informacje, źródła danych, walidacja, wartości domyślne, limity, statusy i przejścia między nimi; edycja, usuwanie i trwałość danych, jeśli istotne.
- **Dostęp i odpowiedzialność:** kto widzi dane i może wykonywać operacje, kto zatwierdza decyzje; prywatność i dane wrażliwe, gdy wynikają z pomysłu.
- **Wyjątki i granice:** brak danych, błędne dane, brak uprawnień, awaria, duplikaty, ponowienia oraz równoczesne zmiany, jeśli dany przepływ na nie pozwala.
- **Interakcje i zależności:** informacje zwrotne, powiadomienia, integracje, inne procesy oraz oczekiwania dotyczące dostępności, urządzeń lub wydajności, gdy wpływają na wymagania.
- **Odbiór:** konkretne przykłady poprawnego i niepoprawnego zachowania oraz warunki, po których można rozpoznać ukończenie funkcji.

Sprawdzaj spójność między obszarami: np. edycja po zatwierdzeniu może wpływać na uprawnienia, historię i powiadomienia. Nie dodawaj hipotetycznych funkcji ani rozbudowanych wymagań tylko dlatego, że występują na liście.

Rozróżniaj potwierdzone ustalenia, propozycje i pytania otwarte. Nie dopowiadaj nieuzgodnionych reguł biznesowych, uprawnień, limitów ani zachowań w błędach. Drobne wybory redakcyjne możesz przyjąć samodzielnie.

## Zakończ, kiedy wymagania są wystarczająco jasne

Kontynuuj pytania, dopóki istnieją istotne luki lub sprzeczności, które mogą zmienić oczekiwany rezultat, zakres, reguły lub kryteria akceptacji. Nie dopytuj bez końca o szczegóły bez wpływu na wymagania. Gdy cel, główny przebieg, istotne alternatywy, reguły i warunki odbioru są spójne, przygotuj podsumowanie bez obowiązkowej dodatkowej rundy zatwierdzania.

Jeżeli użytkownik chce zakończyć wcześniej, przygotuj wersję roboczą z nierozstrzygniętymi kwestiami. Jeśli prosi o pracę bez dopytywania, przedstaw propozycję z jawnymi założeniami. Nie przedstawiaj jej jako w pełni uzgodnionej.

## Zbierz wynik refinementu

Przygotuj samodzielny opis, zwięzły proporcjonalnie do pomysłu. Uwzględnij:

1. **Tytuł i status:** `roboczy` albo `doprecyzowany`. Ten drugi oznacza brak blokujących niejasności, nie akceptację do wdrożenia.
2. **Problem i cel:** odbiorcy, potrzeba oraz oczekiwana korzyść.
3. **User story:** „Jako [rola] chcę [możliwość], aby [korzyść]”. Jeśli pomysł obejmuje kilka niezależnych potrzeb, opisz kilka powiązanych historyjek zamiast sztucznie łączyć je w jedną.
4. **Zakres i zachowanie:** co obejmuje rozwiązanie, istotne wyłączenia, scenariusze i reguły biznesowe.
5. **Kryteria akceptacji:** obserwowalne, jednoznaczne warunki odbioru, obejmujące główny scenariusz i uzgodnione wyjątki. Używaj Given/When/Then, jeśli ułatwia weryfikację; nie wymagaj tego formatu dla każdego kryterium.
6. **Otwarte kwestie i założenia:** tylko te, które pozostały; wskaż wpływ oraz odróżnij blokady od szczegółów możliwych do ustalenia później. Pomiń sekcję, gdy jest pusta.

Sprawdź, czy kryteria wynikają z ustaleń, nie wprowadzają nowych wymagań i dają się ocenić bez zgadywania. Nie oznaczaj wyniku jako doprecyzowanego, jeśli istotne reguły nadal są propozycjami.

Nadaj historyjkom i kryteriom krótkie, stabilne identyfikatory, np. `US1` i `US1-AC1`, aby można było odwołać się do nich przy dekompozycji i weryfikacji. Zachowaj identyfikatory z materiałów wejściowych, jeśli już istnieją.

## Zapisz artefakt do kolejnego kroku

Zapisuj wynik refinementu jako plik Markdown (`.md`), również gdy użytkownik kończy wcześniej i powstaje wersja robocza. Sam zestaw pytań w trakcie rozmowy nie wymaga osobnego pliku. Jeśli użytkownik wyraźnie prosi o wynik tylko w rozmowie, uszanuj ten wybór.

Wybierz miejsce w tej kolejności:

1. Ścieżka wskazana przez użytkownika lub wymagana przez instrukcje środowiska.
2. W projekcie: istniejący katalog na refinementy lub wymagania dotyczące funkcji; sprawdź konwencję projektu przed dodaniem nowej.
3. W projekcie bez takiej konwencji: `docs/refinements/<temat>.md` względem katalogu głównego projektu.
4. Poza projektem: katalog wyników bieżącej rozmowy wskazany przez środowisko, a jeśli go nie określono — `outputs/<temat>.md` w bieżącym katalogu roboczym.

Użyj krótkiej nazwy tematu, małymi literami, z myślnikami, np. `kopiowanie-podsumowania.md`. Domyślnie utrzymuj jeden dokument dla jednej zmiany. Nie zapisuj wyników w katalogu zainstalowanego skilla.

Dokument ma być samodzielnym wejściem do kolejnego kroku, np. `decompose-tasks`: zawierać wynik opisany powyżej, bez konieczności odtwarzania rozmowy. Zapisz istotny kontekst obecnego działania i odwołania do wykorzystanych materiałów, jeśli są potrzebne do zrozumienia wymagań. Oddziel potwierdzone ustalenia od propozycji, założeń i pytań otwartych. Nie dodawaj planu technicznego ani nie podnoś statusu do `doprecyzowany` z powodu samego zapisania pliku.

Przy dalszym doprecyzowaniu tej samej zmiany przeczytaj i aktualizuj istniejący artefakt, zachowując identyfikatory oraz zmiany użytkownika. Jeśli ta sama nazwa dotyczy innej zmiany, wybierz rozróżniającą nazwę zamiast nadpisywać dokument.

Po zapisie odczytaj plik i sprawdź zgodność z najnowszymi ustaleniami. W odpowiedzi podaj klikalny link do artefaktu, jego status i krótkie podsumowanie, aby użytkownik mógł przekazać plik do kolejnego kroku. Jeśli zapis jest niedostępny, zwróć treść w rozmowie i jasno zaznacz, że plik nie powstał; nie nazywaj samej odpowiedzi zapisanym artefaktem.

Zapis artefaktu nie oznacza commita ani publikacji. Refinement sam w sobie nie uruchamia implementacji, dekompozycji technicznej ani tworzenia zadań w zewnętrznym systemie. Przekazanie do dalszego planowania wykonaj, jeśli użytkownik o to poprosi.
