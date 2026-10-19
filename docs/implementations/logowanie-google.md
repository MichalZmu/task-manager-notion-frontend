# Logowanie Google — implementacja i uruchomienie

Data: 2026-10-18. Kod FE i BE został przygotowany. Rzeczywiste logowanie kontem Google i test na wdrożeniu pozostają do wykonania; samo wyświetlenie przycisku nie potwierdza całej integracji.

## Konfiguracja

Publiczny Client ID (ten sam w FE i BE):

```text
184207236134-blusiri5l5ivpk66jf8qadk38p4ekqr2.apps.googleusercontent.com
```

- FE: `src/environments/environment.ts` i `environment.prod.ts`, pole `googleClientId`. Pusta wartość wyłącza Google z komunikatem; formularze hasła nadal działają.
- BE: zmienna `GOOGLE_CLIENT_ID`. Wpisano ją w lokalnych `.env` i `.env.local`; w Vercel trzeba ustawić ją osobno dla właściwego środowiska. Brak wartości zwraca kontrolowane 503, nie blokuje hasła.
- API lokalnie: `http://localhost:3000`; w buildzie produkcyjnym: `https://task-manager-notion.vercel.app`.
- Origin FE produkcyjnego potwierdzony przez użytkownika: `https://task-manager-notion-frontend.vercel.app`.
- CORS BE: `FRONTEND_ORIGINS`, lista rozdzielona przecinkami. Domyślnie `http://localhost,http://localhost:4200,https://task-manager-notion-frontend.vercel.app`. Nowe środowiska preview trzeba jawnie dodać. Brak cookies w protokole prób; żądania używają JSON i nagłówka Authorization tylko przy połączeniu/statusie.
- Usunięto sprzeczne stałe nagłówki CORS z BE `vercel.json`; źródłem konfiguracji jest Express. FE `vercel.json` ustawia `Cross-Origin-Opener-Policy: same-origin-allow-popups`.
- Nie są potrzebne client secret, dostęp do Gmaila/Kalendarza/Dysku ani redirect URI. SDK ładuje się raz, dopiero w przeglądarce. Brak One Tap i automatycznego logowania.

## Checklista Google i wdrożenia

- [x] Użytkownik potwierdził istniejącego klienta i przekazał Client ID.
- [x] Użytkownik potwierdził typ **Web application**.
- [x] Użytkownik potwierdził originy `http://localhost` i `http://localhost:4200`.
- [x] Client ID ustawiono lokalnie w konfiguracji FE/BE.
- [x] W lokalnym podglądzie wyświetlono oficjalny przycisk Google na logowaniu i rejestracji.
- [ ] Google Auth Platform → Clients → istniejący klient → Authorized JavaScript origins: dodać/potwierdzić `https://task-manager-notion-frontend.vercel.app` (bez końcowej ścieżki).
- [ ] Branding: sprawdzić nazwę aplikacji, email pomocy/kontaktowy oraz adresy aplikacji i dokumentów.
- [ ] Dokumenty: uzupełnić `src/app/config/public-documents.ts`. Obie wartości nadal są `null`; widoki `/terms` i `/privacy` pokazują informację o oczekującej publikacji. Przygotowanie treści jest poza zakresem.
- [ ] Potwierdzić konfigurację dostępu aplikacji/testowych użytkowników i zakresów samego logowania w Google Cloud. Nie dodawać zakresów usług Google.
- [ ] Ustawić `GOOGLE_CLIENT_ID` w BE na Vercel oraz przygotować indeksy na docelowej bazie według instrukcji poniżej.
- [ ] Wdrożyć oba repozytoria i sprawdzić nagłówki/CORS na rzeczywistych domenach.
- [ ] Wykonać pełne logowanie lokalnie oraz na wdrożeniu: nowe konto i akceptacja, kolejne wejście, kolizja emaila, połączenie po haśle, wejście obiema metodami i wylogowanie.

