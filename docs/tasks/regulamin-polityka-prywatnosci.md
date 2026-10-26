# Regulamin i polityka prywatności aplikacji

Status: **roboczy** — zakres produktu ustalony; finalizacja treści i publikacja wymagają uzupełnienia danych operatora i ustaleń T1.
Data: 2026-10-19.

## Cel i zakres

Przygotować po polsku regulamin i politykę prywatności odpowiadające rzeczywistemu działaniu aplikacji, udostępnić je publicznie pod `/terms` i `/privacy` oraz dostosować rejestrację hasłem i Google. Rezultat ma obejmować wersjonowane dokumenty i spójne potwierdzanie warunków utworzenia konta.

Ten dokument jest planem. Nie zawiera finalnych dokumentów prawnych i nie rozpoczyna implementacji ani publikacji. Poza zakresem: płatności, subskrypcje, marketing, udostępnianie usługi niepełnoletnim i przebudowa całego zarządzania kontem. Ewentualne braki w obsłudze praw użytkownika wymagają konkretnego rozwiązania w T1; nie należy opisywać nieistniejących funkcji jako działających.

## Wspólne ustalenia i założenia

### Potwierdzone wymagania użytkownika

- **U1:** Powstaną oba dokumenty oraz ich integracja w aplikacji i dostosowanie rejestracji.
- **U2:** Operatorem i administratorem danych jest **Michał Żmuda Cookie-M Services**, kraj: Polska; kontakt: **michal.zmuda.mail@gmail.com**. Brzmienie podane przez użytkownika; zgodność pełnej firmy z rejestrem wymaga potwierdzenia w T1.
- **U3:** Usługa jest bezpłatna i dostępna publicznie dla osób pełnoletnich, **18+**. Nie ustalono ograniczeń geograficznych; polska wersja językowa nie oznacza ograniczenia odbiorców do Polski.
- **U4:** Użytkownik zapytał o konieczność podania adresu i NIP. Nie przekazał tych danych ani nie potwierdził rezygnacji z ich publikowania. Adres pozostaje do uzupełnienia, a wymóg i sposób podania NIP do weryfikacji w T1.

### Stan potwierdzony w lokalnym kodzie

Sprawdzono kod, nie stan produkcji ani konfigurację kont dostawców. Backend zawiera lokalne zmiany dotyczące Google; podczas implementacji trzeba ponownie odczytać bieżący stan.

- **FE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend`; Angular, istniejący katalog planów `docs/tasks`.
- **BE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion`; Express, TypeScript, Mongoose/MongoDB.
- **S1:** FE `src/app/app.routes.ts` udostępnia `/terms` i `/privacy` poza `AuthGuard`. `src/app/pages/public-document/public-document.component.ts` pokazuje odnośnik do zewnętrznego dokumentu lub komunikat o braku treści. W `src/app/config/public-documents.ts` oba adresy mają wartość `null`.
- **S2:** FE `src/app/pages/registration/registration.component.html` oraz `src/app/components/google-sign-in/google-sign-in.component.html` zawierają wspólne sformułowanie o akceptacji regulaminu i polityki prywatności. Rejestracja hasłem w `src/app/services/auth.service.ts` wysyła email i hasło; BE `controllers/auth.controllers.ts` nie zapisuje akceptacji. BE `routes/google.routes.ts` wymaga `acceptTerms: true` przy tworzeniu konta i zapisuje `termsAcceptedAt`; model nie zawiera wersji dokumentu.
- **S3:** FE `src/app/config/app-modules.config.ts` włącza Habitica i wyłącza Notion w nawigacji. BE `api/index.ts` nadal montuje trasy `/api/tasks`, a `services/notion.service.ts` zawiera integrację Notion. Ukrycie modułu w FE nie dowodzi braku przetwarzania po stronie BE.
- **S4:** BE `models/User.ts` obejmuje email, hash hasła lub identyfikator Google, konfigurację Habitica z API Key i User ID, cele oraz preferencje. `models/TaskEvent.ts` i `models/TaskOperation.ts` przechowują historię i dane operacji na zadaniach; `models/FocusSession.ts` obejmuje nazwę zadania oraz przebieg sesji skupienia. Nie ustalono retencji tych danych.
- **S5:** FE `src/app/services/auth.service.ts` używa `sessionStorage` lub `localStorage` dla sesji. BE `controllers/auth.controllers.ts` ustawia także cookie `token`. Rzeczywiste zachowanie między domenami wymaga sprawdzenia w przeglądarce.
- **S6:** FE `src/index.html` pobiera fonty z Google, a `src/app/services/google-auth.service.ts` ładuje Google Identity Services. To punkty do inwentaryzacji obok Habitica i infrastruktury. Nie potwierdzono listy dostawców, lokalizacji, umów, analityki ani transferów na wdrożeniu.
- **S7:** FE `src/environments/environment.prod.ts` wskazuje backend na Vercel; sam adres nie potwierdza regionów przetwarzania. BE `routes/password.routes.ts` wymaga adaptera poczty, bez niego reset zwraca 503. Nie wskazano skonfigurowanego dostawcy wiadomości.
- **S8:** Sprawdzone ustawienia FE i trasy użytkownika BE nie zawierają gotowej funkcji usunięcia konta przez użytkownika. Nie potwierdzono procedury ręcznej, usuwania danych powiązanych, kopii zapasowych ani realizacji innych żądań dotyczących danych.

