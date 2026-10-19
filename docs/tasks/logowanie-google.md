# Logowanie i rejestracja kontem Google

Status: **kod zaimplementowany; oczekuje na rzeczywisty test Google i wdrożenie**  
Data: 2026-10-18  
Implementacja FE/BE i wyniki sprawdzeń: [raport wdrożenia](../implementations/logowanie-google.md). Konfiguracja Google Cloud i pełny test na wdrożeniu nie są jeszcze potwierdzone.

## Cel i zakres

Użytkownik może zalogować się kontem Google, a przy pierwszym użyciu utworzyć konto aplikacji. Jeżeli adres Google odpowiada istniejącemu kontu z hasłem, połączenie wymaga zalogowania hasłem i świadomego potwierdzenia. Po połączeniu obie metody otwierają to samo konto z dotychczasowymi danymi.

Zakres obejmuje konfigurację Google Identity Services, zmiany modelu użytkownika i backendu, przyciski na ekranie logowania i rejestracji oraz połączenie Google z kontem w ustawieniach. Dotychczasowe logowanie i rejestracja hasłem pozostają dostępne.

Poza zakresem: dostęp do Gmaila, Kalendarza i Dysku, synchronizacja danych Google, inni dostawcy logowania, One Tap i automatyczne logowanie, odłączanie lub wymiana połączonego konta Google, dodawanie hasła do konta utworzonego wyłącznie przez Google oraz przebudowa całego systemu sesji.

## Wspólne ustalenia i założenia

### Wymagania potwierdzone przez użytkownika

- **U1:** Dodać możliwość logowania kontem Google — prośba użytkownika.
- **U2:** Pierwsze logowanie Google może tworzyć konto — odpowiedź użytkownika z 2026-10-18.
- **U3:** Połączenie z kontem o tym samym adresie email następuje dopiero po zalogowaniu hasłem — odpowiedź użytkownika z 2026-10-18. Sama zgodność adresów nie uprawnia do połączenia ani wydania sesji istniejącego konta.
- **U4:** Podczas implementacji przypomnieć użytkownikowi o konfiguracji po stronie Google i przeprowadzić go przez poniższą checklistę — prośba użytkownika z 2026-10-18.

### Konfiguracja Google przekazana przez użytkownika

Użytkownik potwierdził utworzenie klienta i przekazał publiczny **Client ID** do wykorzystania przy implementacji:

```text
184207236134-blusiri5l5ivpk66jf8qadk38p4ekqr2.apps.googleusercontent.com
```

Identyfikator ustawiono w konfiguracji FE oraz lokalnych plikach środowiska BE. Użytkownik potwierdził typ Web application i originy lokalne; docelowy origin FE to `https://task-manager-notion-frontend.vercel.app`. Nie zweryfikowano ustawień Branding, dozwolonych originów ani rzeczywistego logowania. Podczas T1 wykorzystać ten identyfikator i sprawdzić istniejącego klienta zamiast prosić o utworzenie kolejnego.

### Potwierdzony stan projektu

Sprawdzono lokalny kod; nie potwierdzono stanu wdrożeń ani konfiguracji Google Cloud.

