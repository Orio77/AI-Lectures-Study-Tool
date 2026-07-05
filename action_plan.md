# Plan działania — checklista

Actionable replika `study_plan.md`. Tam jest pełna diagnoza z uzasadnieniem; tu tylko kroki do
odhaczenia + jedna linijka "dlaczego". Zweryfikowane na nowo względem `recall/`, `exams/` i
aktualnego `concepts/deduplicated.json` (stan na teraz, nie na dzień pisania oryginalnego planu).

## Poprawki względem oryginalnego planu

Dwie rzeczy w `study_plan.md` są błędne — nie ufaj im w tej formie:

1. **Sekcja 3, pkt 1 (pułapka kwantyfikatora absolutnego):** plan cytuje "exam1 Q20b" jako przykład
   zdania z "zawsze". To nieprawda — exam1 Q20 dotyczy propagacji ograniczeń w CSP, nie
   heurystyk. Nie ma tam takiego zdania. Realny, zweryfikowany przykład tej pułapki:
   **exam2 Q16h** — "k-krotna walidacja krzyżowa **gwarantuje** uniknięcie nadmiernego dopasowania"
   (fałsz — redukuje ryzyko, niczego nie gwarantuje).
2. **Faza 3 (CSP), uzasadnienie "4×/9":** liczby się nie zgadzają z plikiem. Realnie: dashboard
   pokazuje dla wyk3 63–65% "learned" / 95% "exam-adjusted" (bo 13 z 15 nienauczonych konceptów ma
   `exam_unlikely:1`, więc dashboard je pomija). Prawdziwa luka to 2 koncepty faktycznie puste +
   5 błędnie odznaczonych jako nauczone (patrz Faza 0) = 7 z 43, nie "5 vs 9".

Dodatkowo: audyt Warstwy D w oryginalnym planie (sekcja 2) **nie był kompletny** — sprawdziłem
ręcznie recall wykładów 1, 3, 5, 7, 9 zdanie po zdaniu przeciw aktualnym flagom `learned` i
znalazłem 11 kolejnych konceptów oznaczonych `learned:1`, którym recall wprost przeczy (plan ich
nie wyłapał). Doszedłem do nich, nie robiłem tego dla wyk2/4/6/8, lec10/11/12 linia-po-linii — tam
mogą być pojedyncze kolejne przeoczenia. Lista niżej w Fazie 0 już je zawiera (oznaczone „**+**”).

---

## Szybki start — jeśli masz czas tylko na jedną sesję

W tej kolejności (niezmienione względem oryginału, zweryfikowane jako trafne):

1. Attention / self-attention / multi-head (lec9)
2. Reguła Bayesa + Naiwny Bayes od zera (wyk8)
3. Minimax + alfa-beta na kartce, ręcznie (wyk2)
4. Forward checking + spójność łukowa AC-3 vs MAC (wyk3)
5. Forward/Backward Chaining (wyk5)
6. Q-learning — brak w PDF-ekstrakcji i w grafie, sprawdź źródłowy PDF str. ~15-29 (lec10)
7. Rozróżnienie: funkcja nagrody vs funkcja wartości stanu (lec10)
8. Poprawka: alignment/RLHF ≠ LoRA (lec11)
9. Sieci semantyczne (wyk5) — **uwaga:** graf pokazuje to jako nauczone, a nie jest (patrz Faza 0)
10. Bi-BFS + Adam optimizer (wyk1, lec9)

---

## Faza 0 — Audyt checkboxów (rób jako pierwsze, ~45–60 min)

Dlaczego to jest krok 0: każda kolejna faza priorytetyzuje na podstawie stanu grafu w
`graph.html`. Poniższe koncepty świecą tam na zielono (`learned:1`), ale twój własny recall im
przeczy — dopóki tego nie odznaczysz, priorytety będą mylące. Zrób to w `graph.html`
(`python concepts/serve_graph.py`) albo powiedz mi, zrobię to bezpośrednio w `deduplicated.json`.

Po odznaczeniu: globalny pasek "learned" spadnie z 219/383 (57%) do ~177/383 (46%) — to
oczekiwane, nie regres, tylko korekta.

