---
name: decompose-tasks
description: Przekształcaj doprecyzowane user stories i wymagania, zwłaszcza wynik user-story-refinement, w plan implementacji z wykonalnymi zadaniami, kryteriami akceptacji, zależnościami i pokryciem wymagań, zapisany jako plik Markdown. Używaj do dekompozycji funkcji, zmian lub błędów przed implementacją; odkrywanie potrzeb i doprecyzowanie luźnej idei pozostaw user-story-refinement. Nie używaj do samego planowania dnia ani wykonywania gotowego planu.
---

# Dekompozycja zadań

Zamień uzgodnione wymagania w plan, który można przekazać do implementacji bez odtwarzania całej rozmowy. W przepływie `user-story-refinement → decompose-tasks` refinement ustala potrzeby i zachowanie produktu, a dekompozycja przekłada je na wykonalne zadania oraz sposób ich sprawdzenia. Prowadź rozmowę i przygotuj wynik w języku użytkownika. Samo przygotowanie planu nie oznacza rozpoczęcia implementacji ani utworzenia zadań w zewnętrznym systemie.

## Przyjmij wynik refinementu

Odczytaj wynik `user-story-refinement` z bieżącej rozmowy lub wskazanego dokumentu, uwzględniając późniejsze korekty użytkownika. Przyjmij jego cel, role, user stories, zakres i wyłączenia, scenariusze, reguły, kryteria akceptacji oraz otwarte kwestie. Wynik w rozmowie jest pełnoprawnym wejściem: nie wymagaj pliku, konkretnego szablonu ani ponownego uruchamiania refinementu. Równoważna specyfikacja przygotowana inną metodą również wystarcza.

Nie rozpoczynaj ponownie wywiadu produktowego ani nie proś o powtórzenie już uzgodnionych informacji. Zachowaj znaczenie wymagań i kryteriów: nie poszerzaj zakresu, nie zmieniaj reguł ani nie zamieniaj propozycji w decyzje. Wybory techniczne dobieraj w granicach uzgodnionego zachowania.

Zachowaj istniejące identyfikatory user stories i kryteriów. Jeśli ich brakuje, nadaj krótkie odwołania na potrzeby planu, np. US1 i US1-AC1, bez zmiany treści ustaleń. Utrzymuj powiązanie wymagań źródłowych z zadaniami.

Status `doprecyzowany` oznacza ustalone wymagania produktowe; gotowość planu do implementacji oceń po sprawdzeniu zależności i kontekstu technicznego. Przy wejściu `roboczym` przenieś otwarte pytania i ich wpływ na zadania. Możesz planować niezależne fragmenty, ale nie uznawaj blokujących kwestii za rozstrzygnięte.

Jeżeli użytkownik wywoła dekompozycję z samą luźną ideą, wskaż najważniejsze braki i zaproponuj ich wyjaśnienie przez `user-story-refinement`. Nie odsyłaj do pełnego refinementu z powodu pojedynczego braku w poza tym wystarczających wymaganiach. Jeżeli użytkownik chce od razu plan roboczy, przygotuj go warunkowo z jawnymi założeniami i blokadami.

## Sprawdź kontekst implementacji i luki

Wykorzystaj informacje z rozmowy i wskazanych materiałów. Jeśli użytkownik pracuje w repozytorium, sprawdź tylko kontekst potrzebny do planu: instrukcje projektu, istniejące rozwiązania i miejsca integracji. Nie wymyślaj stosu technologicznego, nazw plików, API ani ograniczeń. Bez dostępu do kodu opisz obszary logiczne i oznacz szczegóły techniczne do sprawdzenia.

Zestaw uzgodnione wymagania z obecnym stanem rozwiązania. Sprawdź istniejące komponenty, modele danych, integracje i ograniczenia tylko wtedy, gdy wpływają na podział lub wykonalność prac. Jeśli kod ujawnia konflikt z wymaganiami, opisz go i potrzebną decyzję, zamiast po cichu dostosowywać wymagania do kodu. Przy błędzie wykorzystaj ustalony objaw, oczekiwane zachowanie i warunki odtworzenia; nie przedstawiaj niezweryfikowanej przyczyny jako faktu. Brak dowodów może uzasadniać pierwsze zadanie diagnostyczne.

Rozróżniaj:

- **Ustalenie** — informacja podana przez użytkownika lub potwierdzona w materiale; przy istotnych szczegółach wskaż źródło.
- **Założenie** — jawnie proponowany wybór, którego jeszcze nie potwierdzono.
- **Pytanie otwarte** — brak lub sprzeczność wymagające decyzji.

