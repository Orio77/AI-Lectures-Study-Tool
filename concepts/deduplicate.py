#!/usr/bin/env python3
"""Apply manual semantic deduplication mapping to lecture concept JSON files."""

import json
from pathlib import Path

CONCEPTS_DIR = Path(__file__).parent

# Manual mapping: original concept title -> canonical title (same meaning, different wording)
MERGE_MAP = {
    # Reasoning fundamentals
    "Dedukcja (wnioskowanie od ogółu do szczegółu)": "Dedukcja",
    "Dedukcja i indukcja w sztucznej inteligencji": "Dedukcja i indukcja",
    "Wnioskowanie dedukcyjne vs uczenie indukcyjne": "Dedukcja i indukcja",
    "Indukcja (wnioskowanie od szczegółu do ogółu)": "Indukcja",
    "Uczenie indukcyjne": "Indukcja",

    # Search / branching
    "Współczynnik rozgałęzienia w grach": "Współczynnik rozgałęzienia (do przodu i wstecz)",
    "Przeszukiwanie siłowe (brute force / blind search)": "Przeszukiwanie niepoinformowane (ślepe)",
    "Algorytmy niepoinformowane (ślepe) dla CSP": "Przeszukiwanie niepoinformowane (ślepe)",

    # Local search
    "Paradygmat pełnego stanu (local search w CSP)": "Lokalne przeszukiwanie (Local Search)",
    "Przeszukiwanie przestrzeni hipotez w ID3 (hill-climbing)": "Algorytm Hill Climbing",

    # ML data splits & evaluation
    "Podział danych treningowych i testowych": "Zbiory trenujący, walidacyjny i testowy oraz k-krotna walidacja krzyżowa",

    # Overfitting (general)
    "Overfitting in Neural Networks": "Nadmierne dopasowanie (overfitting)",

    # Supervised / unsupervised learning
    "Klasyfikacja przez uczenie maszynowe nadzorowane": "Uczenie nadzorowane (klasyfikacja)",
    "Uczenie pojęć z nadzorem (klasyfikacja dwuklasowa i wieloklasowa)": "Uczenie nadzorowane (klasyfikacja)",
    "Klasyfikacja (wnioskowanie) drzewem decyzyjnym": "Uczenie nadzorowane (klasyfikacja)",
    "Klasyfikacja tekstów (zadanie)": "Uczenie nadzorowane (klasyfikacja)",
    "Tworzenie pojęć bez nadzoru (grupowanie)": "Uczenie bez nadzoru",
    "Unsupervised Learning": "Uczenie bez nadzoru",

    # Problem formalization (search + games)
    "Problem Solving by Searching (formalizacja Newella i Simona)": "Formalizacja problemu jako przestrzeń stanów",
    "Formalizacja problemu grania (stan, operatory, test celu)": "Formalizacja problemu jako przestrzeń stanów",

    # Heuristics (search + games)
    "Pojęcie heurystyki (historia i cechy)": "Funkcje heurystyczne i oceniające",
    "Funkcja heurystyczna h(n) i heurystyka akceptowalna": "Funkcje heurystyczne i oceniające",
    "Funkcja oceniająca (heurystyczna)": "Funkcje heurystyczne i oceniające",

    # Pruning
    "Przycinanie drzewa w algorytmie C4.5": "Przycinanie drzew decyzyjnych",
    "Przycinanie drzew (pre-pruning i post-pruning)": "Przycinanie drzew decyzyjnych",

    # Blind search variants
    "Ogólna zasada algorytmów ślepych dla CSP": "Przeszukiwanie niepoinformowane (ślepe)",

    # Backtracking algorithm vs concept
    "Algorytm BACKTRACKING-SEARCH": "Przeszukiwanie z nawrotami (backtracking)",

    # MGU naming
    "Najbardziej ogólny unifikator (MGU/NOU)": "Najbardziej ogólny unifikator (MGU)",

    # Learning definition
    "Uczenie się (czy charakterystyka zmiany opartej na doświadczeniu)": "Uczenie się",
    "Learning from Environment Interaction": "Uczenie się ze wzajemnego oddziaływania ze środowiskiem",

    # ML definition
    "Definicja maszynowego uczenia (E, P, T)": "Definicja maszynowego uczenia (doświadczenie, zadanie, wydajność)",

    # Reinforcement learning (Polish canonical for English entries)
    "Reinforcement Learning Goal": "Cel uczenia ze wzmocnieniem",
    "RL vs Other Machine Learning Paradigms": "Uczenie ze wzmocnieniem a inne paradygmaty ML",
    "Agent Learning Under Uncertainty": "Uczenie agenta w warunkach niepewności",
    "RL Agent Components (Policy, Value, Model)": "Składniki agenta RL (polityka, funkcja wartości, model)",
    "Policy": "Polityka (policy)",
    "Reward Function": "Funkcja nagrody",
    "Agent-Environment Interaction Formalism": "Formalizm interakcji agent–środowisko",
    "State Value Function": "Funkcja wartości stanu",
    "Discounted Return": "Dyskontowana suma nagród (return)",
    "Value Function Estimation": "Estymacja funkcji wartości",
    "Temporal-Difference Learning": "Uczenie różnic czasowych (TD)",
    "Environment Model and Planning": "Model środowiska i planowanie w RL",
    "ε-Greedy Action Selection": "Wybór akcji ε-greedy",
    "Tic-Tac-Toe as RL Example": "Kółko i krzyżyk jako przykład RL",
    "Exploratory Moves": "Ruchy eksploracyjne",
    "Value Backup": "Aktualizacja wartości (backup)",
    "Tabular Value Function Approximation": "Tablicowa aproksymacja funkcji wartości",
    "Greedy Policy from Value Estimates": "Polityka zachłanna z estymacji wartości",
    "Model-Free RL Characteristics": "Charakterystyka uczenia ze wzmocnieniem bez modelu",

    # Neural networks (Polish canonical)
    "Biological vs Artificial Neurons": "Neurony biologiczne vs sztuczne",
    "Artificial Neuron Model (Weighted Sum, Bias, Activation)": "Model sztucznego neuronu (suma ważona, bias, aktywacja)",
    "Activation Functions (Sigmoid and Others)": "Funkcje aktywacji",
    "Multilayer Perceptron (MLP) Architecture": "Architektura wielowarstwowego perceptrona (MLP)",
    "Forward Propagation in MLP": "Propagacja w przód w MLP",
    "Softmax Output Layer": "Warstwa wyjściowa Softmax",
    "MLP Training Process": "Proces trenowania MLP",
    "Loss Function (e.g. Mean Square Error)": "Funkcja straty",
    "Gradient Descent": "Spadek gradientu (gradient descent)",
    "Computational Graph": "Graf obliczeniowy",
    "Chain Rule for Derivatives": "Reguła łańcuchowa",
    "Backpropagation": "Propagacja wsteczna (backpropagation)",
    "MLP Text Classification Example": "Przykład klasyfikacji tekstu MLP",
    "Regularization Techniques": "Techniki regularyzacji",
    "Training Optimization (Learning Rate, Momentum, RMSprop, Adam)": "Optymalizacja treningu (learning rate, momentum, Adam)",
    "Vanishing and Exploding Gradients": "Zanikające i eksplodujące gradienty",
    "Gradient Problem Solutions (Clipping, Batch Norm, ReLU, Residual Connections)": "Rozwiązania problemów gradientów",
    "Epochs, Batch and Minibatch (SGD)": "Epoki, batch i minibatch (SGD)",
    "Convolution (1D and 2D)": "Splot (konwolucja 1D i 2D)",
    "ReLU Activation Function": "Funkcja aktywacji ReLU",
    "Convolutional Neural Networks (CNN)": "Konwolucyjne sieci neuronowe (CNN)",
    "Feature Maps and Pooling": "Mapy cech i pooling",
    "ImageNet Dataset and Benchmark": "Zbiór danych ImageNet",
    "Word Embeddings": "Osadzenia słów (word embeddings)",
    "Word2Vec CBOW Architecture": "Architektura Word2Vec CBOW",
    "Word2Vec Skip-gram Architecture": "Architektura Word2Vec Skip-gram",
    "Recurrent Neural Networks (RNN)": "Rekurencyjne sieci neuronowe (RNN)",
    "RNN as Language Model": "RNN jako model językowy",
    "RNN for Sequence Classification": "RNN do klasyfikacji sekwencji",
    "Deep RNN": "Głębokie RNN",
    "Bidirectional RNN": "Dwukierunkowe RNN",
    "LSTM Networks": "Sieci LSTM",
    "Encoder-Decoder Network": "Sieć encoder-decoder",
    "Attention Mechanism": "Mechanizm uwagi (attention)",
    "Transformers and Multi-Head Attention": "Transformatory i multi-head attention",
    "Self-Attention Mechanism": "Mechanizm self-attention",
    "BERT Architecture and Pre-training": "Architektura i pre-trening BERT",
    "GPT (Generative Pre-Trained Transformer)": "GPT (Generative Pre-Trained Transformer)",
    "Autoregressive Decoding Strategies": "Strategie dekodowania autoregresywnego",
    "Deep Learning Frameworks and Libraries": "Frameworki i biblioteki deep learning",

    # Case-based / instance learning (Polish canonical)
    "Similarity as Basis for Classification": "Podobieństwo jako podstawa klasyfikacji",
    "Case-Based Reasoning (Instance-Based Learning)": "Rozumowanie oparte na przypadkach (uczenie instancyjne)",
    "Attribute-Value Vector Representation": "Reprezentacja wektorowa atrybut–wartość",
    "Measuring Similarity and Distance": "Pomiar podobieństwa i odległości",
    "Hamming Distance for Binary Attributes": "Odległość Hamminga dla atrybutów binarnych",
    "Distance Metrics and Metric Properties": "Metryki odległości i ich właściwości",
    "k-Nearest Neighbour Rule": "Reguła k najbliższych sąsiadów (k-NN)",
    "k-NN Problems: Irrelevant Attributes and Normalisation": "Problemy k-NN: nieistotne atrybuty i normalizacja",
    "Curse of Dimensionality": "Klątwa wymiarowości",
    "Weighted Nearest Neighbours": "Ważone najbliższe sąsiedztwo",
    "Cluster Analysis Tasks": "Zadania analizy skupień",
    "k-Means Clustering": "Grupowanie k-średnich (k-Means)",
    "k-Means Problems and Initialisation": "Problemy i inicjalizacja k-Means",
    "Cluster Quality Evaluation": "Ocena jakości skupień",
    "k-Means Optimisation and Expansions": "Optymalizacje i rozszerzenia k-Means",
    "Hierarchical Clustering Schemes": "Schematy grupowania hierarchicznego",
    "Inter-Cluster Linkage Measures": "Miary łączenia między skupieniami",
    "Hierarchical Agglomerative Clustering": "Hierarchiczne grupowanie aglomeracyjne",
    "Machine Learning Frameworks": "Frameworki uczenia maszynowego",
    "WEKA Data Mining System": "System WEKA",
    "ARFF Data Format": "Format danych ARFF",
    "WEKA Explorer": "Moduł Explorer w WEKA",
    "WEKA Experimenter": "Moduł Experimenter w WEKA",
    "WEKA KnowledgeFlow": "Moduł KnowledgeFlow w WEKA",
    "scikit-learn Python Framework": "Framework scikit-learn",
    "scikit-learn Pipelines": "Pipeline'y w scikit-learn",

    # Neurosymbolic overlap
    "LINC (neurosymboliczne wnioskowanie logiczne)": "Podejście połączone: neurosymboliczne i generatywna SI",

    # Heuristic evaluation in games vs search (keep separate but link branching factor)
    # Game tree search uses same uninformed search idea
    "Problem przeszukiwania drzewa gry": "Problem przeszukiwania drzewa gry",  # anchor

    # Concept learning
    "Uczenie pojęć (concept learning)": "Uczenie pojęć",

    # Inductive bias
    "Obciążenie indukcyjne (inductive bias)": "Obciążenie indukcyjne",
}