### Proponowane wybory do implementacji

- **A1:** Renderować treść bezpośrednio w aplikacji na istniejących publicznych trasach. Wykorzystać obecny routing; nie wymagać logowania ani pobierania zewnętrznego dokumentu. Format źródłowy wybrać zgodnie z konwencją projektu podczas implementacji.
- **A2:** Każdy dokument ma identyfikator wersji i datę obowiązywania. Zachować treści poprzednich wersji tak, aby dało się ustalić zaakceptowane warunki. Aktualizacja pliku nie może po cichu zmieniać treści istniejącej wersji.
- **A3:** Rozdzielić akceptację regulaminu od informacji o przetwarzaniu danych i od ewentualnych odrębnych zgód. Proponowany tekst obowiązkowego potwierdzenia: „Mam ukończone 18 lat i akceptuję regulamin”; obok dostępny odnośnik i informacja o polityce prywatności. Nie zbierać daty urodzenia ani dokumentu tożsamości tylko dla tego potwierdzenia.
- **A4:** Nie wprowadzać automatycznie banera cookies. T1 ma ustalić rzeczywiste technologie i ich cele; ewentualny mechanizm zgody lub zmiana ładowania usług wynika z tej analizy i staje się jawnym rozszerzeniem planu.
- **A5:** Do czasu potwierdzenia danych operatora można przygotować szkice z oznaczeniami do uzupełnienia. Nie traktować ich jako dokumentów gotowych do publikacji. Przyjęcie A1–A5 nie zastępuje decyzji i danych wymaganych w T1.

## Zadania do implementacji

### T1 — Ustal dane operatora, przepływy danych i zasady obsługi usługi

**Cel i zakres:** przygotować jeden zestaw faktów potrzebny do obu dokumentów, oparty na wdrożeniu, konfiguracji dostawców i decyzjach operatora. Wynik dołączyć do tego planu lub wskazać jako materiał wejściowy; nie kopiować sekretów integracji.

**Założenia do implementacji:** U1–U4, S1–S8. Potwierdzić pełną firmę i właściwy adres do publicznej informacji o usługodawcy, zweryfikować NIP i jego wymagalność, ustalić nazwę produktu i adres usługi. Dla każdej kategorii danych ustalić cel, podstawę, źródło, odbiorców i ich role, retencję lub jej kryteria, usuwanie, kopie i ewentualny transfer poza EOG. Sprawdzić dane logów infrastruktury oraz technologie przeglądarki i żądania do usług zewnętrznych. Rozstrzygnąć faktyczne działanie Notion i resetu hasła. Ustalić warunki konta, reklamacje, zakończenie usługi, zmiany dokumentów, obsługę obecnych kont i żądań dotyczących danych. Zweryfikować przepisy właściwe dla bezpłatnej usługi firmy dostępnej konsumentom; brak opłat nie przesądza o braku innych obowiązków.

**Kryteria akceptacji:**

- Istnieje tabela danych i dostawców obejmująca konto, Google, Habitica, historię, skupienie, preferencje, sesje, fonty, hosting, bazę, logi i kopie. Każda pozycja jest potwierdzona albo jawnie oznaczona jako nieustalona.
- Dla retencji i praw użytkownika określono wykonalną procedurę, kontakt i zakres danych, w tym danych powiązanych. Ręczna obsługa jest dopuszczalna tylko po potwierdzeniu, że operator potrafi ją przeprowadzić; dokument nie obiecuje nieistniejącego przycisku.
- Potwierdzono zasady 18+, postępowanie z kontami już istniejącymi i sposób informowania o zmianach. Istniejących użytkowników nie oznacza się automatycznie jako akceptujących nowe dokumenty.
- Lista braków wskazuje, co blokuje finalizację, a co wymaga odrębnego zadania technicznego. Nieustalony adres i konfiguracja dostawców nie są zastępowane wymyślonymi danymi.

