# Jak chronię edytowaną kartę przed błędem zapisu i spóźnioną odpowiedzią API

W Work Dashboard własna tablica łączy przeciąganie kart z panelem szczegółów
i automatycznym zapisem. Te operacje mogą działać jednocześnie. Ich poprawna
obsługa wymaga rozróżnienia tego, co użytkownik właśnie edytuje, od tego, co
potwierdził serwer.

## Problem: zamknięcie panelu podczas nieudanego zapisu

Użytkownik zmienia tytuł lub treść i zamyka panel. Jeżeli żądanie kończy się
błędem, samo zamknięcie edytora usuwałoby jego bieżący szkic z widoku.

Dlatego zamknięcie uruchamia `saveBeforeClose()`. Panel pozostaje otwarty do
potwierdzenia aktualnej edycji. Błąd zachowuje wpisaną treść i pokazuje możliwość
ponowienia. Ta sama ochrona działa przed zmianą karty i nawigacją z tablicy
przez `saveBeforeLeaving()`.

Edytor rozróżnia numer lokalnej edycji i numer ostatniej potwierdzonej edycji.
Jedno trwające żądanie jest współdzielone; odpowiedź dotycząca wcześniejszej
edycji nie oznacza automatycznie, że nowszy szkic jest już zapisany. Przy
zamykaniu edytor czeka także na zapis zmian wykonanych w trakcie poprzedniego
żądania. Kontekst karty i konta ogranicza przyjmowanie spóźnionych odpowiedzi.

[Implementacja zapisu i zamykania](../../src/app/pages/my-tasks/card-details/card-details.component.ts)
oraz [ochrona wyjścia i zmiany karty](../../src/app/pages/my-tasks/my-tasks.component.ts).
Test `keeps the drawer open until the current edit is saved` w
[testach panelu tablicy](../../src/app/pages/my-tasks/my-tasks.component.spec.ts)
odtwarza błąd 503, sprawdza zachowanie wpisanego tytułu i skuteczne ponowienie.
[Testy trwałości edycji](../../src/app/pages/my-tasks/card-details/card-persistence.spec.ts)
obejmują też kolejne edycje podczas żądania i zmianę konta.

## Problem: przeniesienie karty wraca ze starszym tytułem

Drugi przypadek wygląda tak:

1. Rozpoczyna się przenoszenie karty „Pierwsze” do innej kolumny.
2. Użytkownik zapisuje w szczegółach tytuł „Zmienione”.
3. Wraca wcześniejsza odpowiedź przeniesienia, zawierająca jeszcze „Pierwsze”.

Proste zastąpienie karty odpowiedzią cofnęłoby poprawnie zapisany tytuł.
`keepRecentlySavedTitles()` porównuje tytuły ze stanu sprzed operacji z bieżącym
stanem tablicy. Przy nakładaniu odpowiedzi zachowuje tytuły zmienione w tym
czasie, a przyjmuje rezultat przeniesienia. Efektem jest właściwa kolumna
i nowszy tytuł.

[Implementacja nakładania odpowiedzi](../../src/app/pages/my-tasks/my-tasks.component.ts)
jest sprawdzana testem `keeps the saved title when a pending board move returns an older title`
w [tym samym zestawie testów](../../src/app/pages/my-tasks/my-tasks.component.spec.ts).
Test steruje kolejnością odpowiedzi przez RxJS `Subject`, więc odtwarza konflikt
bez losowych opóźnień i prawdziwego serwera.

## Kompromis i granice

Ochrona przed utratą szkicu oznacza, że przy awarii użytkownik może dłużej
pozostać w panelu i musi ponowić zapis lub świadomie odrzucić zmiany. Szkic
pozostaje w bieżącym edytorze; to nie jest trwała kolejka offline, która
przetrwa zamknięcie przeglądarki.

Scalanie odpowiedzi tablicy celowo chroni konkretny przypadek zmiany tytułu.
Nie jest uniwersalnym mechanizmem współedycji wszystkich pól. Dla konfliktu
wersji treści edytor może sprawdzić aktualną wersję serwerową; jeżeli nie jest
ona tym samym szkicem, zachowuje lokalny tekst i informuje o konflikcie zamiast
automatycznie scalać bloki.

Mój zakres prac w projekcie obejmuje frontend, backend, UX/UI, testy i wdrożenie.
W tym przykładzie istotnym dowodem są testy konkretnych awarii i kolejności
odpowiedzi, obok zbiorczego wymagania 100% pokrycia kodu.
