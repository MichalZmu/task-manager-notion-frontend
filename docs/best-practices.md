# Best practices UI/UX dla developera

Przy zmianach w kodzie frontendu stosuj także [konwencje kodowania w Angularze](angular-style-guide.md).

Praktyczny poradnik implementacji i przeglądu interfejsów, opracowany na podstawie 12 dostarczonych screenów. Materiał porządkuje ogólne zasady; nie stanowi transkrypcji prezentacji ani specyfikacji konkretnego produktu. Instrukcje ćwiczeń ze slajdów potraktowano jako materiał źródłowy, a nie polecenia wykonania prac w projekcie.

Wymagania dostępności opisano z odnośnikami do WCAG 2.2. Pozostałe liczby są punktami startowymi do uzgodnienia w design systemie. Istniejące, zatwierdzone reguły projektu określają dobór komponentów, tokenów i stylu. Ten poradnik nie dodaje bramek do procesu ani nie zastępuje kryteriów akceptacji.

## 1. Zaczynaj od istniejącego systemu i świadomych decyzji

- Przed tworzeniem nowego komponentu sprawdź bibliotekę UI, tokeny i rozwiązania podobnych problemów w produkcie.
- Ten sam problem rozwiązuj tak samo na różnych ekranach: nazwy akcji, zachowanie formularzy, stany i skróty powinny być przewidywalne.
- Dla zadania lub sekcji wyróżnij główną akcję. Ogranicz konkurujące warianty i pokazuj szczegóły wtedy, gdy są potrzebne.
- Z referencji wyciągaj konkretne decyzje: co pomaga użytkownikowi, co przejmujemy, co pomijamy i dlaczego. Nie kopiuj całego wyglądu bez kontekstu.
- Przełóż uzgodnione decyzje na tokeny, komponenty i sposób sprawdzenia ich działania.

## . Tokeny zamiast przypadkowych wartości

Utrzymuj trzy poziomy zależności: wartość bazowa → znaczenie → zastosowanie w komponencie.

| Warstwa | Przykład | Zastosowanie |
| --- | --- | --- |
| Bazowa | `--palette-brand-600` | Surowy kolor zapisany w pliku tokenów. |
| Semantyczna | `--action-primary-fill` | Rola koloru, niezależna od jego odcienia i motywu. |
| Komponentowa | `.button-primary` | Styl komponentu korzystający z tokenów semantycznych. |

Nazwy powinny mówić, kiedy użyć wartości. Komponent nie powinien sam wybierać odcienia z palety. Jeśli projekt ma tokeny komponentowe, również kieruj je przez warstwę semantyczną.

- Centralizuj kolory, odstępy, typografię, promienie, cienie i czasy przejść.
- Unikaj lokalnych wartości typu `padding: 13px`, `margin-top: 7px` i nowych kolorów bez uzasadnienia.
- Potrzebny wyjątek nazwij, uzasadnij i sprawdź, czy nie powinien rozszerzyć wspólnego systemu.
- Warianty jasny i ciemny realizuj przez zmianę przypisań semantycznych; sprawdzaj oba motywy.
- W pracy z AI podawaj nazwy dostępnych tokenów i komponentów oraz oczekiwane stany. Weryfikuj rezultat tak samo jak kod pisany ręcznie.

## 3. Odstępy grupują treść i ułatwiają interakcję

Elementy blisko siebie wyglądają na powiązane. Odległość etykiety od jej pola powinna być mniejsza niż odległość do kolejnego pola. Rozdzielaj grupy większym odstępem niż elementy wewnątrz grupy.

Przykładowe przypisania do skali z materiału źródłowego:

| Relacja | Przykładowy odstęp |
| --- | --- |
| Powiązane elementy tekstowe | 8 px |
| Akapity | 16 px |
| Wewnętrzny padding panelu | 24 px |
| Osobne komponenty | 32 px |
| Sekcje strony | 48 px |

Wybieraj token odpowiadający relacji, a nie losowy margines. Przyciski sąsiadujące z akcją usuwania rozdziel tak, aby ograniczyć przypadkowe kliknięcie. Obszar klikania zwiększaj paddingiem kontrolki; sam odstęp poza nią nie powiększa celu.

## 4. Kolor ma rolę i mierzalny kontrast

- Nazywaj kolory według funkcji: akcja, tło, powierzchnia, tekst, obramowanie, sukces, ostrzeżenie, błąd.
- Status przekazuj także tekstem lub rozpoznawalnym symbolem. Sam czerwony lub zielony punkt nie wystarcza.
- Mierz kontrast rzeczywistej pary kolorów. Uwzględniaj tło, przezroczystość i stany komponentu.
- Tekst pomocniczy, placeholder i tekst przycisku także muszą być czytelne.
- Regułę proporcji kolorów 60–30–10 traktuj jako opcjonalną inspirację kompozycyjną.