- **FE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion-frontend/task-manager-notion-frontend` — Angular 21, komponenty standalone, istniejący katalog planów `docs/tasks`.
- **BE:** `/Users/michalzmuda/Documents/projekty programowanie/task-manager-notion` — Express, TypeScript, Mongoose, MongoDB, bcryptjs i jsonwebtoken.
- **S1:** FE `src/app/services/auth.service.ts` obsługuje `/api/login` i `/api/register`, odpowiedź `{ token, user: { id, email, name } }`, przechowywanie sesji w `sessionStorage` albo `localStorage` według „Zapamiętaj mnie”, `authChanges$` i wylogowanie. Żądania aplikacji korzystają z własnego JWT w nagłówku Bearer.
- **S2:** FE `src/app/pages/login/login.component.*` przełącza logowanie/rejestrację; `src/app/pages/registration/registration.component.*` wymaga akceptacji regulaminu i polityki prywatności. Po sukcesie oba widoki kierują do `DEFAULT_APP_ROUTE`. Ustawienia znajdują się w `src/app/pages/settings/settings.component.*`.
- **S3:** BE `controllers/auth.controllers.ts` wystawia własny JWT ważny jeden dzień, zawierający `userId`, `email` i `sessionVersion`. `middleware/auth.ts` sprawdza Bearer i wersję sesji. Backend ustawia także cookie, lecz middleware uwierzytelnia przez nagłówek.
- **S4:** BE `models/User.ts` wymaga unikalnego emaila i hasła; nie zawiera identyfikatora Google. Przy użytkowniku przechowywane są m.in. dane integracji Habitica, preferencje i cele. Hasło jest obecnie wymagane również przez typ TypeScript.
- **S5:** BE `services/password-reset.ts` wyszukuje użytkownika po emailu, bez rozróżnienia metody logowania; zastosowanie resetu ustawia hasło i zwiększa `sessionVersion`. Trasy resetu z `routes/password.routes.ts` oczekują konfiguracji dostawcy poczty. To należy uwzględnić, a nie zakładać działającą dostawę wiadomości.
- **S6:** FE używa `src/environments/environment.ts` i `environment.prod.ts`; build ma `outputMode: static`. Kod Google może korzystać z API przeglądarki dopiero w przeglądarce. BE `api/index.ts` oraz `vercel.json` mają osobne ustawienia CORS — trzeba sprawdzić ich zgodność dla nowych żądań.
- **S7:** Istnieją testy FE `src/app/services/auth.service.spec.ts`, testy BE `routes/audit.test.ts` oraz scenariusze MongoDB w `services/audit-database.integration.ts`. Skrypty: FE `npm run build`, `npm test`; BE `npm run check`, `npm test`, `npm run test:integration`.

### Proponowane wybory implementacyjne

To jawne założenia planu, nie dodatkowe wymagania zatwierdzone przez użytkownika.

- **A1 — Przebieg Google:** oficjalny przycisk Google Identity Services z wyborem konta i odpowiedzią przez callback JavaScript. FE przekazuje Google ID token do BE; BE po walidacji wydaje dotychczasowy JWT aplikacji. Bez żądania dostępu do usług Google i bez przechowywania tokenów Google na stałe. Nie jest potrzebny client secret w FE.
- **A2 — Tożsamość:** jeden identyfikator Google `sub` na konto aplikacji, unikalny w bazie. Przy kolejnym logowaniu najpierw wyszukiwać powiązanie po `sub`; zmiana adresu Google nie tworzy nowego konta ani nie przenosi powiązania. Nie zmieniać automatycznie emaila aplikacji. Nie stosować gmailowych reguł usuwania kropek lub części po `+` do łączenia użytkowników.
- **A3 — Łączenie:** tylko dla zgodnego adresu Google i konta aplikacji. W ustawieniach użytkownik ponownie podaje hasło obecnego konta, wybiera Google i potwierdza połączenie. Sama istniejąca sesja, nawet pochodząca z Google, nie zastępuje sprawdzenia hasła. Jedno konto Google nie może być przypisane do dwóch kont aplikacji; ponowienie tego samego połączenia jest bezpieczne. Inny adres, istniejące inne powiązanie albo powiązanie zajęte przez inne konto kończą operację bez zmian.
- **A4 — Konta bez hasła:** nowe konto Google nie otrzymuje fikcyjnego hasła. Logowanie hasłem zwraca kontrolowaną odmowę; odzyskiwanie hasła nie nadaje takiemu kontu hasła. Konto połączone, które wcześniej miało hasło, zachowuje dotychczasowy reset. Dodawanie hasła do konta Google wymagałoby osobnego zakresu.
- **A5 — Sesja i nawigacja:** zachować istniejący czas życia, zapis sesji i `authChanges$`. Na logowaniu Google respektować „Zapamiętaj mnie”; przy rejestracji domyślnie sesja bieżącej przeglądarki. Po sukcesie kierować do `DEFAULT_APP_ROUTE`. Wylogowanie kończy sesję aplikacji; kolejne wejście wymaga działania użytkownika.
- **A6 — Utworzenie konta:** zachować akceptację dokumentów z obecnej rejestracji także przy wejściu z przycisku Google na logowaniu. Jeżeli to nowy użytkownik, przed utworzeniem konta i wydaniem sesji pokazać krótki krok potwierdzenia z checkboxem i odnośnikami. Anulowanie nie zapisuje konta. Nie wymagać tej akceptacji ponownie przy zwykłym logowaniu już istniejącego konta.
- **A7 — Dostępność i dane:** obsłużyć zwykłe konta Google i Workspace bez ograniczania do domeny organizacji; wymagać zweryfikowanego emaila. Nie pobierać zdjęcia ani dodatkowych danych profilu na potrzeby tej funkcji. Przycisk i komunikaty są po polsku; przy niedostępnym Google nadal można użyć hasła.

### Podstawa techniczna

Oficjalna dokumentacja Google wskazuje walidację ID tokena po stronie serwera: podpis, `aud`, `iss` i `exp`; zaleca bibliotekę i identyfikator `sub` zamiast emaila jako klucza tożsamości. Opisuje też ograniczenie zaufania do adresów spoza Gmaila/Workspace. Plan dlatego wymaga dowodu dostępu hasłem przy kolizji z kontem lokalnym. Źródło: [Verify the Google ID token](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).

Konfiguracja klienta webowego i dozwolonych originów: [Setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). Przycisk i callback JavaScript: [Display the Sign In With Google button](https://developers.google.com/identity/gsi/web/guides/display-button). Te źródła określają integrację techniczną; reguły produktu A1–A7 pozostają proponowanymi wyborami tego planu.

## Zadania do implementacji

### T1 — Przygotuj konfigurację Google i kontrakt logowania

**Cel i zakres:** przygotować klienta webowego Google dla środowisk objętych wdrożeniem oraz wspólny kontrakt FE/BE dla logowania, pierwszej rejestracji i łączenia.

**Założenia do implementacji:** U1–U3, S1–S6, A1–A7. Ustalić rzeczywiste adresy środowisk z konfiguracji wdrożenia, zamiast uznawać komentarze w kodzie za aktualną produkcję. Dodać publiczny client ID do konfiguracji FE i oczekiwany client ID/audience do BE. Określić odpowiedzi rozróżniające sukces, konieczność akceptacji dokumentów, konieczność logowania hasłem i błąd. Nazwy nowych tras i pól są wynikiem tego zadania, nie istniejącym API.

Kontrakt ma określać także krótkotrwałą próbę logowania powiązaną z przeglądarką i nonce w żądaniu Google: czas ważności, jednokrotne użycie oraz sposób kontynuowania akceptacji dokumentów. Osobno określić uwierzytelnione połączenie konta z ponownym sprawdzeniem hasła. Nie przesyłać tokenów ani haseł w URL. Do walidacji na BE proponowana jest `google-auth-library`, nie własna implementacja kryptografii.

**Checklista konfiguracji po stronie Google — przypomnieć przy implementacji:**

Przy rozpoczęciu T1 przypomnieć użytkownikowi o tych krokach i podać rzeczywiste adresy oraz miejsca konfiguracji wynikające z implementacji. Kod można przygotowywać przed ukończeniem konfiguracji Google; przed pierwszym rzeczywistym testem logowania wrócić do checklisty i sprawdzić jej wykonanie. Nie oznaczać konfiguracji jako ukończonej na podstawie samego przygotowania kodu.

- [x] Otworzyć [Google Cloud Console](https://console.cloud.google.com/) i utworzyć projekt albo wybrać istniejący — użytkownik potwierdził utworzenie klienta.
- [ ] W **Google Auth Platform → Branding** uzupełnić nazwę aplikacji, email kontaktowy/pomocy oraz adresy strony i polityki prywatności; dodać adres regulaminu, jeśli jest dostępny. Przed publicznym uruchomieniem sprawdzić, czy wskazane dokumenty są opublikowane.
- [x] Utworzyć klienta w **Clients → Create client** — użytkownik potwierdził wykonanie; przy T1 sprawdzić typ **Web application**.
- [ ] W **Authorized JavaScript origins** dodać `http://localhost`, adres z faktycznym portem frontendu (np. `http://localhost:4200`) i docelowy adres frontendu HTTPS. Wpisy obejmują protokół, host i ewentualny port, bez ścieżek typu `/auth/login`.
- [x] Skopiować wygenerowany **Client ID** — użytkownik przekazał wartość zapisaną powyżej.
- [x] Ustawić przekazany **Client ID** (lokalnie: FE `googleClientId`, BE `GOOGLE_CLIENT_ID`; ustawienie na Vercel pozostaje do wykonania) w konfiguracji FE oraz jako oczekiwane audience w BE dla danego środowiska. Przy implementacji wskazać konkretne nazwy ustawień i miejsce ich wpisania. Client ID jest publicznym identyfikatorem; nie wymaga przekazywania hasła do konta Google.
- [ ] Pozostawić uprawnienia potrzebne do samego logowania (`openid`, `email`, `profile`), bez dodawania dostępu do Gmaila, Kalendarza lub Dysku.
- [ ] Dla wariantu A1 z callbackiem JavaScript nie dodawać **Authorized redirect URIs**; wrócić do tego pola tylko wtedy, gdy implementacja świadomie zmieni przebieg na przekierowanie.
- [ ] Przeprowadzić rzeczywiste logowanie lokalnie i na środowisku objętym wdrożeniem; potwierdzić zgodność originów i client ID.