**Zależności i blokady:** Q1–Q3 poniżej; odczyt kodu i przygotowanie tabeli można rozpocząć od razu. Brak dostępu do paneli lub decyzji blokuje wyłącznie zależne ustalenia.

**Weryfikacja:** porównać tabelę z modelami i przepływami BE, zapisem przeglądarki oraz ruchem sieciowym na docelowym środowisku; sprawdzić ustawienia i dokumenty używanych dostawców. Procedurę usunięcia zweryfikować na koncie testowym bez danych rzeczywistych użytkowników.

### T2 — Przygotuj regulamin bezpłatnej usługi dla osób 18+

**Cel i zakres:** opracować pełny regulamin odpowiadający U2–U3 i wynikom T1.

**Założenia do implementacji:** opisać operatora i kontakt, zakres funkcji i integracji, wymagania techniczne, rejestrację hasłem i Google, warunek pełnoletności, zawarcie i zakończenie umowy, bezpłatność, zasady korzystania, reklamacje, odpowiedzialność w dopuszczalnym zakresie oraz tryb zmian. Uwzględnić prawa konsumenta w zakresie ustalonym w T1. Opisywać dostępne funkcje, bez zapewniania nieprzerwanej pracy integracji albo automatycznego usuwania danych, jeśli nie zostało to potwierdzone.

**Kryteria akceptacji:** dokument zawiera powyższe obszary, rzeczywiste dane usługodawcy, numer wersji i datę; nie zawiera pustych pól ani wymyślonych terminów. Jest spójny z polityką prywatności i działaniem rejestracji. Określa wykonalną procedurę reklamacji i zakończenia korzystania.

**Zależności i blokady:** T1 i Q1. Szkic może powstać wcześniej; finalizacja wymaga danych i reguł usługi.

**Weryfikacja:** kontrola pokrycia każdego obszaru oraz przejście scenariuszy rejestracji, korzystania z Habitica, reklamacji i zakończenia usługi; porównać treść z aktualnymi właściwymi przepisami.

### T3 — Przygotuj politykę prywatności zgodną z przepływami danych

**Cel i zakres:** opracować informację o przetwarzaniu danych przez wskazanego administratora i o technologiach przeglądarki.

**Założenia do implementacji:** wykorzystać tabelę T1. Opisać tożsamość i kontakt administratora, cele i podstawy, zakres i źródła danych, odbiorców, transfery i zabezpieczenia właściwe dla transferów, retencję, prawa i sposób ich realizacji, skargę do organu nadzorczego, wymagalność danych i konsekwencje ich niepodania. Ustalić rzeczywisty stan profilowania i automatycznych decyzji. Wyjaśnić role operatora, Google i Habitica; odnośnik do cudzej polityki nie zastępuje opisu własnego przetwarzania. Opisać cookies, localStorage i sessionStorage zgodnie z pomiarem, bez deklarowania zgody jako uniwersalnej podstawy usługi.

**Kryteria akceptacji:** każda potwierdzona pozycja tabeli T1 ma pokrycie w polityce; prawa i retencja odpowiadają procedurom operatora. Dokument ma wersję i datę oraz nie zawiera pustych pól, niepotwierdzonych list dostawców, zapewnień o braku transferów czy anonimowości danych. Ewentualne wymagane zgody i zmiany techniczne są wskazane jako warunek publikacji.

**Zależności i blokady:** T1, Q1–Q3; można opracować strukturę przed zakończeniem inwentaryzacji.

**Weryfikacja:** porównać dokument z tabelą T1 i zakresem informacji z art. 13, a w odpowiednich przypadkach art. 14 RODO. Sprawdzić rzeczywiste żądania do zewnętrznych usług i czasy zapisu; nie uznawać samego istnienia indeksu TTL za dowód natychmiastowego usunięcia.

### T4 — Udostępnij oba dokumenty publicznie w aplikacji