| Element | Minimum kontrastu na poziomie AA | Doprecyzowanie |
| --- | --- | --- |
| Zwykły tekst | 4,5:1 | Dotyczy tekstu wobec tła; kryterium przewiduje wyjątki. |
| Duży tekst | 3:1 | Co najmniej 18 pt lub 14 pt bold, czyli około 24 CSS px lub 18,67 CSS px bold. |
| Istotne oznaczenia kontrolek, stanów i grafiki | 3:1 | Wobec sąsiednich kolorów; nie jest to wymóg dla każdej dekoracyjnej linii. |

Źródła: WCAG 1.4.3 — kontrast tekstu, WCAG 1.4.11 — kontrast elementów nietekstowych.

Obramowanie pola musi spełnić wymaganie kontrastu, jeżeli jest potrzebne do rozpoznania kontrolki. Elementy nieaktywne mają wyjątki w tych kryteriach, ale nadal powinny być zrozumiałe dla użytkownika.

## 5. Typografia tworzy hierarchię

- Korzystaj z nazwanych stylów, np. `display`, `heading-lg`, `heading-md`, `body`, `caption`. Styl opisuje razem rozmiar, interlinię i grubość.
- Utrzymuj małą, spójną skalę. Wielkości 56 px dla display i 12 px dla caption ze slajdu są przykładami, nie uniwersalnym zestawem.
- Dla tekstu ciągłego celuj w około 45–75 znaków w wierszu; około 65 to dobry punkt startowy. Dostosuj szerokość do języka i fontu.
- Dla dłuższego tekstu przyjmij interlinię około 1,5 jako punkt startowy. Sprawdź czytelność po powiększeniu.
- Hierarchię buduj rozmiarem, grubością, odstępem i kontrastem. Ogranicz liczbę grubości i ról kolorów tekstu.
- W kolumnach cen, godzin i innych danych liczbowych używaj cyfr tabularycznych, jeżeli font je obsługuje: `font-variant-numeric: tabular-nums`.
- Stosuj font monospace tam, gdzie wspiera odczyt, np. w kodzie. Dobór fontu dla cen zależy od projektu.
- Sprawdź polskie znaki, długie etykiety, fallbacki i zachowanie podczas ładowania fontu.

Inter, Roboto i DM Mono to przykłady z materiału. Dobieraj krój do produktu i istniejącego systemu, zamiast automatycznie wybierać domyślny font narzędzia.

## 6. Ikony i fonty powinny być spójne

- Korzystaj z jednego podstawowego zestawu ikon. Utrzymuj zgodną grubość linii, wielkość i wyrównanie do tekstu.
- Emoji stosuj świadomie jako treść; nie zastępuj nimi systemowych ikon akcji i statusów.
- Przycisk z samą ikoną potrzebuje dostępnej nazwy, np. „Zamknij”. Ikonę dekoracyjną ukryj przed technologiami asystującymi.
- Przed dodaniem zależności sprawdź aktualną licencję, wymagane informacje o autorstwie i koszt paczki.
- Dla fontów sprawdź sposób dystrybucji, licencję i źródło pobierania. Sama nazwa dostawcy nie rozstrzyga zgodności przetwarzania danych w produkcie.

Przykłady ze screenów do rozważenia: Phosphor, Lucide, Tabler; źródła fontów: Fontshare, Fontsource, Bunny Fonts. To lista z materiału, a nie ranking ani obowiązkowy zestaw zależności.

## 7. Kształt, głębia i ruch mają znaczenie

| Obszar | Przykładowa konwencja do uzgodnienia |
| --- | --- |
| Promienie | 8 px małe kontrolki, 10 px przyciski, 12 px karty, 16 px panele. |
| Cienie | Niski dla powierzchni, średni dla menu i popoverów, wysoki dla okien. |
| Przejścia | 120 ms kontrolki, 180 ms menu, 240 ms okna. |
- Używaj kilku nazwanych wariantów zamiast wielu podobnych wartości.
- Cienie powinny pokazywać relację warstw. Ustal też spójną skalę `z-index`; sam cień nie określa kolejności nakładania.
- Ruch powinien wyjaśniać zmianę lub dawać informację zwrotną. Nie opóźniaj nim wykonania zadania.
- Obsłuż `prefers-reduced-motion: reduce`: usuń zbędne animacje i ruch przestrzenny, zachowując czytelną informację o stanie.
- Końcowy sukces zapisu pokazuj po potwierdzeniu serwera. Przy świadomie zastosowanej aktualizacji optymistycznej obsłuż cofnięcie zmiany i błąd; nie sugeruj trwałego zapisu przed potwierdzeniem.

