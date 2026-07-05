# Plan nauki — diagnoza i strategia (SIiIW/AIKE, wykłady 1–12)

Metodologia: zestawiłem trzy niezależne źródła, żeby diagnoza nie opierała się tylko na jednym
sygnale:

1. **`recall/Lecture 1-12.md`** — Twoje transkrypty odtwarzania wiedzy z pamięci (najmocniejszy
   sygnał: pokazują, co realnie potrafisz wyjaśnić *bez* notatek, łącznie z momentami wahania).
2. **`concepts/deduplicated.json`** — 383 skategoryzowane koncepty z flagami `learned` i
   `exam_unlikely`.
3. **`exams/exam1-3.md`** — 3 zestawy pytań (60 pytań), żeby sprawdzić, co faktycznie bywa pytane.

Kluczowe odkrycie metodologiczne: **flagi `learned` w wielu miejscach są nieaktualne względem
tego, co pokazuje recall** — najpewniej dlatego, że zaznaczałeś je wcześniej (po przeczytaniu), a
recall robiłeś później, gdy część wiedzy już się ulotniła (naturalna krzywa zapominania). To
znaczy, że pasek postępu w `graph.html` jest w tej chwili **zbyt optymistyczny** dla kilku
wykładów — patrz sekcja 4.

---

## 1. Mocne strony

| Obszar | Dowód |
|---|---|
| **Przeszukiwanie nieinformowane/informowane** (wyk1) | Poprawnie i płynnie tłumaczysz DFS, BFS, UCS, A* (f=g+h), współczynnik rozgałęzienia, różnicę drzewo/graf — bez wahania. |
| **Sieci neuronowe — mechanika MLP** (lec9) | Cały pipeline: perceptron → suma ważona → aktywacja → propagacja w przód → funkcja straty → spadek gradientu → propagacja wsteczna → zanikające/eksplodujące gradienty. Też dobra intuicja CNN (filtr/kernel → mapy cech → pooling). |
| **Przeuczenie i podział danych** (wyk6) | Poprawnie łączysz przeuczenie z rozjazdem krzywych train/val, rozumiesz *po co* jest zbiór walidacyjny (a nie tylko że istnieje). |
| **Planowanie częściowego porządku – szkielet pojęciowy** (wyk4) | Zagrożenia, powiązania przyczynowe, promotion/demotion, otwarte warunki — logika mechanizmu trzyma się kupy. |
| **Agenci LLM / RAG w praktyce** (lec12) | Pętla agenta, function calling, pamięć krótko/długoterminowa, chunking, różnica między rewriting a regeneracją — tłumaczysz to jak ktoś, kto **używał** takich systemów, nie tylko czytał o nich. |
| **Kalibracja niepewności** | To jest najcenniejsza umiejętność w całym materiale: prawie zawsze trafnie odróżniasz „to wiem” od „zgaduję” (np. samokorekta uczenie nadzorowane/nienadzorowane w wyk6, wątpliwość co do quiescence w wyk2). Dzięki temu ta diagnoza w ogóle była możliwa — recall bez konfabulacji to rzadkość. |

---

## 2. Słabe strony — 4 warstwy

### Warstwa A — Krytyczne luki (wysoko testowane + realnie niezrozumiane)

| Wykład | Temat | Dowód z recall | Gdzie testowane |
|---|---|---|---|
| wyk2 | **Obcinanie alfa-beta + struktura Minimax** | Wprost: *„Nie rozumiem jak to dokładnie działało”*, nie pamiętasz układu węzłów MAX/MIN w drzewie | exam1 Q3, Q7; exam3 Q3 |
| wyk8 | **Reguła Bayesa / Naiwny Bayes** | Wprost: *„niestety nie pamiętam na czym ona polega”* — dotyczy reguły Bayesa, algorytmu uczenia NB, MAP | exam2 Q6; exam3 Q6 |
| lec9 | **Attention: self-attention, multi-head, Transformery** | Wprost: *„nie pamiętam jak działa ten mechanizm uwagi ani self, ani multihead”* | pośrednio wszędzie tam, gdzie pyta o BERT/GPT/LLM (blokuje zrozumienie wyk11–12) |
| wyk3 | **CSP: forward checking, spójność łukowa/AC-3 vs MAC, spójność wyższego rzędu, redukcja grafu do drzewa** | Wprost: *„sprawdzanie w przód nie pamiętam co to było”*, *„spójność łukowa (...) nie pamiętam dokładnie o co tam chodziło”* — a to jest **dwukrotnie więcej luk niż pokazuje sam graf** (patrz warstwa D) | exam1 Q6, Q20; exam2 Q2, Q19; exam3 Q2, Q19 |
| lec10 | **Q-learning** | Nie występuje w ogóle w recall (materiał urywa się na TD learning) **ani w grafie konceptów** — patrz warstwa C | exam3 Q10 (szczegółowe pytanie, 4 warianty) |