Nie oznaczono ustawień Google ani testu produkcyjnego jako wykonanych na podstawie kodu czy atrap tokenów. Do rzeczywistego testu potrzebne jest działanie użytkownika w wyborze konta Google; nie należy przekazywać haseł ani tokenów do czatu.

## Bezpieczne przygotowanie istniejącej bazy

W repozytorium BE, przy `MONGO_URI` wskazującym świadomie wybraną bazę:

```sh
npm run google:indexes
npm run google:indexes -- --apply
```

Pierwsze polecenie tylko raportuje konflikty emaili bez rozróżniania wielkości liter oraz Google `sub`. Raport zawiera ID rekordów, bez emaili i tokenów. Jeśli są konflikty, `--apply` również kończy się bez tworzenia indeksów. Skrypt nie scala kont, nie zmienia emaili ani nie usuwa rekordów lub indeksów. Konflikty trzeba rozstrzygnąć przed wdrożeniem; nie wolno automatycznie przepisywać danych.

Po czystym audycie `--apply` tworzy unikalny częściowy `google_sub_unique`, unikalny `email_case_unique` z collation `en`, strength 2, oraz indeksy prób i limitów (w tym TTL). Dotychczasowy indeks email pozostaje. Nie opieramy wdrożenia wyłącznie na `autoIndex` Mongoose. Endpointy Google odmawiają działania bez obu nowych indeksów użytkownika.

Istniejące emaile nie są przepisywane. Logowanie hasłem najpierw zachowuje dokładne dopasowanie starszego konta, a dopiero potem próbuje dopasowania bez wielkości liter. Nowa rejestracja zapisuje małe litery i sprawdza kolizję; unikalny indeks chroni również równoległy zapis z Google. Nie stosujemy reguł Gmaila dotyczących kropek ani `+`.

Odczytowy audyt bazy wskazanej przez lokalną konfigurację `MONGO_URI` nie wykazał konfliktów emaili ani Google `sub`. Nie uruchamiano polecenia `--apply`; nie potwierdzono konfiguracji bazy wdrożenia. Testy używały odizolowanej, tymczasowej MongoDB.

## Kontrakt FE/BE

Wszystkie ścieżki mają prefiks `/api`. Dane w JSON, nigdy w URL. Odpowiedzi Google mają `Cache-Control: no-store`.

| Metoda i ścieżka             | Żądanie                                                      | Wynik                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| POST `/google/attempt`       | `{ browserKey }`                                             | `{ attemptId, nonce, expiresAt }`                                                                                                                    |
| POST `/google/verify`        | `{ attemptId, browserKey, credential }`                      | dotychczasowe `{ token, user: { id, email, name } }` albo `{ status: "consent_required", email }`; kolizja emaila: 409 z instrukcją hasła i ustawień |
| POST `/google/complete`      | `{ attemptId, browserKey, acceptTerms: true }`               | konto i sesja dopiero po potwierdzeniu dokumentów, status 201                                                                                        |
| GET `/google/status`         | Bearer JWT aplikacji                                         | `{ connected, hasPassword }`                                                                                                                         |
| POST `/google/link/attempt`  | Bearer, `{ browserKey, password }`                           | próba powiązana z bieżącym kontem, wersją sesji i hasłem                                                                                             |
| POST `/google/link/verify`   | Bearer, `{ attemptId, browserKey, credential }`              | `{ status: "confirmation_required", email }` po weryfikacji zgodności emaila i powiązań                                                              |
| POST `/google/link/complete` | Bearer, `{ attemptId, browserKey, password, confirm: true }` | atomowe połączenie i `{ connected: true, hasPassword: true }`                                                                                        |

`browserKey` to losowe 256 bitów generowane kryptograficznie i przechowywane wyłącznie w pamięci widoku. Backend zapisuje hash. Dodatkowy niezależny losowy nonce trafia do SDK i musi zgadzać się z podpisanym ID tokenem. Próba trwa 5 minut od utworzenia, także podczas kontynuacji akceptacji. Atomowe przejścia `pending → verifying → consent/link → used` odrzucają powtórzenia i współbieżne żądania; odczyt zawsze sprawdza datę, niezależnie od opóźnień TTL MongoDB. Po błędzie walidacji ponowienie wymaga nowej próby. Anulowanie porzuca dowód w przeglądarce, a rekord wygasa przez TTL.

