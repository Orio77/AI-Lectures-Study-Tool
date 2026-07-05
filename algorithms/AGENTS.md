# AGENTS.md — Kontrakt dla agentów implementujących tematy AIKE/SIiIW

Przeczytaj ten plik **w całości** zanim zaczniesz pisać kod.

Ten projekt jest forkiem silnika animacji z `rozproszone-systemy/algorithms` —
sam silnik (`src/sim/*`) jest domenowo neutralny, tylko treść tematów jest
tu inna (algorytmy AI zamiast systemów rozproszonych).

---

## Co tu robimy

Ten projekt to zestaw interaktywnych animacji/symulacji algorytmów z kursu AI
(SIiIW wyk1–8, AIKE lec7/9–12). Każdy temat to jeden samodzielny moduł React
w `src/topics/`. Uruchamiasz: `npm run dev` w katalogu `algorithms/` →
`http://localhost:5173`.

---

## Twój zakres pracy

Dostajesz **jeden temat** (np. `02-minimax-alfa-beta`).
Twoja robota:
1. Skopiować `src/topics/_template/` do `src/topics/NN-twoj-slug/`.
2. Zaimplementować `scenarios` — kroki animacji + render SVG.
3. Napisać `theory` — tekst wyjaśniający temat po polsku.
4. **NICZEGO nie ruszać** poza `src/topics/NN-twoj-slug/`.

Jeśli potrzebujesz nowego prymitywu wizualnego (np. węzeł drzewa gry z etykietą
MAX/MIN, komórka macierzy uwagi, komórka Q-table) — dodaj go do
`src/sim/primitives/` jako nowy plik, nie zmieniaj istniejących prymitywów.

Temat jest auto-wykrywany przez `src/topics/registry.ts` — **nie musisz go
rejestrować**.

---

## Struktura pliku tematu

```
src/topics/NN-twoj-slug/index.tsx   ← Twój jedyny plik (+ ew. nowe prymitywy)
```

Plik eksportuje `export default module` gdzie `module: TopicModule`.

### Typy (z `src/sim/types.ts`)

```ts
interface TopicModule {
  meta: {
    id: string;        // np. '02' — numer wykładu/lekcji z nazwy pliku źródłowego
    slug: string;       // musi pasować do nazwy katalogu, np. '02-minimax-alfa-beta'
    title: string;      // po polsku, np. 'Minimax i obcinanie alfa-beta'
    category: Category;
    summary: string;    // 1–2 zdania, widoczne na stronie głównej
  };
  theory: React.ReactNode;     // statyczny panel „Teoria" (JSX + Tex)
  scenarios: Scenario<S>[];    // 1 lub więcej wariantów animacji
}

type Category =
  | 'przeszukiwanie-gry'        // wyk1-2: przeszukiwanie stanów, gry (minimax/alfa-beta)
  | 'csp-logika-planowanie'     // wyk3-5: CSP, logika, wnioskowanie, planowanie
  | 'uczenie-klasyczne'         // wyk6, wyk8, lec7: drzewa decyzyjne, Bayes, klastrowanie
  | 'sieci-neuronowe-uwaga'     // lec9: MLP/CNN, Adam, attention/self-attention
  | 'rl-llm-rag';               // lec10-12: Q-learning/TD, LLM, RAG

interface Scenario<S> {
  id: string;
  title: string;
  description?: string;
  build: () => Step<S>[];
  render: (state: S, prev: S | undefined) => React.ReactNode;
}

interface Step<S> {
  state: S;         // pełny snapshot sceny (plain object)
  narration: string; // po polsku — CO się dzieje i DLACZEGO
  caption?: string;  // krótka etykieta na osi kroków
}
```

---

## Kluczowe zasady

### 1. Stan = pełny snapshot
Każdy `Step.state` opisuje **całą scenę w danym momencie** — wszystkie widoczne
elementy. Funkcja `render(state)` jest **czysta**: ten sam stan → ten sam obraz.

```ts
// DOBRZE — state zawiera wszystko co render potrzebuje
{ tree: {...}, currentNode: 'B', prunedNodes: ['D','E'], alpha: 3, beta: 5 }

// ŹLE — state to tylko zmiana delty (render nie wie co było wcześniej)
{ changedNode: 'B', newAlpha: 3 }
```

### 2. Narracja po polsku, co I dlaczego
Każdy krok musi mieć narrację która wyjaśnia:
- **Co** się dzieje (fakty wizualne)
- **Dlaczego** (mechanizm, dlaczego algorytm tak robi, co z tego wynika)

```ts
// ŹLE — tylko fakt
narration: 'Gałąź D zostaje obcięta.'

// DOBRZE — fakt + mechanizm
narration: 'Gałąź D zostaje obcięta (beta=3 ≤ alpha=5). MIN w tym węźle nie ' +
  'może dać wyniku lepszego niż 3, a MAX już ma gwarantowane 5 gdzie indziej ' +
  '— dalsze przeszukiwanie tej gałęzi nie zmieni ostatecznej decyzji.'
```