### Warstwa B — Powracające błędne przekonania (nie luki — *pomyłki*, groźniejsze bo dają fałszywą pewność)

| Wykład | Błędne przekonanie | Jak jest naprawdę |
|---|---|---|
| wyk5 | „Formuła dobrze zbudowana (WFF)” = formuła bez sprzeczności | WFF to poprawność **składniowa** (zgodność z gramatyką logiki), nie brak sprzeczności — `p ∧ ¬p` jest dobrze zbudowaną formułą, tylko zawsze fałszywą |
| lec11 | Alignment/RLHF = dodanie zamrożonej macierzy wag (czyli opis LoRA) | Alignment/RLHF **dostraja/wykorzystuje wagi modelu** (i modelu nagrody) — to, co opisałeś, to technika parameter-efficient fine-tuning (LoRA), inny mechanizm |
| wyk6 | „Dychotomia” w ID3 = podział zawsze na dwie równe części | ID3 dzieli węzeł na tyle gałęzi, ile wartości ma atrybut (niekoniecznie 2, niekoniecznie równo) |
| wyk8 | Problem zerowego prawdopodobieństwa rozwiązany logarytmami | Logarytmy rozwiązują **niedomiar zmiennoprzecinkowy**; zerowe prawdopodobieństwo rozwiązuje **wygładzanie Laplace'a** — to dwa różne problemy, które sam sobie w transkrypcie pomieszałeś, a potem częściowo rozplątałeś |
| wyk3/wyk4 | „Język ograniczeń” CSP kojarzony ze STRIPS/PDDL | STRIPS/PDDL to język reprezentacji **planowania**, nie CSP — to osobne wykłady i osobne formalizmy |
| wyk3/wyk6 | Mylenie ze sobą trzech różnych „drzew”: drzewo przeszukiwania stanów, graf ograniczeń CSP, drzewo decyzyjne | To trzy różne struktury z różnym przeznaczeniem — warto zrobić sobie jawną tabelkę porównawczą |
| lec10 | Funkcja nagrody vs funkcja wartości stanu — nierozróżnialne | Nagroda = natychmiastowy sygnał za krok; wartość stanu = **oczekiwana suma przyszłych nagród** z tego stanu. Sam o to prosisz wprost w transkrypcie. |

### Warstwa C — Ciche luki (nieobecne w recall w ogóle → traktuj jako nowy materiał, nie powtórkę)

Te tematy **nie pojawiły się nawet jako „nie pamiętam”** w Twoich transkryptach — czyli recall
ich nie dotknął, a mimo to są w przykładowych egzaminach:

- **Wnioskowanie w przód/wstecz (Forward/Backward Chaining)** — wyk5, exam2 Q5
- **Sieci semantyczne jako reprezentacja wiedzy** (siła ekspresji, relacje n-arne) — wyk5, exam3 Q5
- **Grupowanie hierarchiczne + klątwa wymiarowości** — lec7 (nie wspomniane ani słowem)
- **Selekcja cech: chi-kwadrat, informacja wzajemna** — wyk8, exam1 Q11
- **Dwukierunkowe BFS (Bi-BFS)** — wyk1, exam1 Q1
- **Adam optimizer (mechanika)** — lec9, exam1 Q2 **i** exam3 Q9 (dwa razy!)
- **Koszt obliczeniowy faz treningu LLM** (który etap najdroższy) — lec11, exam3 Q12
- **LLM jako re-ranker vs BERT (koszt/zasadność)** — lec12, exam3 Q11

### Warstwa D — Stan śledzenia postępu jest nieaktualny (meta-obserwacja)

Poniższe koncepty są odznaczone jako `learned: 1` w `deduplicated.json`, ale Twój własny recall
im wprost zaprzecza. To nie krytyka narzędzia — to naturalny efekt tego, że recall zrobiłeś
później niż zaznaczanie „nauczone”. Ale **dopóki tego nie odświeżysz, pasek postępu będzie
kłamał** i zafałszuje priorytety.