Backend używa `google-auth-library`: weryfikuje podpis, audience, issuer i termin, a następnie wymagany `sub`, email, `email_verified` i nonce. Google ID token nie jest zapisywany. Po identyfikacji konto wyszukiwane jest najpierw po `sub`; zmiana adresu Google nie zmienia emaila aplikacji. Zgodność emaila z istniejącym kontem nie wydaje sesji ani nie zapisuje powiązania.

Łączenie wymaga sesji aplikacji, poprawnego hasła przed wyborem Google i ponownego sprawdzenia hasła przy zatwierdzeniu. Hash aktualnego hasła i `sessionVersion` wiążą potwierdzenie ze stanem konta; zapisy porównują je atomowo. Nie wymieniamy istniejącego `sub`, nie scalamy użytkowników. Powtórne połączenie tych samych tożsamości jest bezpieczne.

Konto Google nie otrzymuje fikcyjnego hasła. Logowanie hasłem odmawia bez błędu bcrypt. Reset nie wysyła linku dla konta bez hasła, a atomowe zastosowanie resetu również wymaga istniejącego hasła. Konta połączone zachowują reset hasła i unieważnianie sesji.

Błędy: 400 niepoprawne dane lub nieważna/wykorzystana próba; 401 nieprawidłowa tożsamość/hasło/sesja; 409 konflikt; 429 limit (60 operacji Google na IP w oknie 15 minut); 503 konfiguracja/indeksy/infrastruktura. Logi nie zawierają credential, haseł ani payloadu Google.

FE korzysta z istniejącego `AuthService`, zapisu sessionStorage/localStorage, `authChanges$` i `DEFAULT_APP_ROUTE`. „Zapamiętaj mnie” dotyczy Google na logowaniu; rejestracja domyślnie nie zapamiętuje. Rozpoczęcie logowania hasłem, zmiana konta, anulowanie i zniszczenie widoku unieważniają callbacki i odpinają żądania. Hasło połączenia pozostaje tylko w pamięci komponentu i jest czyszczone po zakończeniu/anulowaniu/błędzie. Stan anulowanego/zablokowanego popupu pozwala ponownie rozpocząć próbę bez blokowania hasła.

## Weryfikacja

- BE: `npm run check`, `npm test` — 57 testów; `npm run test:integration` — 9 wyników testowych, w tym 7 scenariuszy Google i regresja dotychczasowej integracji.
- FE: `npm run build` wraz z `check:artifact`, kompilacja testowych typów oraz pełny ChromeHeadless — 91 testów zakończonych powodzeniem.
- Ręczny podgląd telefonu nie został wykonany: dostępny podgląd miał stały rozmiar, a przeglądarka Chrome nie była dostępna w narzędziu automatyzacji. Układ korzysta z istniejących reguł responsywnych; przycisk Google dostaje szerokość bieżącego kontenera.
- W przeglądarce: lokalny ekran logowania/rejestracji, oficjalny przycisk, przełączanie widoków i fallback hasła. Pełne użycie prawdziwego konta Google i wdrożenie pozostają niepotwierdzone.
- Testy obejmują odrzucanie podrobionego tokena, audience/issuer/expiry/nonce, brak konfiguracji, kolizje emaila, zgodę dokumentów, brak hasła, reset, replay, obcy dowód przeglądarki, wygasanie, hasło/sesję przy połączeniu, zachowanie ID i danych, unikalne indeksy, konflikty starszych danych i równoległe rejestracje.

Źródła techniczne: [Google Setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid), [weryfikacja ID tokena](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token), [JavaScript API](https://developers.google.com/identity/gsi/web/reference/js-reference).

Podgląd lokalnego widoku: [logowanie z Google](google-login.png).