Instrukcja źródłowa do wykorzystania przy przechodzeniu checklisty: [Google — Setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid). Nazwy ekranów w konsoli mogą się zmienić; podczas implementacji sprawdzić aktualny panel i dokumentację.

**Kryteria akceptacji:**

- Dostępna jest lista dozwolonych originów FE i zgodnych client ID dla lokalnego uruchomienia oraz wybranego środowiska wdrożenia; błędne audience nie jest akceptowane.
- Kontrakt zawiera scenariusze istniejącego `sub`, nowego użytkownika, kolizji emaila, połączenia i odmowy. Jest zgodny z formatem sukcesu S1 oraz wygasaniem sesji S3.
- Opisano związanie próby z przeglądarką, nonce, wygaśnięcie i odrzucanie ponowień; konfiguracja CORS oraz nagłówków wdrożenia pozwala na wybrany przebieg i nie zastępuje walidacji tożsamości.
- Brak konfiguracji Google wyłącza tę metodę w kontrolowany sposób, bez awarii startu aplikacji i logowania hasłem. Konfiguracja zawiera instrukcję ustawienia client ID i originów bez danych uwierzytelniających użytkowników.
- Użytkownik otrzymał przypomnienie U4 i konkretne dane do konfiguracji. Checklista odzwierciedla faktyczny stan; niewykonane kroki są jawnie wskazane przed testem wymagającym Google.