| Wykład | Koncept oznaczony `learned:1` | Cytat z recall pokazujący lukę |
|---|---|---|
| wyk1 | Heurystyki akceptowalne a optymalność | „nie pamiętam czym była heurystyka akceptowalna dokładnie, przypomnij mi” |
| wyk1 | Typy środowisk agenta | „epizodyczność tego do końca nie pamiętam”, „dyskretność nie pamiętam czym było” |
| wyk1 | Lokalne przeszukiwanie | „nie pamiętam, przypomnij mi proszę” |
| wyk1 | Typy problemów (jedno-/wielostanowe) | „wiele stanów, kurczę, nie pamiętam” |
| wyk3 | Spójność łukowa (arc consistency) | „nie pamiętam dokładnie o co tam chodziło” |
| wyk3 | MAC (Maintaining Arc Consistency) | „nie pamiętam też dokładnie o co tam chodziło” |
| wyk3 | Sprawdzanie w przód (forward checking) | „nie pamiętam co to było” (dosłownie nie kojarzy nazwy) |
| wyk3 | Spójność wyższego rzędu | „tego nie pamiętam” |
| wyk3 | Redukcja grafu do postaci drzewa | „niestety nie do końca pamiętam” |
| wyk4 | Paradygmat least commitment | „tego nie pamiętam, przypomnij mi” |
| wyk4 | Dekompozycja problemu planowania | myli z abdukcją/dedukcją, sam nie jest pewien czy to divide&conquer |
| wyk4 | Najbardziej ogólny unifikator (MGU) / Unifikacja | „popraw mnie jeśli się mylę”, konsekwentnie miesza z redukcją ograniczeń CSP |
| wyk4 | Schemat algorytmu POP (bez zmiennych) | „niestety nie pamiętam, były zbyt skomplikowane” |
| wyk5 | Klauzula / Klauzula Hornowska | „nie pamiętam czym jest” (obie) |
| wyk5 | Term, Predykat, Formuła dobrze zbudowana | wielokrotne „popraw mnie jeśli się mylę” + błędna definicja WFF |
| wyk8 | Reguła Bayesa, Naiwny klasyfikator bayesowski, Algorytm uczenia/klasyfikacji NB, Hipoteza MAP | „niestety nie pamiętam” (dosłownie każdy z tych) |
| wyk8 | Wygładzanie Laplace'a | nazywa poprawnie na końcu, ale dodaje „nie pamiętam jak działa” |
| lec10 | Wybór akcji ε-greedy | zgaduje błędnie („funkcja hedonistyczna”), sam zaznacza niepewność |
| lec10 | Funkcja wartości stanu / Funkcja nagrody | wprost prosi o rozróżnienie, bo miesza te dwa pojęcia |
| lec11 | Wychowanie/dopasowanie modelu (alignment) | opisuje mechanikę LoRA zamiast alignmentu (błędne przekonanie, patrz warstwa B) |
| lec12 | Wyszukiwanie leksykalne (BM25) | inverted index — OK, ale BM25 „nie pamiętam” |
| lec12 | Modele interakcji zapytanie–dokument | parafraza nie oddaje sedna (representation- vs interaction-based) |

**Rekomendacja:** zanim zaczniesz fazę 1 planu (sekcja 5), otwórz `graph.html`
(`python concepts/serve_graph.py`) i odznacz powyższe 20 pozycji jako nienauczone. Mogę to też
zrobić od razu w `deduplicated.json`, jeśli wolisz — powiedz słowo.

---

## 3. Wzorce w pytaniach egzaminacyjnych (przenoszą się na dowolną dziedzinę)

Poprosiłeś, żeby założyć, że pytania w tym stylu mogą dotyczyć dowolnej dziedziny — więc oddzielam
**wzorce formy pytań** od treści AI:

1. **Pułapka kwantyfikatora absolutnego.** Zdanie brzmi w 90% poprawnie, ale zawiera „zawsze”,
   „nigdy”, „musi”, „wyłącznie”, „gwarantuje” — i to ono decyduje o fałszu. Przykład z Twoich
   materiałów: exam1 Q20b („heurystyka **zawsze** znajdzie optymalne rozwiązanie”). Zanim uznasz
   odpowiedź za prawdziwą, znajdź w niej słowo absolutne i sprawdź je osobno.
