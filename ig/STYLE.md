# @zrob_mi_strone – przewodnik dla postów na Instagram

Ten folder to „silnik” postów: szablon graficzny, wzory i wszystkie opublikowane grafiki.
Każde cotygodniowe uruchomienie Claude czyta ten plik od początku do końca, zanim cokolwiek zaprojektuje.

## Marka

- **Kto:** jednoosobowa firma robiąca strony www (wizytówki) dla lokalnych firm i klientów biznesowych.
- **Strona:** zrob-mi-strone.pl · **Instagram:** @zrob_mi_strone
- **Ton:** luźny, na „Ty”, nowocześnie, po ludzku i bez technicznego żargonu. Krótkie zdania, konkret, lekka pewność siebie. Mówimy w 1. osobie liczby pojedynczej („zrobię”, „sprawdzę”, „odpowiadam”).
- **Fakty, których wolno używać** (już padły publicznie na profilu):
  - Darmowy audyt bez zobowiązań
  - Odpowiadam w ciągu 1 dnia roboczego
  - Realizacja od 1 do 7 dni roboczych
  - Hosting zapewnia platforma WebWave; domenę pomagam wybrać i podpiąć; zmiany po publikacji robię za klienta
  - Proces: 1. kontakt → 2. wycena i plan (konkretna cena, termin, lista podstron, bez ukrytych kosztów) → 3. projekt (postępy widać na bieżąco, pomoc z tekstami) → 4. poprawki (bez pośredników) → 5. publikacja
- **Nie wymyślamy** cen, liczby klientów, statystyk ani opinii klientów. Nowy fakt o firmie może się pojawić tylko wtedy, gdy podał go właściciel.
- **CTA:** „Napisz DM” + zrob-mi-strone.pl

## Rytm

- 3 posty tygodniowo: **poniedziałek, środa i piątek** (Europe/Warsaw).
- **Godzina według statystyk, nie z góry:** co tydzień `getBestTimeToPostByNetwork` (instagram, Europe/Warsaw) na nadchodzący tydzień i dla każdego dnia publikacji wybieramy godzinę z najwyższą wartością (decyzja właściciela z 20.12.2026).
- Plan Metricool Free ma limit 20 postów miesięcznie, więc nie przekraczamy 3 tygodniowo.
- Formaty: karuzele 3–7 slajdów (preferowane) i pojedyncze grafiki. Zrzuty realizacji tylko z linków podanych przez właściciela.

## System wizualny (pliki w `template/`)

Zawsze buduj grafiki na `template/base.css`. Nie wymyślaj nowego stylu. Wzory (JPG) leżą w `reference/`: obejrzyj kilka przed projektowaniem.

- **Format:** 1080×1350 (4:5), eksport JPG (`render.py`).
- **Tło:** #07070e, niebieska poświata w prawym górnym rogu, fioletowa w lewym dolnym, delikatna siatka co 60 px (to wszystko daje klasa `.slide`).
  **Bez** gwiazd, planet, emoji i zdjęć stockowych.