**Zależności i blokady:** dostęp do ustawień odpowiedniego projektu Google Cloud i konfiguracji wdrożeń jest potrzebny do uruchomienia rzeczywistej integracji. Ich dostępności nie potwierdzono; kod i kontrakt można przygotować wcześniej. Nie prosić użytkownika o hasło Google ani tokeny.

**Weryfikacja:** kontrola zgodności konfiguracji FE/BE i kontraktu dla wszystkich stanów; uruchomienie z konfiguracją oraz bez niej. Przy dostępnym kliencie sprawdzić otwarcie wyboru konta na docelowym originie.

### T2 — Rozszerz użytkownika o tożsamość Google i obsłuż brak hasła

**Cel i zakres:** umożliwić konta lokalne, Google oraz połączone, zachowując istniejące ID użytkowników i powiązane dane.

**Założenia do implementacji:** S3–S5, A2–A4. Rozszerzyć BE `models/User.ts` i typ użytkownika o opcjonalne powiązanie Google. Hasło może być nieobecne tylko przy istniejącej tożsamości Google; wymagany jest co najmniej jeden sposób logowania. Dodać unikalny indeks częściowy dla identyfikatora Google, niewymagający wartości w starych rekordach. Uwzględnić wdrożenie indeksu na istniejącej kolekcji, nie polegać wyłącznie na automatycznym tworzeniu indeksów.

Zmienić logowanie i reset tak, aby obsługiwały brak hasła według A4. Kolizje emaila porównywać konsekwentnie; przed ewentualną zmianą normalizacji sprawdzić istniejące warianty wielkości liter. Nie łączyć ani nie przepisywać takich rekordów bez rozstrzygnięcia konfliktu.