## Wyjaśnij tylko luki wpływające na plan

Dopytuj tylko o nierozstrzygnięte kwestie, które zmieniają podział, wykonalność, kolejność, kryteria lub istotne decyzje implementacyjne. Najpierw sprawdź, czy odpowiedź wynika już z refinementu lub dostępnego kontekstu technicznego. Krótko pokaż, jak odpowiedź wpłynie na plan. Podawaj sensowne opcje i rekomendację, jeśli istnieją, zostawiając możliwość własnej odpowiedzi. Jeśli brakuje decyzji produktowej, nazwij konkretną lukę; nie otwieraj na nowo pozostałych uzgodnień.

Jeśli pytania są potrzebne, zacznij od małej grupy najważniejszych kwestii, które odblokują dalszy podział. Nie wysyłaj pełnego formularza na zapas. Nie pytaj o informacje już dostępne i nie wymagaj decyzji o szczegółach, które da się rozstrzygnąć podczas implementacji bez zmiany wymagań. Proste i łatwo odwracalne wybory techniczne przedstaw jako jawne założenia.

Przy dostępnym narzędziu pytań użyj go; w przeciwnym razie zapytaj w rozmowie. W trakcie oczekiwania można opracować niezależne części planu. Nie rozstrzygaj pytań blokujących przez sam upływ czasu lub brak odpowiedzi. Jeśli odpowiedzi nie ma, pozostaw zależne zadania jako zablokowane, a wynik jako roboczy. Jeżeli użytkownik zleca plan bez dopytywania, przygotuj go warunkowo, z wyraźnymi założeniami i nierozstrzygniętymi decyzjami.

Po odpowiedziach zaktualizuj ustalenia i podział. Dopytuj ponownie tylko o pozostałe istotne luki. Jeśli wejście jest wystarczające, przejdź od razu do dekompozycji bez dodatkowych pytań ani rundy zatwierdzania.

## Podziel na wykonalne zadania

Dobieraj szczegółowość do skali. Mała zmiana może wymagać jednego zadania; większą dziel według spójnych, możliwych do sprawdzenia rezultatów. Preferuj fragmenty dostarczające działające zachowanie. Osobne zadania techniczne, np. migrację lub kontrakt integracyjny, wydziel, gdy mają własny rezultat albo odblokowują dalszą pracę.

Każdemu zadaniu nadaj stabilny identyfikator, np. T1, i tytuł opisujący czynność oraz rezultat. Podaj:

- **Cel i zakres:** co powstanie lub się zmieni; istotne granice odpowiedzialności.
- **Pokrywane wymagania:** odwołania do user stories i kryteriów źródłowych. Zadanie techniczne powiąż z wymaganiem, które umożliwia zrealizować, albo z konkretną potwierdzoną zależnością.
- **Założenia do implementacji:** wymagane zachowanie, reguły i przypadki brzegowe istotne dla tego zadania; oddziel potwierdzone wymagania od proponowanych wyborów. Wskaż istniejące elementy do wykorzystania, jeśli je sprawdzono.
- **Kryteria akceptacji zadania:** obserwowalne warunki ukończenia, na tyle konkretne, by wykonawca i odbiorca mogli ocenić wynik. Wyprowadź je z przypisanych kryteriów źródłowych i potrzeb danego zadania. Techniczne warunki ukończenia mogą je uszczegóławiać, ale nie zastępują ani nie osłabiają kryteriów produktowych. Nie ograniczaj ich do „działa poprawnie”.
- **Zależności i blokady:** identyfikatory poprzedników, potrzebne decyzje lub materiały. Dla założeń i pytań wspólnych można użyć odwołań A1 i Q1 zamiast powielać treść.
- **Weryfikacja:** proporcjonalny sposób sprawdzenia rezultatu, np. przejście scenariusza, kontrola danych lub odpowiedni test. Nie twórz osobnego zadania testowego automatycznie.

Nie rozbijaj planu na pojedyncze operacje edycyjne ani nie dodawaj refaktoryzacji, dokumentacji czy infrastruktury bez związku z celem. Zadanie badawcze powinno kończyć się konkretną decyzją lub materiałem potrzebnym do dalszej implementacji. Nie dodawaj estymacji, właścicieli ani terminów bez potrzeby wynikającej z prośby lub kontekstu.

Jedna user story może wymagać kilku zadań; wspólne zadanie może obsługiwać kilka stories. Gdy kryterium wymaga współdziałania kilku zadań, wskaż odpowiedzialne zadania i sposób sprawdzenia całego scenariusza po ich połączeniu. Nie uznawaj spełnienia całego kryterium wyłącznie na podstawie ukończenia jednego fragmentu.