- **Nagłówek każdego slajdu:** `.top` = logo (`template/logo.svg`) + `@zrob_mi_strone` + pigułka `.tag` z krótką etykietą WIELKIMI literami (np. TIP, KROK 2/5, STRONA, DOMENA, TWÓJ RUCH, SPRAWDŹ SIĘ, PO LUDZKU).
- **Tytuł:** `.h1`, Poppins Bold 90 px. Pierwsza linia biała, druga w gradiencie `.grad` (#4e8bff → #b767ff). Zwykle kończy się kropką lub pytajnikiem. Maks. ok. 2 linie.
- **Tekst:** `.lead` / `.body`, Poppins 36 px, szary #a0a2b8. Pogrubienie `<b>` daje biały akcent.
- **Komponenty:** `.cards > .card` (lista z ptaszkiem `.check`), `.pills > .pill` (pigułki z ptaszkiem), `.cta-row` (`.btn` „Napisz DM” + `.site`), `.browser` (makieta przeglądarki z paskiem adresu „twoja-firma.pl”), `.phone`, `.icon-box` (ikona w obrysowanym kwadracie, `.on` = gradient), `.label` („KROK 02”), `.title`, `.progress`, elementy szkieletu `.sk`, `.hero`, `.tile`, `.dashed`.
- **Ikony:** liniowe, białe, grubość ~2.4, zaokrąglone końce (styl Lucide), wpisane w SVG inline.
- **Ostatni slajd karuzeli:** pytanie lub „Zacznijmy…” + 2–3 pigułki z faktami + `.cta-row`.
- **Marginesy:** treść od x=90 do x=990; nic nie może wchodzić na nagłówek ani wychodzić poza kadr (poza celowo przyciętą makietą).

## Struktura plików

```
ig/
  STYLE.md            ← ten plik
  render.py           ← python3 ig/render.py ig/posts/<folder>  → slide-N.jpg
  template/           ← base.css, fonts.css, fonts/, logo.svg
  reference/          ← wzorcowe grafiki z profilu
  posts/RRRR-MM-DD-krotki-slug/
      slide-1.html … slide-N.html   (link do ../../template/base.css)
      slide-1.jpg  … slide-N.jpg
      caption.txt                   (gotowy opis posta)
```

## Opisy (caption)

- 3–6 krótkich akapitów, na „Ty”, pierwsze zdanie ma zatrzymać kciuk. Emoji maksymalnie 2–3.
- Koniec: zachęta „Napisz DM” lub link zrob-mi-strone.pl.
- 6–9 hashtagów po polsku, np. #stronainternetowa #stronywww #wizytówka #małafirma #lokalnybiznes #webdesign #zrobmistrone.

## Publikacja (Metricool MCP)

- Marka: `zrob_mi_strone`, blogId **8816632**, strefa Europe/Warsaw.
- Obrazy: `https://raw.githubusercontent.com/PITER-C137/Zrob-Mi-Strone/main/ig/posts/<folder>/slide-N.jpg`
- Pliki trafiają do repozytorium i Metricool **dopiero po akceptacji właściciela w czacie**. Potem `createScheduledPost` z `autoPublish: true`, `instagramData.type: "POST"` (karuzela = kilka plików w `media`).

## Tematy już opublikowane (nie powtarzaj, rozwijaj)

- Domena: jak wybrać dobrą domenę; domena / hosting / strona „po ludzku” (dom, działka, adres); „A jak to wygląda u mnie?”
- Proces współpracy w 5 krokach (seria „Twoja strona ładuje się…”)
- Wizytówka Google + strona: „Strona zdobywa zaufanie”, „Razem działają najlepiej”, „Masz wszystkie trzy elementy?”
- 2026-12-14: Sprawdź stronę w telefonie (test w 4 punktach)
- 2026-12-16: Mit „Wystarczy mi Facebook” (profil vs strona, post → link w bio → strona → telefon)
- 2026-12-18: Jedna strona czy kilka? One-page vs podstrony po ludzku (kiedy co wybrać)
- 2026-12-21: Godziny w święta (TIP): gdzie je zaktualizować (strona, wizytówka Google, social media) i jak napisać komunikat
- 2026-12-23: 3 mity o nowej stronie: „to potrwa miesiącami”, „muszę znać się na technice”, „po publikacji zostanę sam”
- 2026-12-27: Checklista przed startem strony (5 rzeczy do przygotowania + czym się zajmę: teksty, domena, hosting, wycena)
- 2026-12-28: Test 5 sekund (SPRAWDŹ SIĘ): pierwszy ekran strony ma odpowiedzieć na 3 pytania: co robisz, gdzie działasz, jak się skontaktować (przykład przed/po)
- 2026-12-30: Zdjęcia na stronę telefonem (TIP): 5 zasad dobrego zdjęcia + co sfotografować (wejście i szyld, wnętrze, Ty i zespół, realizacje)
- 2027-01-01: Co napisać w pierwszym DM (proces): 3 zdania (czym się zajmujesz i gdzie, co już masz, czego potrzebujesz) + co dalej po wiadomości

Po każdej publikacji dopisz temat do tej listy.