**Cel i zakres:** zastąpić komunikaty o braku dokumentów pełnymi treściami, wykorzystując istniejące trasy i `PublicDocumentComponent` lub jego uzasadnione rozwinięcie.

**Założenia do implementacji:** A1–A2. Zapewnić nagłówki, czytelny układ długiego tekstu, wersję, datę i możliwość utrwalenia treści przez druk lub zapis. Linki są dostępne z logowania/rejestracji i ustawień konta. Rozwiązać dotychczasową konfigurację zewnętrznych URL bez pozostawienia dwóch sprzecznych źródeł treści. Nie dodawać CMS ani odrębnego serwera dokumentów.

**Kryteria akceptacji:** `/terms` i `/privacy` otwierają się bez sesji, także po bezpośrednim wejściu i odświeżeniu. Linki prowadzą do właściwego dokumentu; treść jest czytelna na telefonie i przy obsłudze klawiaturą, a wydruk zachowuje całą treść. Wersje odpowiadają finalnym T2–T3, nie ma komunikatu o niedostarczeniu dokumentów ani miejsc do uzupełnienia.

**Zależności i blokady:** układ można przygotować równolegle ze szkicami T2–T3; ukończenie wymaga ich finalizacji. Publikacja zależy od rozwiązania braków T1.

**Weryfikacja:** sprawdzić oba adresy bez logowania i na małym ekranie, odnośniki z obu metod rejestracji, druk oraz odświeżenie na docelowym hostingu. Uruchomić FE `npm run build`.

### T5 — Ujednolić potwierdzenie warunków rejestracji i zapis wersji

**Cel i zakres:** dostosować obie metody utworzenia konta do regulaminu 18+ i oddzielić warunki umowy od informacji o prywatności.

**Założenia do implementacji:** A2–A3, S2. Uzgodnić kontrakt FE/BE dla jawnego potwierdzenia pełnoletności, akceptacji regulaminu i wersji dokumentów. Backend waliduje akceptowaną wersję regulaminu i wymagane potwierdzenia; zna aktualną wersję i nie zapisuje dowolnej wersji podanej przez klienta. Czas zapisu pochodzi z serwera. Wersję udostępnionej informacji o prywatności można odnotować bez przedstawiania jej jako zgody na wszystkie cele. Dokładne nazwy nowych pól ustalić przy implementacji. Wykorzystać dotychczasowe `termsAcceptedAt`, zachowując znaczenie historycznych danych.

**Kryteria akceptacji:**

- Rejestracja hasłem i pierwsza rejestracja Google pokazują ten sam warunek 18+, akceptację regulaminu i dostęp do polityki przed utworzeniem konta. Potwierdzenia nie są domyślnie zaznaczone.
- Bez wymaganych potwierdzeń backend nie tworzy konta ani nie wydaje sesji; bezpośrednie żądanie API nie omija wymagań FE.
- Zapis nowego konta obejmuje czas i wersję regulaminu oraz potwierdzenie 18+; ewidencja informacji o prywatności jest opisana zgodnie z rzeczywistym znaczeniem. Nie jest zapisywana data urodzenia.
- Nieaktualna wersja warunków w otwartej karcie prowadzi do ponownego wyświetlenia aktualnych dokumentów i potwierdzenia, bez częściowego utworzenia konta.
- Zwykłe logowanie istniejącego konta i łączenie z Google nie nadpisują historii akceptacji. Dla kont już istniejących stosowana jest reguła z T1; brak zapisu nie jest uzupełniany fikcyjną zgodą.

**Zależności i blokady:** T1 określa obsługę obecnych kont; T2–T3 określają finalną treść i wersje, T4 zapewnia dostępne dokumenty. Kontrakt można projektować po T1, przed ukończeniem widoków.

**Weryfikacja:** ukierunkowane testy FE/BE dla obu rejestracji, braku potwierdzeń, nieaktualnej wersji, anulowania Google i zachowania istniejących kont; sprawdzić zapis w bazie i brak nowego konta po odrzuceniu. BE `npm run check` i testy zmienionych ścieżek; FE build i testy zmienionej rejestracji. Końcowy scenariusz Google przeprowadzić na skonfigurowanym środowisku.

## Kolejność i zależności