**Kryteria akceptacji:**

- Istniejące konto nadal loguje się tym samym hasłem i ma niezmienione ID, cele, preferencje oraz integrację Habitica.
- Można zapisać konto Google bez hasła; konto bez hasła i bez Google jest odrzucane. Próba lokalnego logowania konta Google daje kontrolowaną odmowę, bez wyjątku bcrypt i odpowiedzi 500.
- Dwa konta nie mogą otrzymać tego samego `sub`, również przy równoległych zapisach. Stare konta bez powiązania pozostają poprawne.
- Żądanie resetu konta wyłącznie Google zachowuje ogólny komunikat i nie wysyła linku ustanawiającego hasło. Również zastosowanie resetu nie omija tej reguły. Reset konta z hasłem nadal zmienia hasło i unieważnia stare sesje.

**Zależności i blokady:** kontrakt tożsamości z T1. Ewentualne konflikty istniejących danych wymagają raportu i bezpiecznej strategii przed migracją; nie blokują przygotowania kodu.

**Weryfikacja:** testy modelu z rzeczywistym indeksem w testowej MongoDB, logowania bez hasła i resetu obu typów kont; regresja istniejącego logowania. Bez zmian w danych produkcyjnych podczas weryfikacji.

### T3 — Wydawaj sesję aplikacji po zweryfikowanym logowaniu Google

**Cel i zakres:** dostarczyć backend logowania Google oraz utworzenia nowego konta po wymaganym potwierdzeniu.

**Założenia do implementacji:** U1–U3, S1 i S3, A1–A7. Wykorzystać router `routes/auth.routes.ts` i wspólne wystawianie sesji z `controllers/auth.controllers.ts`. Walidować Google ID token, oczekiwane audience, wystawcę, ważność, `sub`, zweryfikowany email i nonce powiązany z próbą. Klient nie wskazuje zaufanego `userId`, emaila ani statusu weryfikacji. Ograniczyć liczbę prób, korzystając w miarę możliwości z istniejącego mechanizmu `RequestLimit`.

Najpierw szukać po `sub`. Przy braku powiązania i kolizji emaila zwrócić wymóg logowania hasłem bez sesji konta lokalnego i bez zapisu powiązania. Dla nowej tożsamości najpierw zwrócić stan wymagający akceptacji dokumentów; konto zapisać dopiero po potwierdzeniu ważnej próby. Powtórne i równoległe wywołania nie mogą tworzyć duplikatów ani omijać konfliktu z rejestracją hasłem.

**Kryteria akceptacji:**

- Pierwsze użycie Google, potwierdzenie dokumentów i utworzenie konta kończą się odpowiedzią S1 oraz własnym JWT z poprawnymi `userId` i `sessionVersion`. Anulowanie przed potwierdzeniem nie tworzy użytkownika.
- Kolejne logowanie tym samym `sub` otwiera to samo konto; zmiana emaila w Google nie tworzy nowego rekordu i nie łączy go z innym użytkownikiem.
- Kolizja z lokalnym emailem nie daje dostępu do istniejących danych i nie tworzy drugiego konta dla tego adresu.
- Token podrobiony, wygasły, o złym audience/issuer, bez wymaganych danych albo z błędnym nonce nie tworzy konta ani sesji. Próba wygasła, wykorzystana lub pochodząca z innej przeglądarki jest odrzucana.
- Błąd Google, bazy lub limit prób daje kontrolowaną odpowiedź; token, hasło i pełny payload tożsamości nie trafiają do logów. Równoległe rejestracje nie tworzą duplikatów, a przegrany zapis kończy się kontrolowanym wynikiem.

**Zależności i blokady:** T1, T2. Test rzeczywistych tokenów wymaga konfiguracji Google z T1; testy błędów mogą używać kontrolowanego adaptera weryfikacji.

**Weryfikacja:** testy tras i logiki wyboru konta, negatywne przypadki walidacji oraz próby ponowienia; test wyścigu zapisu na testowej MongoDB. Jeden pełny scenariusz z rzeczywistym kontem Google po konfiguracji.

### T4 — Udostępnij Google na ekranach logowania i rejestracji