### 3. Animacja przez Framer Motion
- Używaj `motion.circle`, `motion.rect`, `motion.line` do płynnych przejść
  między stanami
- Używaj `AnimatePresence` gdy elementy **pojawiają się / znikają**
- Framer Motion automatycznie interpoluje zmiany w `animate={{ ... }}`
  między krokami

---

## Dostępne prymitywy SVG (odziedziczone z silnika RSI)

Importuj z `../../sim/primitives/...`. Część z nich (`ProcessNode`, `GridNode`/
`GridLink`, `StateBadge`, `Legend`, `Tex`) jest wystarczająco generyczna, żeby
reużyć bez zmian. Część (`MessageArrow`, `Lifeline`, `ClockBadge`) była pisana
pod komunikację/zegary rozproszone — użyj ich tylko jeśli pasują 1:1 (np.
`MessageArrow` do strzałek ogólnie), w przeciwnym razie **napisz nowy
prymityw** zamiast naginać stary.

### ProcessNode — węzeł ogólny (stan/proces/węzeł drzewa)

```tsx
import { ProcessNode } from '../../sim/primitives/ProcessNode';

<ProcessNode x={200} y={200} label="A*" status="active" sublabel="g=3,h=2" r={28} />
// status: 'idle' | 'active' | 'waiting' | 'coordinator' | 'failed' | 'elected' | 'blocked'
// przydatne np. do węzłów drzewa przeszukiwania, stanów CSP, węzłów grafu
```

### GridNode / GridLink — siatki, grafy, drzewa

```tsx
import { GridNode } from '../../sim/primitives/GridNode';
import { GridLink } from '../../sim/primitives/GridLink';

<GridLink x1={100} y1={200} x2={200} y2={200} active={state.edgeActive} />
<GridNode x={200} y={200} id="WA" status="active" data="czerwony" />
// przydatne do: grafu ograniczeń CSP (np. kolorowanie mapy Australii),
// siatki Q-learning (grid world), drzewa gry
```

### StateBadge — etykieta stanu

```tsx
import { StateBadge } from '../../sim/primitives/StateBadge';

<StateBadge x={200} y={200} label="MAX" variant="info" width={60} />
// przydatne np. do etykietowania węzłów MAX/MIN w drzewie gry
```

### Legend — legenda

```tsx
import { Legend } from '../../sim/primitives/Legend';

<Legend x={10} y={10} items={[
  { color: '#3b82f6', label: 'Aktywny',  shape: 'circle' },
  { color: '#ef4444', label: 'Obcięty',  shape: 'circle' },
]} />
```

### Tex — formuły LaTeX (KaTeX)

```tsx
import { Tex } from '../../sim/Tex';

<p>Wartość stanu: <Tex math="V(s) = \mathbb{E}\left[\sum_{t} \gamma^t r_t \mid s_0 = s\right]" /></p>
<Tex math="\alpha \leftarrow \max(\alpha, v)" block />
```

### MessageArrow / Lifeline / ClockBadge — z domeny źródłowej (RSI)

Zostały skopiowane bo silnik ich potrzebuje do kompilacji, ale są napisane pod
komunikację rozproszoną (wiadomości, oś czasu, zegary logiczne). Użyj tylko
jeśli naprawdę pasują (np. `MessageArrow` jako ogólna strzałka). W większości
tematów AI **będziesz potrzebować nowych prymitywów** — patrz niżej.

---

## Prymitywy do dopisania (nie istnieją jeszcze — zrób gdy potrzebne)

Zanim zaczniesz nowy temat, sprawdź czy potrzebny prymityw już istnieje w
`src/sim/primitives/`. Jeśli nie, dopisz go tam (mały, skupiony komponent SVG,
sam plik `.tsx`, wzorowany na istniejących). Prawdopodobnie potrzebne:

- **GameTreeNode** — węzeł drzewa gry z etykietą MAX/MIN, wartością, stanem
  „obcięty" (do minimax/alfa-beta)
- **MatrixCell / AttentionGrid** — komórka macierzy z gradientem koloru wg
  wagi (do attention/self-attention heatmap)
- **QTableCell** — komórka siatki z wartością Q i strzałką najlepszej akcji
  (do Q-learning/grid world)
- **ProbabilityBar** — pozioma belka z wartością prawdopodobieństwa (do
  Naive Bayes/MAP)
- **Dendrogram / TreeEdge** — do hierarchicznego grupowania

Dodawaj tylko wtedy, gdy dany temat faktycznie tego potrzebuje — nie twórz
prymitywów na zapas.

---

## Canvas SVG

Stage.tsx dostarcza `<svg viewBox="0 0 700 460">` — **700 px szerokości,
460 px wysokości**. Twoja funkcja `render()` zwraca dzieci SVG.

---

## Jak czytać materiał źródłowy

W przeciwieństwie do projektu RSI (który miał jeden PDF skryptu), materiał
źródłowy dla tego kursu jest rozproszony:

- **`../concepts/deduplicated.json`** — 383 skategoryzowane koncepty z flagami
  `learned`/`exam_unlikely`, pogrupowane per wykład (`wyk1`...`wyk8`,
  `lec7`, `lec9`...`lec12`). Znajdziesz tu dokładne nazwy pojęć i ich
  definicje.