## Zwróć założenia gotowe do przekazania

Przedstaw wynik w zwartej strukturze, pomijając puste sekcje:

1. **Wymagania wejściowe:** źródło i status refinementu lub specyfikacji, cel, user stories, kryteria produktowe, zakres i istotne wyłączenia. Zachowaj odwołania i znaczenie ustaleń; nie kopiuj historii rozmowy.
2. **Wspólne ustalenia i założenia:** jasno rozdzielone fakty oraz proponowane wybory; bez powtarzania całej rozmowy.
3. **Zadania do implementacji:** karty z polami opisanymi powyżej. Przy bardzo prostym zakresie skróć karty, zachowując rezultat, kryteria i istotne założenia.
4. **Kolejność i zależności:** proponowana kolejność oraz zadania możliwe do wykonania równolegle, jeśli ma to znaczenie.
5. **Otwarte pytania i ryzyka:** tylko konkretne kwestie wpływające na wykonanie; wskaż, które zadania blokują.

Przed oddaniem sprawdź, czy każda user story i każde kryterium źródłowe ma pokrycie w zadaniach i weryfikacji albo jawną blokadę, każde zadanie ma uzasadnienie w zakresie, zadania nie dublują pracy, a zależności nie tworzą cyklu. W prostym planie wystarczą odwołania w kartach; w większym dodaj zwartą tabelę kryterium → zadania → weryfikacja. Sprawdź również, czy żadne założenie nie zostało przedstawione jako zatwierdzony fakt. Oznacz plan jako roboczy, jeśli istotne pytania nadal blokują implementację. Nie zmieniaj statusu dokumentu źródłowego na podstawie samego przygotowania planu.


## Zapisz artefakt

Zapisuj przygotowaną dekompozycję jako plik Markdown (`.md`), również gdy przedstawiasz plan roboczy z otwartymi pytaniami. Sam zestaw pytań przed rozpoczęciem planu nie wymaga osobnego pliku. Jeśli użytkownik wyraźnie prosi o wynik tylko w rozmowie, uszanuj ten wybór.

Wybierz miejsce w tej kolejności:

1. Ścieżka wskazana przez użytkownika lub wymagana przez instrukcje środowiska.
2. W projekcie: istniejący katalog przeznaczony na plany implementacji lub dekompozycje; sprawdź konwencję projektu, zanim dodasz nową.
3. W projekcie bez takiej konwencji: `docs/tasks/<temat>.md` względem katalogu głównego projektu.
4. Poza projektem: katalog wyników bieżącej rozmowy wskazany przez środowisko, a jeśli go nie określono — `outputs/<temat>.md` w bieżącym katalogu roboczym.

Użyj krótkiej nazwy tematu, małymi literami, z myślnikami, np. `eksport-raportow.md`. Domyślnie utrzymuj jeden dokument dla jednej dekompozycji, ze wspólnymi założeniami i wszystkimi zadaniami. Nie twórz osobnego pliku dla każdego zadania, chyba że użytkownik lub konwencja projektu tego wymaga.

Dokument powinien być samodzielny: zawierać tytuł, status planu (`roboczy` lub `gotowy do implementacji`) oraz istotną treść wyniku opisaną powyżej, w tym wymagania potrzebne do wykonania zadań. Jeśli refinement ma osobny dokument, podaj odwołanie do niego, ale nie zastępuj nim całej treści wymagań. Domyślnie zapisuj dekompozycję jako osobny artefakt, zachowując dokument refinementu. Status gotowości opisuje kompletność planu, a nie wykonanie zadań. Nie oznaczaj planu jako gotowego, gdy pozostają blokujące pytania. Nie kopiuj całej rozmowy do pliku.

Przy dalszym doprecyzowaniu tej samej zmiany aktualizuj istniejący artefakt, zachowując identyfikatory zadań i uwzględniając zmiany wprowadzone przez użytkownika. Przed zapisem przeczytaj istniejący plik. Jeśli ta sama nazwa dotyczy innej zmiany, wybierz rozróżniającą nazwę zamiast nadpisywać dokument. Nie zapisuj planów w katalogu zainstalowanego skilla.

Po zapisie sprawdź, czy plik zawiera aktualny plan, i podaj w odpowiedzi klikalny link do niego oraz krótkie podsumowanie. Zapis lokalnego artefaktu nie oznacza commita, publikacji ani synchronizacji z zewnętrznym narzędziem. Jeśli zapis jest niedostępny, podaj treść w rozmowie i jasno zaznacz, że plik nie został zapisany.