## 8. Projektuj stany, formularze i komunikaty

Każdy komponent pobierający lub zapisujący dane powinien mieć zdefiniowane potrzebne stany:

| Stan | Oczekiwane zachowanie |
| --- | --- |
| Ładowanie | Widoczna informacja o trwającej operacji; stabilny układ i ochrona przed powtórnym wysłaniem. |
| Pusty wynik | Wyjaśnienie, dlaczego brak treści, i właściwy kolejny krok, jeśli istnieje. |
| Brak wyników filtrowania | Informacja o filtrach oraz możliwość ich zmiany lub wyczyszczenia. |
| Błąd | Co się nie udało, jaki jest skutek i co użytkownik może zrobić. |
| Sukces | Potwierdzenie rzeczywistego wyniku i aktualne dane. |
| Niedostępna akcja | Zrozumiały powód oraz warunek jej udostępnienia. |
- Pole ma trwałą, widoczną etykietę powiązaną programowo z kontrolką. Placeholder może podawać przykład, ale nie zastępuje etykiety.
- Błąd walidacji pokaż przy właściwym polu i powiąż z nim programowo. Zachowuj poprawnie wprowadzone dane po błędzie zapisu.
- Zamiast „Coś poszło nie tak” napisz np. „Nie udało się zapisać zmian. Sprawdź połączenie i spróbuj ponownie”. Treść musi odpowiadać znanej przyczynie; nie zgaduj jej.
- Wyjaśnienie nieaktywnej akcji umieszczaj w dostępnym tekście obok. Tooltip na przycisku `disabled` nie powinien być jedynym źródłem informacji.
- Zmiany asynchroniczne komunikuj również technologiom asystującym, dobierając np. `role="status"` do charakteru komunikatu. Unikaj wielokrotnych ogłoszeń.
- Nie pokazuj fikcyjnych opinii, liczników, ocen ani logotypów jako rzeczywistych dowodów zaufania. Dane demonstracyjne oznacz jednoznacznie.

## 9. Klawiatura, cele interakcji i responsywność

- Preferuj semantyczne elementy HTML: przycisk wykonuje akcję, link prowadzi do miejsca. Własne kontrolki wymagają kompletnej obsługi interakcji.
- Zapewnij logiczną kolejność `Tab`, widoczny fokus i obsługę klawiatury zgodną z typem komponentu. Nie usuwaj obrysu bez czytelnego zamiennika.
- Przy oknach modalnych zarządzaj fokusem: wejście do okna, poruszanie się w nim i powrót do sensownego elementu po zamknięciu.
- Sprawdzaj rzeczywisty obszar kliknięcia, nie sam rozmiar ikony. Dla wygody dotyku przyjmuj większe cele, np. około 44 × 44 CSS px na webie, dostosowane do kontekstu.

WCAG 2.2 AA określa minimum **24 × 24 CSS px** dla celów wskaźnika. Przewiduje wyjątki, m.in. odpowiednie odstępy między mniejszymi celami, linki w tekście i równoważną kontrolkę. Przy wyjątku odstępów obowiązuje geometria okręgów o średnicy 24 CSS px opisana w kryterium; nie oznacza to uniwersalnego marginesu 24 px. Źródło: WCAG 2.5.8.

Wartości **44 pt / 48 dp** ze screenów dotyczą jednostek platform natywnych. Nie traktuj ich jako bezpośrednich przeliczników na CSS px.

Treść przewijana pionowo powinna działać przy szerokości **320 CSS px** bez utraty informacji i funkcji oraz bez konieczności przewijania w dwóch wymiarach. Wyjątki obejmują części wymagające układu dwuwymiarowego, np. tabelę danych lub mapę. Zamykaj ich przewijanie w odpowiednim obszarze. Sprawdzaj również powiększenie 400% przy początkowej szerokości 1280 CSS px. Źródło: WCAG 1.4.10.

## 10. Heurystyki UX w codziennych decyzjach