2. **Pary „brzmi jak synonim, ale nie jest”.** Twój recall sam to pokazuje wielokrotnie: „uniform
   cost” vs „najniższy koszt” (wyk1), „funkcja heurystyczna” vs „funkcja oceniająca” (wyk2),
   „podobieństwo” vs „odległość” (lec7), „forward” vs „backward chaining” (wyk5). Gdy w trakcie
   nauki łapiesz się na „to brzmi podobnie, ale chyba nie to samo” — to jest sygnał, żeby zrobić
   jawną tabelkę porównawczą, bo dokładnie takie pary są ulubionym materiałem na rozróżniające
   pytania testowe.
3. **Pytania-recykling.** Q18, Q19 i Q20 są **dosłownie identyczne** między exam2 i exam3 (funkcja
   oceniająca w grach, typy heurystyk CSP, kompletność/optymalność przeszukiwania
   heurystycznego). To silny sygnał, że to pytania z „banku” powtarzane między wariantami —
   potraktuj je jako niemal pewny materiał i naucz się ich na pamięć razem z poprawnym
   uzasadnieniem, nie tylko odpowiedzią.
4. **Odwrócona przyczynowość/zakres.** Część dystraktorów bierze prawdziwy mechanizm i podmienia
   kierunek zależności lub zawęża/rozszerza zakres (np. exam2 Q7 o gain ratio vs entropia). Czytaj
   nie tylko „czy to prawda”, ale „czy strzałka przyczynowości idzie w tę stronę, co napisano”.
5. **Instrukcja pytania się zmienia.** Część poleceń to „wskaż jedną prawdziwą”, część to
   „zaznacz prawdziwe stwierdzenia” (może być kilka). Czytaj polecenie za każdym razem osobno —
   to nie jest formalność.

---

## 4. Zależności między wykładami — dlaczego kolejność w planie nie jest chronologiczna

Graf konceptów pokazuje, że `Mechanizm uwagi (attention)` jest zależnością dla `Architektura i
pre-trening BERT` oraz `GPT`, a `self-attention`/`multi-head attention` prowadzą wprost do tych
samych węzłów. Innymi słowy: **luka w attention (lec9) osłabia zrozumienie LLM (lec11) i
re-rankingu w RAG (lec12)**, mimo że chronologicznie to różne wykłady. Dlatego w planie niżej
naprawa attention idzie przed dogrywką lec11/lec12, a nie w kolejności numerów wykładów.

---

## 5. Plan nauki fazowy

### Faza 0 — Audyt checkboxów (~30–45 min, zrób jako pierwsze)
Odśwież flagi `learned` wg tabeli w warstwie D (sekcja 2). **Powód:** każda kolejna faza
priorytetyzuje na podstawie stanu grafu — jeśli graf kłamie, priorytety też będą błędne.

### Faza 1 — Dźwignia: Attention → LLM → RAG (2–3 sesje)
1. `Mechanizm uwagi (attention)` → `Mechanizm self-attention` → `Transformatory i multi-head
   attention` (lec9)
2. Od razu potem, na świeżo: popraw błędne przekonanie alignment=LoRA (lec11) i dokończ BM25 +
   modele interakcji zapytanie-dokument (lec12)

**Powód kolejności:** to jeden ciąg zależności (patrz sekcja 4) — naprawiasz jedną rzecz u
podstawy, a efekt „odblokowania” obejmuje dwa późniejsze wykłady naraz. Najwyższy zwrot z czasu
w całym planie.

### Faza 2 — Dwa „wybuchowe” wykłady, osobno (2 sesje)
1. **Naiwny Bayes od zera**: reguła Bayesa → założenie niezależności → MAP → algorytm
   uczenia/klasyfikacji → problem zerowego prawdopodobieństwa vs niedomiar zmiennoprzecinkowy
   (rozdziel te dwa!) → wygładzanie Laplace'a. (wyk8)
2. **Minimax + alfa-beta na kartce**: narysuj ręcznie drzewo gry 3-4 poziomy, ponumeruj węzły
   MAX/MIN, przepisz wartości i prześledź, które gałęzie realnie się nie liczą i dlaczego. (wyk2)

**Powód:** to wykłady o **najmniejszej rozbieżności między pewnością siebie a realną wiedzą**
(łatwo o nich zapomnieć, bo obok są mocniejsze tematy), a jednocześnie samodzielne — nie
blokują innych wykładów, więc można je odhaczyć niezależnie od reszty planu.