# Additional merges where canonical replaces multiple originals
MULTI_MERGE = {
    "Dedukcja": ["Dedukcja"],
    "Indukcja": ["Indukcja"],
    "Dedukcja i indukcja": [
        "Dedukcja i indukcja w sztucznej inteligencji",
        "Wnioskowanie dedukcyjne vs uczenie indukcyjne",
    ],
    "Przeszukiwanie niepoinformowane (ślepe)": [
        "Przeszukiwanie siłowe (brute force / blind search)",
        "Algorytmy niepoinformowane (ślepe) dla CSP",
        "Ogólna zasada algorytmów ślepych dla CSP",
    ],
    "Uczenie bez nadzoru": [
        "Tworzenie pojęć bez nadzoru (grupowanie)",
        "Unsupervised Learning",
    ],
    "Uczenie nadzorowane (klasyfikacja)": [
        "Uczenie pojęć z nadzorem (klasyfikacja dwuklasowa i wieloklasowa)",
        "Klasyfikacja nadzorowana",
        "Klasyfikacja (wnioskowanie) drzewem decyzyjnym",
        "Klasyfikacja tekstów (zadanie)",
        "Klasyfikacja przez uczenie maszynowe nadzorowane",
    ],
    "Formalizacja problemu jako przestrzeń stanów": [
        "Problem Solving by Searching (formalizacja Newella i Simona)",
        "Formalizacja problemu grania (stan, operatory, test celu)",
    ],
    "Funkcje heurystyczne i oceniające": [
        "Funkcja heurystyczna h(n) i heurystyka akceptowalna",
        "Pojęcie heurystyki (historia i cechy)",
        "Funkcja oceniająca (heurystyczna)",
    ],
    "Przycinanie drzew decyzyjnych": [
        "Przycinanie drzew (pre-pruning i post-pruning)",
        "Przycinanie drzewa w algorytmie C4.5",
    ],
    "Nadmierne dopasowanie (overfitting)": [
        "Nadmierne dopasowanie (overfitting) drzew decyzyjnych",
        "Overfitting in Neural Networks",
    ],
    "Estymacja maksymalnej wiarygodności (MLE)": [
        "Oszacowanie prawdopodobieństwa z próby (MLE)",
        "Hipoteza maksymalizacji estymacji (MLE)",
    ],
    "Zbiory trenujący, walidacyjny i testowy oraz k-krotna walidacja krzyżowa": [
        "Podział danych treningowych i testowych",
    ],
    "Uczenie się": ["Uczenie się (czy charakterystyka zmiany opartej na doświadczeniu)"],
    "Uczenie się ze wzajemnego oddziaływania ze środowiskiem": [
        "Learning from Environment Interaction",
    ],
    "Definicja maszynowego uczenia (doświadczenie, zadanie, wydajność)": [
        "Definicja maszynowego uczenia (E, P, T)",
    ],
    "Podejście połączone: neurosymboliczne i generatywna SI": [
        "LINC (neurosymboliczne wnioskowanie logiczne)",
    ],
    "Współczynnik rozgałęzienia (do przodu i wstecz)": [
        "Współczynnik rozgałęzienia w grach",
    ],
    "Lokalne przeszukiwanie (Local Search)": [
        "Paradygmat pełnego stanu (local search w CSP)",
    ],
    "Algorytm Hill Climbing": [
        "Przeszukiwanie przestrzeni hipotez w ID3 (hill-climbing)",
    ],
}