**Cel i zakres:** dodać działający przycisk Google, obsługę pierwszej rejestracji i przejście do dotychczasowej sesji aplikacji.

**Założenia do implementacji:** S1–S2 i S6, A1, A5–A7. Użyć istniejących stylów, ekranu rejestracji i mechanizmu zapisu `AuthService`; wydzielić wspólną integrację Google dla obu widoków. Inicjalizować SDK tylko w przeglądarce, bez wielokrotnego ładowania skryptu przy zmianie widoku. Błąd Google nie może blokować formularza hasła. Obsłużyć opóźniony callback po opuszczeniu widoku lub wylogowaniu, aby nie odtworzył niechcianej sesji.

**Kryteria akceptacji:**

- Przyciski są dostępne na logowaniu i rejestracji i nie wymagają wypełnienia pól hasła. Wygląd przycisku pochodzi z oficjalnej integracji Google.
- Nowy użytkownik widzi krok A6, a po jego potwierdzeniu trafia do `DEFAULT_APP_ROUTE`. Istniejący użytkownik Google loguje się bez ponownej rejestracji.
- Przy kolizji emaila pojawia się instrukcja logowania hasłem i połączenia Google w ustawieniach. Sam klik Google nie otwiera istniejącego konta.
- „Zapamiętaj mnie”, odświeżenie strony, wylogowanie i przełączenie konta działają jak przy logowaniu hasłem; stan i cache poprzedniego konta nie pozostają widoczne.
- Ładowanie, anulowanie wyboru konta, błąd sieci, blokada popupu i niedostępny SDK mają zrozumiałe stany z możliwością ponowienia. Można używać klawiatury i wąskiego ekranu; komunikaty są dostępne dla czytnika ekranu.
- Build statyczny przechodzi bez odwołań do API Google lub `window` podczas renderowania poza przeglądarką.

**Zależności i blokady:** T1 i T3; UI może powstawać wcześniej na uzgodnionym kontrakcie. Pełna weryfikacja logowania wymaga konfiguracji T1.

**Weryfikacja:** testy `AuthService` dla zapisu sesji i zmiany konta; testy obsługi stanów oraz nieaktualnego callbacku. Ręcznie: nowe konto, ponowne logowanie, anulowanie, kolizja emaila i wylogowanie; kontrola klawiatury i telefonu. `npm run build` i odpowiednie testy Angular.

### T5 — Połącz istniejące konto z Google po potwierdzeniu hasłem

**Cel i zakres:** dostarczyć kompletną ścieżkę łączenia w ustawieniach, wykorzystując weryfikację Google z T3 i przycisk z T4.

**Założenia do implementacji:** U3, A2–A4. Dodać do ustawień stan „Google niepołączone/połączone” i akcję połączenia. BE ustala konto docelowe z ważnej sesji i sprawdza jego aktualne hasło; potwierdzenie jest krótkotrwałe, związane z kontem i próbą połączenia. Weryfikacja Google i zgodności adresu jest niezależna od posiadania sesji lokalnej. Sprawdzić hasło i stan konta przy zatwierdzaniu, a połączenie zapisać atomowo. Nie nadpisywać istniejącego powiązania ani nie scalać dwóch kont.

**Kryteria akceptacji:**

- Użytkownik loguje się hasłem, otwiera ustawienia, potwierdza hasło, wybiera Google z tym samym adresem i zatwierdza. Widzi stan „połączone”.
- Po wylogowaniu może zalogować się Google albo dotychczasowym hasłem i otrzymuje to samo ID oraz niezmienione dane Habitica, historię, cele i preferencje.
- Brak sesji, niepoprawne hasło, wygasłe potwierdzenie, inne Google/email, zajęte powiązanie i próba nadpisania są odrzucane bez zmiany danych. Sama sesja bez sprawdzenia hasła nie wystarcza.
- Anulowanie lub błąd nie pozostawia częściowego powiązania. Powtórzenie połączenia tych samych tożsamości nie tworzy duplikatu. Równoległe próby przypisania jednego `sub` do różnych kont nie mogą obie zakończyć się zapisem.
- Zmiana konta albo wylogowanie w trakcie operacji unieważniają jej kontynuację; spóźniony callback nie łączy Google z innym aktualnie otwartym kontem.
- Ustawienia nie oferują odłączania ani wymiany Google. Konto utworzone przez Google pokazuje stan połączenia bez wymagania nieistniejącego hasła.

