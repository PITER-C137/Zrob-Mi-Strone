# auto-model — mod do Claude Code

Robi trzy rzeczy:

1. **Automatycznie wybiera model** przy każdej wiadomości.
   - Lekkie pytania (krótkie, faktograficzne, bez kodu i plików) → **Haiku**.
   - Ciężka praca (kod, refaktoryzacja, debugowanie, analiza, długie polecenia, ścieżki plików) → **model sesji** (ten wybrany w `/model`, np. Opus).
   - Jeśli Haiku w trakcie odpowiedzi sięgnie po narzędzia do plików lub powłoki (Read, Edit, Bash…), mod **eskaluje** resztę tury na model sesji i pokazuje toast.
   - W długiej rozmowie (ponad 60 tys. tokenów kontekstu) zostaje na modelu sesji, bo odczyt z jego cache jest tańszy niż przeczytanie całej rozmowy przez Haiku od zera.
   - Subagenci nie są dotykani.
2. **Informuje o modelu** — model dostaje ukrytą notkę i zaczyna odpowiedź zdaniem „Pracuję na modelu X, bo …”. Ta sama decyzja widnieje w status line.
3. **Licznik zużycia na żywo** w status line:
   `Haiku [lekkie] │ we 120.4k (cache 98.0k) · wy 3.4k │ ~$0.41 │ plan: 5h 23% · 7d 8% │ kontekst 41% │ kroki L/C 3/7`

## Sterowanie

- `/auto-model status` — pełny raport (decyzja, tokeny, koszt, limity planu).
- `/auto-model off` / `/auto-model on` — wyłącza/włącza automatyczny wybór (licznik działa dalej).
- Początek wiadomości `!lekki …` wymusza Haiku, `!mocny …` wymusza model sesji (prefiks jest usuwany).

## Ograniczenia

- Klasyfikacja to heurystyka (słowa kluczowe PL/EN, długość, kod, ścieżki), bez dodatkowych wywołań modelu, więc nic nie kosztuje, ale może się pomylić — od tego są `!lekki` i `!mocny`.
- Koszt w dolarach to szacunek Claude Code (jak `/cost`), nie faktura; na subskrypcji zużycie mieszczące się w planie nie jest rozliczane w dolarach.
- Procent planu (okna 5h / 7d) pojawia się dopiero, gdy API go przyśle (konta z subskrypcją, po pierwszej odpowiedzi). Na kluczu API go nie ma — wtedy jest „plan: brak danych”.
- Zmiana modelu między turami zrywa cache poprzedniego modelu tylko dla tej tury; cache modelu sesji wraca, jeśli następna ciężka tura przyjdzie przed wygaśnięciem cache.

## Instalacja

Skopiuj folder `auto-model` i uruchom `claude --plugin-dir /ścieżka/do/auto-model`, albo dodaj ścieżkę do `CLAUDE_CODE_PLUGIN_DIRS`.
Testy: `claude plugin test /ścieżka/do/auto-model`.
