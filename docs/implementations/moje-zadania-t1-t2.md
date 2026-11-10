# Moje zadania — wyniki T1 i T2

[Plan implementacji](../tasks/moje-zadania.md)

## T1 — Edytor blokowy

**Wybór do T5: Editor.js 2.31.7** z narzędziami List 2.0.9 i Image 2.10.3. Editor.js udostępnia operację przenoszenia bloków oraz obsługę schowka w narzędziu obrazu. W `ngx-editor` porównywalne zachowanie wymagało rozszerzenia schematu ProseMirror o obraz na poziomie bloku, własnej obsługi wklejania plików i transakcji do przestawiania bloków. [API Editor.js](https://editorjs.io/api/) · [Narzędzie Image](https://github.com/editor-js/image)

| Próba | Editor.js 2.31.7 | ngx-editor 19.0.0-beta.1 |
| --- | --- | --- |
| Instalacja z weryfikacją zależności i produkcyjny build Angular 21.1.2 | OK | OK dla sprawdzonej wersji beta. Stabilna linia 19 wymaga Angular 22. [Wydania ngx-editor](https://github.com/sibiraj-s/ngx-editor/releases) |
| Tekst, lista, obraz z pliku i schowka | OK. Schowek używa narzędzia Image i jego `uploadByFile`. | OK po dodaniu własnego `handlePaste` i schematu obrazu jako bloku. |
| Przestawianie całej listy i obrazu oraz usuwanie bloku | OK przez API bloków. | OK przez własną transakcję ProseMirror. |
| Ponowne otwarcie, odtworzenie obu obrazów, odrzucony zapis i ponowienie | OK z atrapą zapisu i uploadu. | OK z tą samą atrapą. |

Próby przeszły w Chrome przy szerokościach 1280 i 390 px. Build wygenerował statyczny widok przed otwarciem karty. Po otwarciu ładowane są moduły Editor.js. Makieta używa pamięci bieżącej strony i zachowuje dane przy zamknięciu i ponownym otwarciu karty. Przeładowanie strony resetuje próbkę.

### Uruchomienie próby

W katalogu [`prototypes/block-editor`](../../prototypes/block-editor/package.json), przy Node 22:

```sh
npm ci
npm run build
python3 -m http.server 4301 --bind 127.0.0.1 --directory dist/browser
```

Otwórz `http://localhost:4301`, wybierz edytor i otwórz kartę. Zmień tytuł i tekst, dodaj listę i obraz z pliku, a następnie wklej obraz, gdy fokus jest w treści. Wybierz na liście numer bloku i przestaw listę lub obraz w górę albo w dół. Po zapisie kolejność i referencje obrazów można sprawdzić w „Ostatni zapis JSON”. Opcja „Odrzuć następny zapis” pozwala sprawdzić błąd oraz ponowienie przed zamknięciem i otwarciem karty.

### Format do wdrożenia w T4 i T5

Prototyp zachowuje osobny format każdej biblioteki do porównania. W produkcji proponowany dokument aplikacji rozdziela tytuł i wersję zapisu karty od wersji formatu bloków. Kolejność wynika z tablicy `blocks`.

```json
{
  "title": "Sprawdzić prototyp",
  "version": 3,
  "content": {
    "schemaVersion": 1,
    "blocks": [
      { "id": "text01", "type": "text", "text": "Wynik próby" },
      { "id": "list01", "type": "list", "style": "unordered", "items": ["Przestawianie bloków", "Wklejanie obrazów"] },
      { "id": "image01", "type": "image", "assetId": "ce67aef1-e1b2-4825-9a7c-fb9aa9dc0216" }
    ]
  }
}
```

- **Adapter bloków:** mapuje `paragraph`, `list` i `image` z Editor.js. Zachowuje ID i kolejność. Dla pierwszej wersji ogranicza kontrolki do obsługiwanej treści i mapuje akapity oraz pozycje list na tekst. T4 waliduje wersję, typy i referencje przy zapisie.
- **Proponowany upload:** autoryzowane `POST /api/my-tasks/cards/:cardId/images` przyjmuje plik i zwraca `{ "assetId": "…" }`. `uploadByFile` przekształca odpowiedź w `{ success: 1, file: { assetId, url } }`. `url` jest tymczasowym adresem z autoryzowanego odczytu pliku jako `Blob`. Trwały dokument zapisuje `assetId`. Po ponownym otwarciu adapter pobiera obraz po ID i odtwarza adres do renderowania.
- **Zapis:** T5 wykorzystuje `onChange` i `save()` edytora. Stan „Zapisano” odpowiada potwierdzeniu wersji przez T4. Trzeba rozdzielić stan wysyłania pliku od stanu zapisu referencji i zachować szkic po błędzie.

## T2 — Kontrakt API tablicy

W backendzie router jest zamontowany pod `/api/my-tasks`. Każde wywołanie używa `Authorization: Bearer <JWT>`. Właściciel wynika z sesji aplikacji. Identyfikatory kolumn i własnych kart są UUID generowanymi przez serwer. W integracjach używać identyfikatora razem z rozróżnieniem źródła.

`Column` to `{ id, name }`, a `Card` to `{ id, title, columnId }`. `Board` zawiera `{ columns, completedColumnId, cards }`. `columns` ma zapisaną kolejność, `completedColumnId` jest UUID lub `null`, a odczyt tablicy zawiera aktywne karty.

| Metoda i ścieżka względem `/api/my-tasks` | Żądanie | Odpowiedź |
| --- | --- | --- |
| `GET /` | — | `200 { board: Board }`. Na nowym koncie zwraca puste listy. |
| `POST /columns` | `{ name }` | `201 { column: Column }` |
| `PUT /columns/order` | `{ columnIds }` z pełną permutacją kolumn | `200 { columns: Column[] }` |
| `DELETE /columns/:columnId` | — | `200 { completedColumnId }`. Usunięcie wskazanej kolumny czyści jej ustawienie. |
| `PUT /completed-column` | `{ columnId }` z UUID lub `null` | `200 { completedColumnId }` |
| `POST /cards` | `{ title, columnId }` | `201 { card: Card }` |
| `GET /cards/:cardId` | — | `200 { card: Card }` |
| `PUT /cards/:cardId/column` | `{ columnId }` | `200 { card: Card }` z tym samym ID i nową kolumną. |
| `POST /cards/:cardId/complete` | — | `200 { card: Card }` przeniesiona do aktualnej kolumny ukończonych. |

Walidacja przycina białe znaki i przyjmuje niepuste nazwy kolumn do 120 znaków oraz tytuły kart do 300 znaków. Błędy walidacji danych zwracają `400 INVALID_INPUT`. Nieznane, cudze lub niedostępne rekordy zwracają `404 COLUMN_NOT_FOUND` albo `404 CARD_NOT_FOUND`. Klient rozróżnia `409 COLUMN_NOT_EMPTY`, `409 COLUMN_ORDER_CONFLICT` i `409 COMPLETED_COLUMN_UNSET` po polu `code`. Odpowiedź błędu zawiera też komunikat `error`.

Modele tablicy i kart są w osobnych kolekcjach. Zmiany członkostwa w kolumnach korzystają z transakcji MongoDB i zapisu na wspólnym rekordzie tablicy. Odczyt tablicy używa spójnego obrazu obu kolekcji. Lokalne środowisko dla tego API wymaga replica set. Test integracyjny sprawdza izolację kont, konfigurację ukończenia, ponowny odczyt danych oraz wyścigi usuwania kolumny z dodaniem lub przeniesieniem karty. Model karty ma pola potrzebne późniejszemu archiwum. Integrację widoku tablicy i zapis treści obejmują T3–T5.