**wyk1**
- [x] Heurystyki akceptowalne a optymalność przeszukiwania — recall: "nie pamiętam czym była heurystyka akceptowalna"
- [x] Typy środowisk agenta (dostępność, determinizm, epizodyczność, dynamika, dyskretność) — "epizodyczność tego do końca nie pamiętam", "dyskretność nie pamiętam"
- [x] Lokalne przeszukiwanie (Local Search) — "nie pamiętam, przypomnij mi proszę"
- [x] Typy problemów (pojedynczego stanu, wielu stanów, niepewności) — "wiele stanów, kurczę, nie pamiętam"
- [x] **+** Komponenty problemu rozwiązywania — "nie do końca rozumiałem czym był problem" (jako formalny element obok stanu/celu/akcji)
- [x] **+** Iteracyjne przeszukiwanie w głąb (IDDFS) — o rozwiązaniu problemu nieskończonych pętli: "szczerze powiedziawszy nie pamiętam"
- [x] **+** Funkcje heurystyczne i oceniające — "funkcja oceniająca... nie pamiętam", myli ją z funkcją heurystyczną (patrz też sekcja pułapek niżej)

**wyk3**
- [ ] Spójność łukowa (arc consistency) — "nie pamiętam dokładnie o co tam chodziło"
- [ ] MAC (Maintaining Arc Consistency) — "nie pamiętam też dokładnie o co tam chodziło"
- [ ] Sprawdzanie w przód (forward checking) — nie kojarzy nawet nazwy
- [ ] Spójność wyższego rzędu — "tego nie pamiętam"
- [ ] Redukcja grafu do postaci drzewa — "niestety nie do końca pamiętam"
- [ ] **+** Typy więzów (unarne, binarne, wyższej krotności) — "nie pamiętam dokładnie o co tu chodziło"
- [ ] **+** Język ograniczeń — myli z STRIPS/PDDL, czyli z zupełnie innego wykładu (błędne przekonanie, nie tylko luka)

**wyk4**
- [ ] Paradygmat least commitment — "tego nie pamiętam, przypomnij mi"
- [ ] Dekompozycja problemu planowania — myli z abdukcją/dedukcją
- [ ] Najbardziej ogólny unifikator (MGU) — konsekwentnie myli z redukcją ograniczeń CSP
- [ ] Unifikacja — jw.
- [ ] Schemat algorytmu POP bez zmiennych — "niestety nie pamiętam, były zbyt skomplikowane"

**wyk5**
- [ ] Klauzula — "nie pamiętam czym jest"
- [ ] Klauzula Hornowska — "nie pamiętam czym jest"
- [ ] Term — wielokrotne "popraw mnie jeśli się mylę"
- [ ] Predykat — jw.
- [ ] Formuła dobrze zbudowana (WFF) — błędna definicja (patrz pułapki niżej)
- [ ] **+** Sieci semantyczne — w recall w ogóle nie występuje (zerowa próba), a graf pokazuje jako nauczone
- [ ] **+** Relacje w sieciach semantycznych (has, has-part, is-a, instance) — jw., zero wzmianek
- [ ] **+** Relacje binarne i wyższych rzędów — jw., zero wzmianek

**wyk8**
- [ ] Reguła Bayesa — "niestety nie pamiętam"
- [ ] Naiwny klasyfikator bayesowski (NB) — jw.
- [ ] Algorytm uczenia NB — jw.
- [ ] Algorytm klasyfikacji NB — jw.
- [ ] Hipoteza MAP — jw.
- [ ] Wygładzanie Laplace'a — nazywa poprawnie, ale dodaje "nie pamiętam jak działa"

**lec9**
- [ ] **+** Mechanizm uwagi (attention) — bazowy koncept, nie tylko self-/multi-head: "nie pamiętam jak działa ten mechanizm uwagi"
- [ ] **+** Rekurencyjne sieci neuronowe (RNN) — "nie pamiętam jak działają... niewiele pamiętam" (osobno od LSTM, który już poprawnie jest `learned:0`)

**lec7**
- [ ] **+** Schematy grupowania hierarchicznego — zero wzmianek w recall, a graf pokazuje jako nauczone