### Faza 3 — CSP w jednym bloku (1–2 sesje)
Forward checking → spójność łukowa (AC-3) → MAC → spójność wyższego rzędu → globalne więzy
(alldiff/atmost) → redukcja grafu ograniczeń do drzewa → kolejność stosowania heurystyk
MRV/degree/LCV. Zrób to na **jednym** przykładzie (np. kolorowanie mapy Australii) od początku do
końca, zamiast osobno dla każdego pojęcia.

**Powód:** realna luka jest tu 4× większa niż sugeruje sam graf (5 pojęć „nienauczonych” vs. ~9
faktycznie niepewnych po audycie w warstwie D) — to wykład, który wygląda na bardziej opanowany w
dashboardzie niż jest naprawdę.

### Faza 4 — Logika i sieci semantyczne od podstaw (1 sesja)
Term → formuła atomowa → predykat → klauzula → klauzula Hornowska (z poprawką WFF) → forward vs
backward chaining → sieci semantyczne (relacje, dziedziczenie, siła ekspresji).

**Powód:** to jedyny wykład, gdzie sam otwierasz recall zdaniem „nie mam tej ścieżki” — potrzebuje
jednego uporządkowanego przejścia od słownictwa w górę, a nie punktowych poprawek.

### Faza 5 — Sprzątanie rozproszonych luk (1 sesja)
Q-learning (lec10 — **sprawdź źródłowy PDF, bo tego pojęcia nie ma nawet w grafie konceptów**,
strony ok. 15–29, ewentualnie uzupełnij z zewnętrznego źródła typu Sutton & Barto) • Bi-BFS (wyk1)
• Adam optimizer (lec9) • grupowanie hierarchiczne + klątwa wymiarowości (lec7) • selekcja cech
chi²/MI (wyk8) • koszt faz treningu LLM (lec11) • LLM jako re-ranker (lec12) • różnica
nagroda/wartość stanu (lec10).

**Powód:** każde z osobna to 15–20 minut, ale rozsiane po 6 wykładach — efektywniej zrobić jeden
sprint z linkami wprost do stron PDF (kliknij koncept w `graph.html` → „otwórz źródło”), niż
przerywać nimi inne fazy.

### Faza 6 — Egzaminy próbne pod kątem taktyki (1 sesja)
Rozwiąż wszystkie 3 zestawy na czas, bez notatek. Zwróć szczególną uwagę na wzorce z sekcji 3
(kwantyfikatory absolutne, pary-pułapki, pytania 18–20). Każdą pomyłkę odnieś do konkretnego
konceptu w grafie i odznacz go jako nienauczony — to naturalnie wygeneruje Twoją własną listę do
ostatniego powtórzenia.

### Faza 7 — Weryfikacja metodą recall (dzień przed egzaminem)
Powtórz dokładnie tę metodę, którą już stosujesz (mówienie/pisanie z pamięci, bez notatek) dla
wykładów 2, 3, 5, 8, 9, 10 — czyli tych z największymi pierwotnymi lukami. To zamyka pętlę:
sprawdzasz, czy luki faktycznie się zamknęły, a nie tylko że „czujesz się pewniej”.

---

## 6. Skondensowana checklista koncepty→wykład

Legenda: `[BRAK]` = graf pokazuje `learned:0`; `[FLAGA]` = graf pokazuje `learned:1`, ale recall
przeczy (patrz warstwa D); `[CICHE]` = nieobecne w recall, złap jako nowy materiał;
`[BŁĄD]` = błędne przekonanie do skorygowania, nie tylko luka.

**wyk1 — Przeszukiwanie:** [BRAK] Problemy przeszukiwania niepoinformowanego (cykle/powroty) • [FLAGA] Heurystyki akceptowalne a optymalność • [FLAGA] Typy środowisk agenta (epizodyczność, dyskretność) • [FLAGA] Lokalne przeszukiwanie • [FLAGA] Typy problemów (wielostanowe) • [CICHE] Dwukierunkowe BFS

**wyk2 — Gry logiczne:** [BRAK] Algorytm Minimax • [BRAK] Obcinanie alfa-beta • [BRAK] Węzły MAX/MIN w drzewie Minimax • [BRAK] Problem horyzontu • [BRAK] Stabilne pozycje / quiescence

**wyk3 — CSP:** [BRAK] Globalne więzy (alldiff, atmost) • [BRAK] Podział metod rozwiązywania CSP • [FLAGA] Sprawdzanie w przód (forward checking) • [FLAGA] Spójność łukowa (AC-3) • [FLAGA] MAC • [FLAGA] Spójność wyższego rzędu • [FLAGA] Redukcja grafu do drzewa • [BŁĄD] Język ograniczeń ≠ STRIPS/PDDL