# When concepts are merged, drop these dependency edges (merge artifacts / wrong direction).
DROP_DEPENDS_ON = {
    ("Uczenie nadzorowane (klasyfikacja)", "Drzewa decyzyjne – wprowadzenie i zastosowania"),
    ("Zbiory trenujący, walidacyjny i testowy oraz k-krotna walidacja krzyżowa", "Drzewa decyzyjne – wprowadzenie i zastosowania"),
    ("Zbiory trenujący, walidacyjny i testowy oraz k-krotna walidacja krzyżowa", "Uczenie nadzorowane (klasyfikacja)"),
    ("Algorytm Hill Climbing", "Algorytm ID3"),
    ("Algorytm Hill Climbing", "Zysk informacyjny (Information Gain)"),
    ("Dedukcja i indukcja", "Dwie perspektywy AI (symulacja mózgu vs rozwiązywanie trudnych problemów)"),
    ("Model sztucznego neuronu (suma ważona, bias, aktywacja)", "Neurony biologiczne vs sztuczne"),
    ("Problemy i modyfikacje algorytmu ID3", "Zakłócenia w danych dla drzew decyzyjnych (szum, braki, wielkość próbki)"),
    ("Reguła łańcuchowa", "Graf obliczeniowy"),
    ("Tablicowa aproksymacja funkcji wartości", "Kółko i krzyżyk jako przykład RL"),
    ("Wybór akcji ε-greedy", "Model środowiska i planowanie w RL"),
}