**lec10**
- [ ] Wybór akcji ε-greedy — zgadł błędnie ("funkcja hedonistyczna")
- [ ] Funkcja wartości stanu — myli z funkcją nagrody
- [ ] Funkcja nagrody — jw.

**lec11**
- [ ] Wychowanie / dopasowanie modelu (alignment) — opisuje LoRA zamiast alignmentu (błędne przekonanie)

**lec12**
- [ ] Wyszukiwanie leksykalne (odwrócony indeks, BM25) — inverted index OK, ale "BM25 nie pamiętam"
- [ ] Modele interakcji zapytanie–dokument — parafraza nie oddaje różnicy representation- vs interaction-based

---

## Faza 1 — Attention → LLM → RAG (2–3 sesje)

Dlaczego ta kolejność: w grafie `Transformatory i multi-head attention` oraz `Mechanizm
self-attention` są zależnością dla BERT i GPT, więc luka w attention osłabia zrozumienie lec11/12,
mimo że to chronologicznie różne wykłady. Najwyższy zwrot z czasu w całym planie.

- [ ] Mechanizm uwagi (attention) — podstawa, patrz Faza 0
- [ ] Mechanizm self-attention
- [ ] Transformatory i multi-head attention
- [ ] Popraw: alignment/RLHF ≠ LoRA (lec11) — rób od razu po attention, na świeżo
- [ ] Dokończ: BM25 (lec12)
- [ ] Dokończ: modele interakcji zapytanie-dokument, representation- vs interaction-based (lec12)

## Faza 2 — Dwa wykłady osobno (2 sesje)

Dlaczego razem: najmniejsza rozbieżność pewność-siebie/realna wiedza w całym materiale, ale
samodzielne — nie blokują innych wykładów.

- [ ] Naiwny Bayes od zera: reguła Bayesa → niezależność cech → MAP → algorytm uczenia/klasyfikacji
      → problem zerowego prawdopodobieństwa **vs** niedomiar zmiennoprzecinkowy (rozdziel je —
      sam je pomyliłeś w recall, to dwa różne problemy) → wygładzanie Laplace'a (wyk8)
- [ ] Minimax + alfa-beta na kartce: narysuj drzewo gry 3-4 poziomy, ponumeruj węzły MAX/MIN,
      prześledź które gałęzie się nie liczą i dlaczego (wyk2)

## Faza 3 — CSP w jednym bloku (1–2 sesje)

Dlaczego: 7 z 43 konceptów tego wykładu są realnie niepewne (2 puste + 5 odhaczone błędnie w
Fazie 0) — to więcej niż surowy pasek "learned" sugeruje, bo `exam_unlikely` maskuje część z nich
na dashboardzie.

- [ ] Forward checking → spójność łukowa (AC-3) → MAC → spójność wyższego rzędu → globalne więzy
      (alldiff/atmost) → redukcja grafu do drzewa → kolejność MRV/degree/LCV heurystyk
- [ ] Zrób to na jednym przykładzie (kolorowanie mapy Australii) od początku do końca, nie osobno
      per pojęcie

## Faza 4 — Logika i sieci semantyczne od podstaw (1 sesja)

Dlaczego: jedyny wykład, gdzie recall dosłownie się urywa ("nie mam tej ścieżki") — potrzeba
jednego uporządkowanego przejścia, nie punktowych poprawek. Graf dodatkowo *błędnie* pokazuje
sieci semantyczne jako nauczone (Faza 0) — to nie potwierdzenie, że temat jest bezpieczny.

- [ ] Term → formuła atomowa → predykat → klauzula → klauzula Hornowska (z poprawką WFF: to
      poprawność składniowa, nie brak sprzeczności)
- [ ] Forward vs backward chaining
- [ ] Sieci semantyczne: relacje, dziedziczenie, siła ekspresji (n-arne relacje)

## Faza 5 — Sprzątanie rozproszonych luk (1 sesja)

Dlaczego razem: każde z osobna 15-20 min, ale rozsiane po 6 wykładach — jeden sprint efektywniej
niż przerywanie nimi innych faz.

- [ ] Q-learning (lec10) — **nie istnieje jako koncept w grafie ani w ekstrakcji źródłowej
      `SIiIW_10.json`** (materiał tam kończy się na p.29, TD learning). Sprawdź PDF strony ~15-29
      bezpośrednio albo uzupełnij z zewnętrznego źródła (Sutton & Barto)