1. T1 dostarcza fakty i reguły. Rozpoznanie kodu nie wymaga danych adresowych; finalizacja dokumentów ich wymaga.
2. Po T1 można równolegle opracować T2 i T3 oraz kontrakt T5. Układ T4 może powstawać na szkicach, z wyraźnym statusem roboczym.
3. T4 integruje finalne T2–T3; T5 kończy spójną rejestrację i ewidencję.
4. Zmianę można uznać za ukończoną po sprawdzeniu publicznych dokumentów, obu metod tworzenia konta oraz zgodności treści z procedurami T1. Plan nie upoważnia sam w sobie do wdrożenia na produkcję.

Zależności końcowych rezultatów: `T1 → (T2, T3) → T4 → T5`; projektowanie kontraktu T5 i układu T4 może zacząć się wcześniej. Brak cyklu.

## Otwarte pytania i ryzyka

- **Q1 — Dane operatora:** jaki właściwy adres ma być publicznie udostępniony i czy pełna firma odpowiada wpisowi w rejestrze? NIP nie został podany; jego wymóg dla konkretnego modelu należy zweryfikować, nie wywodzić go z samego RODO. Brak adresu blokuje finalizację T2 i publikację T4; nie blokuje przygotowania planu ani szkiców.
- **Q2 — Fakty wdrożenia:** dostawca i region bazy, hosting, kopie, logi, ewentualna analityka/poczta i transfery pozostają do potwierdzenia. To materiały wejściowe T1, blokujące finalną T3; kod nie zastępuje konfiguracji i umów dostawców.
- **Q3 — Reguły operacyjne:** okresy retencji, obsługa usuwania i innych praw, reklamacji, zakończenia usługi oraz kont już istniejących wymagają ustalenia w T1. Finalizacja zależnych zapisów T2–T3 i obsługi istniejących kont w T5 jest zablokowana do rozstrzygnięcia.
- Samo ukrycie Notion nie wyłącza jego backendu. Zakres polityki ma odpowiadać faktycznemu udostępnieniu i przetwarzaniu, nie wyłącznie widocznym ekranom.
- Warunek 18+ jest decyzją produktu, nie dowodem wieku użytkownika; A3 proponuje oświadczenie bez zbierania dodatkowych danych identyfikacyjnych.
- Jeśli T1 wykaże konieczność dodatkowego mechanizmu zgody, zmian retencji lub implementacji usuwania danych, należy uzupełnić ten plan o konkretny rezultat i kryteria przed uznaniem go za gotowy. Nie deklarować zgodności samą zmianą tekstów.

## Źródła do przygotowania treści

Sprawdzone 2026-10-19 jako punkt wyjścia. Przy finalizacji sprawdzić aktualność i zastosowanie do konkretnej usługi, w tym prawa konsumentów i reguł przechowywania informacji w urządzeniu.

- [Ustawa o świadczeniu usług drogą elektroniczną, art. 5 i 8](https://eli.gov.pl/api/acts/DU/2024/1513/text.html): identyfikacja usługodawcy, w tym adres i kontakt elektroniczny, oraz udostępnienie regulaminu i jego zakres. Informacja musi być bezpośrednio dostępna; regulamin jest proponowanym miejscem jej zamieszczenia, a nie jedynym dopuszczalnym.
- [RODO, w szczególności art. 5–6 i 12–14](https://eur-lex.europa.eu/eli/reg/2016/679/2016-05-04?locale=pl): zasady, podstawy przetwarzania i obowiązki informacyjne. Podstawy dobierać do celu i rzeczywistych okoliczności, nie kopiować jednej dla całej aplikacji.
- [Prawo przedsiębiorców, art. 20](https://eli.gov.pl/api/acts/DU/2018/646/text/U/D20180646Lj.pdf): obowiązki dotyczące NIP i identyfikacji w obrocie oraz w ofertach sprzedaży przez internet; stosowanie do opisanej bezpłatnej usługi wymaga oceny w T1.

## Kontrola kompletności

- U1: T2 i T3 dostarczają treści, T4 publiczny dostęp, T5 spójną rejestrację.
- U2: T1 potwierdza komplet danych, T2–T3 identyfikują ten sam podmiot i kontakt.
- U3: T2 opisuje bezpłatność i 18+, T5 wymaga potwierdzenia pełnoletności w obu metodach rejestracji.
- U4: Q1 zachowuje brak danych i rozróżnia obowiązek udostępnienia adresu od odrębnej oceny NIP.
- Każde zadanie ma rezultat, kryteria, zależności i weryfikację. A1–A5 pozostają proponowanymi wyborami; plan jest roboczy z powodu Q1–Q3.