# Replace depends_on for concepts whose prerequisite set should be rewritten.
OVERRIDE_DEPENDS_ON: dict[str, list[str]] = {
    "Reguła łańcuchowa": ["Propagacja w przód w MLP"],
    "Tablicowa aproksymacja funkcji wartości": [
        "Funkcja wartości stanu",
        "Formalizm interakcji agent–środowisko",
    ],
    "Wybór akcji ε-greedy": ["Polityka (policy)"],
}


def canonical_name(name: str) -> str:
    if name in MERGE_MAP:
        return MERGE_MAP[name]
    for canonical, originals in MULTI_MERGE.items():
        if name == canonical or name in originals:
            return canonical
    return name


def load_all_concepts():
    all_items = []
    seen_files: set[str] = set()
    for pattern in ("SIiIW*.json", "AIKE*.json"):
        for path in sorted(CONCEPTS_DIR.glob(pattern)):
            if path.name in seen_files:
                continue
            seen_files.add(path.name)
            with open(path, encoding="utf-8") as f:
                items = json.load(f)
            for item in items:
                item["_file"] = path.name
                all_items.append(item)
    return all_items


def load_learned_state() -> dict[str, int]:
    """Snapshot learned flags from the existing deduplicated.json so re-runs
    don't wipe manually-tracked study progress (learned is toggled via the
    server and is not reproducible from code, unlike exam_unlikely)."""
    out = CONCEPTS_DIR / "deduplicated.json"
    if not out.exists():
        return {}
    with open(out, encoding="utf-8") as f:
        prior = json.load(f)
    return {c["concept"]: c.get("learned", 0) for c in prior}