- [ ] Bi-BFS (wyk1)
- [ ] Adam optimizer, mechanika (lec9)
- [ ] Rekurencyjne sieci neuronowe RNN (lec9) — patrz Faza 0, osobno od LSTM
- [ ] Grupowanie hierarchiczne (lec7) — patrz Faza 0
- [ ] Klątwa wymiarowości (lec7)
- [ ] Selekcja cech: chi-kwadrat, informacja wzajemna (wyk8)
- [ ] Koszt obliczeniowy faz treningu LLM — która faza najdroższa (lec11)
- [ ] LLM jako re-ranker vs BERT, koszt/zasadność (lec12)
- [ ] Różnica funkcja nagrody / funkcja wartości stanu (lec10) — patrz też Faza 0

## Faza 6 — Egzaminy próbne pod kątem taktyki (1 sesja)

- [ ] Rozwiąż exam1, exam2, exam3 na czas, bez notatek
- [ ] Każdą pomyłkę odnieś do konkretnego konceptu w grafie i odznacz jako nienauczony — to
      generuje twoją listę do ostatniego powtórzenia
- [ ] Stosuj taktyki z sekcji niżej podczas rozwiązywania, nie po fakcie

## Faza 7 — Weryfikacja metodą recall (dzień przed egzaminem)

- [ ] Powtórz recall (mówienie/pisanie z pamięci, bez notatek) dla wykładów 2, 3, 5, 8, 9, 10 —
      czyli tych z największymi pierwotnymi lukami. Sprawdzasz czy luki faktycznie się zamknęły,
      nie tylko czy "czujesz się pewniej"

---

## Taktyki rozwiązywania testu (przenoszą się na dowolną dziedzinę)

Stosuj w Fazie 6, nie tylko na samym egzaminie:

- [ ] **Kwantyfikator absolutny.** Szukaj słów "zawsze", "nigdy", "musi", "wyłącznie",
      "gwarantuje" — zwykle to one decydują o fałszu zdania. Zweryfikowany przykład: exam2 Q16h
      ("k-fold **gwarantuje** brak przeuczenia" — fałsz).
- [ ] **Fałszywi synonimowie.** Twój recall sam je pokazuje: "uniform cost" vs "najniższy koszt"
      (wyk1), "funkcja heurystyczna" vs "funkcja oceniająca" (wyk1/2), "podobieństwo" vs
      "odległość" (lec7), "forward" vs "backward chaining" (wyk5). Gdy łapiesz się na "brzmi
      podobnie, ale chyba nie to samo" — zrób tabelkę porównawczą, to ulubiony materiał na
      pytania różnicujące.
- [ ] **Pytania z banku.** exam2 i exam3 mają dosłownie identyczne Q18, Q19, Q20 (funkcja
      oceniająca w grach, typy heurystyk CSP, kompletność/optymalność przeszukiwania
      heurystycznego). Naucz się ich z uzasadnieniem, nie tylko odpowiedzią. Uwaga: exam1 to
      inny bank pytań (angielski) — ten wzorzec go nie dotyczy.
- [ ] **Odwrócona przyczynowość/zakres.** Sprawdzaj nie tylko "czy to prawda", ale czy strzałka
      zależności idzie w tę stronę, co napisano (przykład: exam2 Q7, gain ratio vs entropia —
      to dokładnie twoja własna pomyłka z PESEL-em w recall wyk6).
- [ ] **Instrukcja się zmienia.** Część poleceń to "wskaż jedną prawdziwą", część "zaznacz
      prawdziwe stwierdzenia" (możliwe że kilka). Czytaj polecenie za każdym razem osobno.

---

## Tabelka do zrobienia samodzielnie — trzy różne "drzewa"

Twój recall myli te trzy struktury ze sobą (wyk3/wyk6). Zrób tabelkę: drzewo przeszukiwania stanów
vs graf ograniczeń CSP vs drzewo decyzyjne — po jednej kolumnie na: co jest węzłem, co jest
krawędzią/decyzją, kiedy się zatrzymuje.