**wyk4 — Planowanie:** [BRAK] Heurystyki planowania (delete relaxation, landmarks) • [BRAK] POP z obsługą zmiennych • [BRAK] Test występowania (occurs check) • [BRAK] Unifikacja struktur danych • [FLAGA] Paradygmat least commitment • [FLAGA] Unifikacja / MGU • [FLAGA] Schemat algorytmu POP • [FLAGA] Dekompozycja problemu planowania

**wyk5 — Wnioskowanie:** [FLAGA] Klauzula / Klauzula Hornowska • [FLAGA] Term, Predykat • [BŁĄD] Formuła dobrze zbudowana (WFF) • [CICHE] Forward Chaining • [CICHE] Backward Chaining • [CICHE] Sieci semantyczne (dziedziczenie, relacje pierwszego rzędu) • [BRAK] Reprezentacja faktów jako predykatów

**wyk6 — UM i drzewa:** [BRAK] Kluczowe elementy uczenia drzew (dobór atrybutu/zatrzymanie/obcinanie) • [BRAK] Przycinanie drzew decyzyjnych • [BŁĄD] „Dychotomia” w ID3 • drobne doszlifowanie: C4.5 vs ID3 (różnice)

**lec7 — UM nienadzorowane:** [CICHE] Hierarchiczne grupowanie aglomeracyjne • [CICHE] Klątwa wymiarowości • [BRAK] Ważone najbliższe sąsiedztwo • doszlifować: mechanika k-Means (inicjalizacja centroidów, dlaczego wynik bywa niestabilny)

**wyk8 — Klasyfikacja tekstu / Naiwny Bayes:** [FLAGA] Reguła Bayesa • [FLAGA] Naiwny klasyfikator bayesowski • [FLAGA] Algorytm uczenia/klasyfikacji NB • [FLAGA] Hipoteza MAP • [BŁĄD] zero-prawdopodobieństwo vs niedomiar zmiennoprzecinkowy • [FLAGA] Wygładzanie Laplace'a • [CICHE] Selekcja cech (chi-kwadrat, informacja wzajemna) • [BRAK] Modele n-gramowe

**lec9 — Sieci neuronowe:** [BRAK] Mechanizm self-attention • [BRAK] Transformatory i multi-head attention • [BRAK] Sieci LSTM • [BRAK] Techniki regularyzacji • [CICHE] Adam optimizer

**lec10 — RL:** [CICHE]/brak w grafie **Q-learning** • [FLAGA] Wybór akcji ε-greedy • [FLAGA] Funkcja wartości stanu vs Funkcja nagrody (rozróżnienie) • [FLAGA] Uczenie różnic czasowych (TD) — dokończ, bo materiał się urywa

**lec11 — LLM:** [BŁĄD] Alignment/RLHF ≠ LoRA • [BRAK] Trening wstępny (pre-training) — dogłębnie • [BRAK] Adaptacja do domeny/języka • [CICHE] Koszt obliczeniowy faz treningu (który najdroższy)

**lec12 — RAG / semantic retrieval:** [FLAGA] BM25 (połowa konceptu „wyszukiwanie leksykalne” — inverted index OK, BM25 nie) • [FLAGA] Modele interakcji zapytanie–dokument • [CICHE] LLM jako re-ranker (koszt vs BERT)

---

## 7. Priorytetowa „top 10” lista na start

Jeśli masz czas tylko na jedną sesję zanim zrobisz cokolwiek innego z tego planu, w tej kolejności:

1. Attention / self-attention / multi-head (lec9)
2. Reguła Bayesa + Naiwny Bayes od zera (wyk8)
3. Minimax + alfa-beta na kartce, ręcznie (wyk2)
4. Forward checking + spójność łukowa AC-3 vs MAC (wyk3)
5. Forward/Backward Chaining (wyk5)
6. Q-learning — sprawdź PDF źródłowy, bo brakuje go w grafie (lec10)
7. Rozróżnienie: funkcja nagrody vs funkcja wartości stanu (lec10)
8. Poprawka: alignment/RLHF ≠ LoRA (lec11)
9. Sieci semantyczne (wyk5)
10. Bi-BFS + Adam optimizer — para „zaskakujących” pytań z realnych egzaminów mimo niskiego priorytetu w grafie (wyk1, lec9)