- **`../concepts/*.json`** (np. `SIiIW_wyk2.json`, `AIKE_lec11.json`) —
  surowa ekstrakcja z PDF-ów per wykład, ze stronami źródłowymi.
- **`../recall/Lecture 1-12.md`** — transkrypty recall użytkownika; pokazują
  DOKŁADNIE które sformułowania/mylące pojęcia sprawiają problem — dobre
  źródło na to, co podkreślić w animacji.
- **`../exams/exam1-3.md`** — przykładowe pytania egzaminacyjne; sprawdź czy
  Twój temat tam występuje, żeby wiedzieć na czym się skupić.
- **`../study_plan.md`** i **`../action_plan.md`** — diagnoza i priorytety;
  tu jest uzasadnienie KTÓRE tematy są krytyczne i DLACZEGO (błędne
  przekonania do skorygowania w animacji, nie tylko luki).

Jeśli Twój temat koryguje konkretne błędne przekonanie (np. „alignment ≠
LoRA", „nagroda ≠ wartość stanu", „WFF to poprawność składniowa, nie brak
sprzeczności") — narracja animacji powinna to explicite zaadresować, nie
tylko wyjaśnić poprawną wersję.

---

## Checklista przed zakończeniem

- [ ] `npm run dev` — temat pojawia się na stronie głównej pod właściwą
      kategorią
- [ ] Każdy scenariusz ma ≥ 4 kroków
- [ ] Każdy krok ma narrację po polsku (co + dlaczego, nie samo co)
- [ ] Jeśli temat koryguje błędne przekonanie z `study_plan.md`/
      `action_plan.md` — narracja to jawnie nazywa
- [ ] Animacja play/pauza/krok działa poprawnie
- [ ] `tsc --noEmit` (uruchom w katalogu `algorithms/`) — brak błędów
      TypeScript
- [ ] Wzory matematyczne renderują się przez `<Tex>` (nie plain text)
- [ ] `theory` zawiera zwięzłe wyjaśnienie, złożoność, i (jeśli dotyczy)
      wprost nazwane błędne przekonanie które animacja koryguje

---

## Tematy do implementacji

Priorytet i uzasadnienie w `../study_plan.md` (sekcja 5, fazy 0–7) i
`../action_plan.md`. Kolejność poniżej odzwierciedla priorytet z tych
planów, nie numerację wykładów.

| Katalog                              | Kategoria                 | Krótki opis |
|---------------------------------------|----------------------------|-------------|
| `09-attention-self-multihead/`        | sieci-neuronowe-uwaga      | Mechanizm uwagi → self-attention → multi-head attention (Q/K/V, wagi uwagi jako heatmapa) — najwyższa dźwignia, odblokowuje BERT/GPT/RAG |
| `09-mlp-backprop/`                    | sieci-neuronowe-uwaga      | MLP: warstwy wejścia/ukrytej/wyjścia, forward pass, funkcja straty, reguła łańcuchowa, backprop krok po kroku, aktualizacja wag |
| `02-minimax-alfa-beta/`               | przeszukiwanie-gry         | Drzewo gry, węzły MAX/MIN, obcinanie alfa-beta krok po kroku z uzasadnieniem które gałęzie się nie liczą i dlaczego |
| `08-naive-bayes/`                     | uczenie-klasyczne          | Reguła Bayesa → niezależność cech → hipoteza MAP → algorytm uczenia/klasyfikacji → problem zerowego prawdopodobieństwa (osobno od niedomiaru zmiennoprzecinkowego!) → wygładzanie Laplace'a |
| `03-csp-forward-checking-ac3/`        | csp-logika-planowanie      | Forward checking → AC-3 → MAC → spójność wyższego rzędu → redukcja grafu do drzewa, na jednym przykładzie (kolorowanie mapy Australii) |
| `05-forward-backward-chaining/`       | csp-logika-planowanie      | Wnioskowanie w przód vs wstecz na bazie klauzul Hornowskich |
| `05-sieci-semantyczne/`               | csp-logika-planowanie      | Sieci semantyczne: relacje (is-a, has-part, instance), dziedziczenie, siła ekspresji (n-arne relacje) |
| `10-q-learning-td/`                   | rl-llm-rag                 | Q-learning + TD learning + wybór akcji ε-greedy, z jawnym rozróżnieniem funkcja nagrody vs funkcja wartości stanu |
| `01-bi-bfs/`                          | przeszukiwanie-gry         | Dwukierunkowe BFS — dwa fronty przeszukiwania spotykające się w połowie |
| `09-adam-optimizer/`                  | sieci-neuronowe-uwaga      | Mechanika Adam: moment pierwszego i drugiego rzędu, bias correction, porównanie z SGD |
| `07-grupowanie-hierarchiczne/`        | uczenie-klasyczne          | Grupowanie hierarchiczne aglomeracyjne (dendrogram) + intuicja klątwy wymiarowości |

Wzorzec do skopiowania: `src/topics/_template/index.tsx`.