| Zasada z materiału | Wskazówka implementacyjna |
| --- | --- |
| Bliskość | Grupuj odstępami etykietę, pole i pomoc; wyraźniej rozdzielaj osobne grupy. |
| Prawo Fittsa | Ważne cele muszą być łatwe do trafienia; powiększaj obszar aktywny i ograniczaj ryzyko pomyłki. |
| Prawo Hicka | Ograniczaj liczbę równorzędnych opcji i porządkuj wybór według zadania. |
| Prawo Jakoba | Zachowuj znane wzorce nawigacji, formularzy i zachowania kontrolek. |
| Próg Doherty'ego | Dąż do szybkiej informacji zwrotnej; około 400 ms ze slajdu traktuj jako heurystykę, nie gwarantowany limit ani wymóg WCAG. |
| Widoczność stanu | Użytkownik powinien wiedzieć, czy operacja trwa, zakończyła się czy wymaga działania. |
| Zapobieganie błędom | Wyjaśniaj warunki akcji i utrudniaj przypadkowe wykonanie działań destrukcyjnych. |
| Pomoc po błędzie | Podaj skutek oraz konkretny sposób odzyskania kontroli. |
| Minimalizm | Pokazuj treść potrzebną do bieżącego zadania i zapewniaj dostęp do szczegółów. |

Informację o uruchomieniu operacji dawaj od razu. Dla dłuższych operacji pokazuj stan ładowania; nie czekaj sztywno 400 ms przed każdą reakcją interfejsu. Unikaj migotania wskaźników dla bardzo szybkich odpowiedzi.

## 11. Checklista przed review

- [ ]  Wykorzystano istniejące komponenty i semantyczne tokeny; nowe warianty mają uzasadnienie.
- [ ]  Odstępy pokazują grupy; etykiety są bliżej swoich pól niż sąsiednich kontrolek.
- [ ]  Hierarchia tekstu jest spójna, a dłuższe akapity mają czytelną szerokość i interlinię.
- [ ]  Zmierzono kontrast tekstu i istotnych oznaczeń kontrolek w obsługiwanych motywach i stanach.
- [ ]  Kolor nie jest jedynym nośnikiem znaczenia.
- [ ]  Rzeczywiste cele kliknięcia mają odpowiedni rozmiar i odstępy.
- [ ]  Całą ścieżkę zadania można wykonać klawiaturą; fokus jest widoczny i logiczny.
- [ ]  Pola mają etykiety, a błędy wskazują problem i sposób poprawy.
- [ ]  Obsłużono potrzebne stany: ładowanie, pusty wynik, błąd, sukces i niedostępność.
- [ ]  Wielokrotne kliknięcie zapisu nie uruchamia niekontrolowanych duplikatów operacji.
- [ ]  Sukces odpowiada potwierdzonemu wynikowi; ewentualna aktualizacja optymistyczna obsługuje błąd i cofnięcie.
- [ ]  Ikony pochodzą ze spójnego zestawu; kontrolki z samą ikoną mają dostępne nazwy.
- [ ]  Interfejs działa przy 320 CSS px i powiększeniu; wyjątki przewijania są uzasadnione.
- [ ]  Ograniczenie ruchu zachowuje czytelny stan bez zbędnych animacji.
- [ ]  Dane, opinie i liczniki są prawdziwe albo jawnie demonstracyjne.
- [ ]  Wyniki kontroli wskazują sprawdzoną wersję, zakres i ograniczenia.

Weryfikuj istotne ścieżki ręcznie: klawiatura, wąski ekran, powiększenie, długie treści, wolna odpowiedź i błąd serwera. Kontrole automatyczne dostępności i regresji wizualnej mogą wspierać ocenę, ale nie zastępują jej. Checklistę stosuj do zmienianego zakresu; niewykonane sprawdzenia oznacz jawnie.

## 12. Zastosowanie w procesie i pochodzenie

Poradnik może wspierać planowanie UI, implementację oraz review. Konkretne decyzje produktu, odstępstwa i dowody zapisuj w jego kanonicznej dokumentacji. Przekazanie powinno wskazywać wynik, sprawdzoną wersję, wykonane kontrole, ograniczenia i następny krok zgodnie z szablonem przekazania. Obowiązują istniejące etapy i bramki.

Podstawa opracowania: 12 screenów dostarczonych w rozmowie — lista kontrolna, odstępy, ikony i fonty, kształt/głębia/ruch, typografia, kolor, heurystyki, wartości liczbowe, prawa UX, praca z referencjami, skala odstępów i trzy warstwy tokenów. Przykłady konkretnego produktu uogólniono. Wymagania kontrastu, celów interakcji i reflow doprecyzowano na podstawie podlinkowanych materiałów W3C, sprawdzonych 5 listopada 2026 r. Uzupełnienia implementacyjne obejmują m.in. semantykę HTML, zarządzanie fokusem, obsługę zapisu optymistycznego i sposób weryfikacji.