**Zależności i blokady:** T1–T4. Brak dodatkowej decyzji produktowej; U3 określa wymagany dowód dostępu.

**Weryfikacja:** testy autoryzacji i ponownego sprawdzania hasła, konfliktów i atomowego zapisu na MongoDB; ręczna pełna ścieżka od kolizji na logowaniu do połączenia i wejścia obiema metodami. BE `npm run check`, `npm test` i właściwe testy integracyjne; FE build i testy zmienionych obszarów.

## Kolejność i zależności

1. T1 określa konfigurację i kontrakt. Przygotowanie środowiska Google może trwać równolegle z kodem, po uzgodnieniu client ID i przebiegu.
2. T2 przygotowuje model i zgodność z obecnymi metodami logowania.
3. T3 dostarcza backend logowania i tworzenia konta; T4 może powstawać równolegle na kontrakcie T1, lecz końcowa weryfikacja wymaga T3.
4. T5 kończy ścieżkę połączenia istniejącego konta.

Zależności końcowych rezultatów: `T1 → T2 → T3 → T4 → T5`. Brak cyklu. Całość uznaje się za ukończoną dopiero po sprawdzeniu rzeczywistego logowania na środowisku objętym wdrożeniem, a nie wyłącznie na atrapach tokenów.

## Otwarte kwestie wykonawcze i ryzyka

Nie ma blokujących pytań o zachowanie produktu. A1–A7 są jawnymi założeniami do implementacji; zmiana reguł łączenia, akceptacji dokumentów lub obsługi kont bez hasła wymaga aktualizacji tego planu.

- **Konfiguracja Google i wdrożenia:** użytkownik utworzył klienta i przekazał Client ID. Nie zweryfikowano jego ustawień ani docelowych originów; T1 ma sprawdzić istniejącego klienta i skonfigurować FE/BE. Brak potrzebnego dostępu lub ustawień blokuje test rzeczywistego logowania i uruchomienie funkcji, ale nie przygotowanie kodu.
- **Dokumenty rejestracji:** obecny widok publicznych dokumentów (`src/app/pages/public-document/public-document.component.ts`) przewiduje komunikat o nieopublikowanej treści. T1 powinno sprawdzić konfigurację adresów dokumentów przed publicznym uruchomieniem; T4 zachowuje krok akceptacji. Przygotowanie treści dokumentów jest poza zakresem tej zmiany.
- **Przejęcie danych przez dopasowanie emaila:** eliminuje je wymaganie U3 i T5; `email_verified` nie zastępuje hasła konta lokalnego.
- **Brak hasła i reset:** samo poluzowanie schematu może wywołać wyjątek w bcrypt albo pozwolić resetem ustanowić nową metodę logowania. T2 obejmuje oba miejsca i ich weryfikację.
- **Wyścigi i indeksy:** sprawdzenie `findOne` przed zapisem nie gwarantuje unikalności. T2/T3/T5 muszą polegać także na indeksach i atomowym zapisie oraz obsługiwać konflikty bez utraty powiązań.
- **Różnice środowisk:** origin, CORS, polityki przeglądarki i prerender mogą ujawnić błąd dopiero po wdrożeniu. T1/T4 obejmują rzeczywisty origin i build statyczny.

## Kontrola kompletności

- U1: T1, T3 i T4 — konfiguracja, walidacja tożsamości i wejście do aplikacji.
- U2: T2–T4 — konto bez hasła, kontrolowane utworzenie i pierwsze wejście.
- U3: T3 i T5 — odmowa automatycznego scalenia oraz połączenie po sprawdzeniu hasła.
- U4: T1 — checklista Google Cloud, przypomnienie przy rozpoczęciu implementacji i kontrola przed rzeczywistym testem.
- Zachowanie istniejących kont i danych: T2 i T5; sesja i wylogowanie: T3/T4.

Plan jest lokalnym artefaktem. Nie tworzy zadań w zewnętrznym systemie, konfiguracji Google Cloud, commita ani wdrożenia.