def deduplicate(items, learned_state=None):
    learned_state = learned_state or {}
    merged = {}
    for item in items:
        orig = item["concept"]
        canon = canonical_name(orig)
        if canon not in merged:
            merged[canon] = {
                "concept": canon,
                "source": [],
                "depends_on": set(),
                "_origins": [],
            }
        entry = merged[canon]
        src = item["source"]
        if src not in entry["source"]:
            entry["source"].append(src)
        entry["_origins"].append(orig)
        for dep in item.get("depends_on", []):
            entry["depends_on"].add(canonical_name(dep))

    for canon, entry in merged.items():
        entry["depends_on"] -= {dep for (node, dep) in DROP_DEPENDS_ON if node == canon}
        if canon in OVERRIDE_DEPENDS_ON:
            entry["depends_on"] = set(OVERRIDE_DEPENDS_ON[canon])

    result = []
    for canon, entry in merged.items():
        deps = sorted(entry["depends_on"] - {canon})
        deps = [d for d in deps if d in merged]
        result.append(
            {
                "concept": canon,
                "source": "; ".join(sorted(entry["source"], key=lambda s: s.lower())),
                "depends_on": deps,
                "learned": learned_state.get(canon, 0),
                "exam_unlikely": 0,
            }
        )
    result.sort(key=lambda x: x["concept"].lower())
    return result


def main():
    items = load_all_concepts()
    print(f"Loaded {len(items)} concepts from source files")
    learned_state = load_learned_state()
    deduped = deduplicate(items, learned_state)
    preserved = sum(c["learned"] for c in deduped)
    print(f"Deduplicated to {len(deduped)} unique concepts")
    print(f"Preserved learned=1 on {preserved} concept(s) from prior deduplicated.json")
    out = CONCEPTS_DIR / "deduplicated.json"
    with open(out, "w", encoding="utf-8") as f:
        json.dump(deduped, f, ensure_ascii=False, indent=2)
        f.write("\n")
    print(f"Written to {out}")


if __name__ == "__main__":
    main()
