#!/usr/bin/env python3
"""
Mark concepts unlikely to appear on a theory exam (relative to other course concepts).

Sets exam_unlikely: 1 on selected concepts, exam_unlikely: 0 on the rest.
Run: python mark_exam_unlikely.py
Review list: exam_unlikely_review.md
"""

from __future__ import annotations

import json
from pathlib import Path

from graph_payload import LECTURE_ORDER, lecture_sort_key

CONCEPTS_DIR = Path(__file__).parent
JSON_PATH = CONCEPTS_DIR / "deduplicated.json"
REVIEW_PATH = CONCEPTS_DIR / "exam_unlikely_review.md"

# Curated: illustrative, tool-specific, historical, implementation trivia, or
# advanced topics peripheral to typical SIiIW theory exams.
EXAM_UNLIKELY: dict[str, str] = {
    # Course meta / history / ethics
    "Marzenia i geneza sztucznej inteligencji": "historical introduction",
    "Zagrożenia płynące ze sztucznej inteligencji": "ethics overview, not core theory",
    "Mapa gałęzi kursu (dedukcyjna, indukcyjna, połączona)": "course roadmap slide",
    "Dwie perspektywy AI (symulacja mózgu vs rozwiązywanie trudnych problemów)": "high-level framing",
    "Podejście połączone: neurosymboliczne i generatywna SI": "frontier overview, not classic exam topic",
    "Test Turinga": "famous but rarely deep exam material in this course",
    "Historyczny rozwój SI w grach logicznych": "historical anecdotes",
    "Przykłady systemów dedukcyjnych (MYCIN, Deep Blue, Systran)": "system name-dropping",
    "Przykłady systemów uczących się (T, P, E)": "illustrative instances of E,P,T",
    "Metody wnioskowania dedukcyjnego": "high-level list, overlaps specific methods",
    "Metody uczenia indukcyjnego": "high-level list, overlaps specific methods",
    # Deep Blue / Othello case studies
    "Deep Blue — algorytm dual credit": "Deep Blue engineering detail",
    "Deep Blue — architektura systemu": "Deep Blue engineering detail",
    "Deep Blue — dualne przeszukiwanie (software vs hardware)": "Deep Blue engineering detail",
    "Deep Blue — funkcja oceny (wzorce, rejestry, wagi)": "Deep Blue engineering detail",
    "Deep Blue — podejmowanie decyzji (Min-Max, rozszerzenia, książka debiutów)": "Deep Blue engineering detail",
    "Deep Blue — procesor szachowy (generowanie ruchów, ocena, kontrola przeszukiwania)": "Deep Blue engineering detail",
    "Konstrukcja funkcji oceniającej algorytmem genetycznym (Othello)": "case study / GA demo",
    "Zastosowania algorytmów ewolucyjnych w grach": "peripheral to core game search",
    # Worked examples
    "Przykład ID3: klasyfikacja Play Tennis": "canonical toy example",
    "Przykład klasyfikacji relewantności (P(tk|R), P(tk|NR))": "numeric illustration",
    "Przykład klasyfikacji tekstu MLP": "demo example",
    "Przykład kolorowania mapy Australii": "CSP toy example",
    "Przykład PDDL: robot przenoszący piłeczki między pokojami": "PDDL walkthrough",
    "Przykład POP: agent robiący zakupy": "POP walkthrough",
    "Przykłady propagacji dziedzin": "illustrative trace",
    "Kółko i krzyżyk jako przykład RL": "RL toy demo",
    "Wnioskowanie o obwodach logicznych (przykład predykatowy)": "worked example",
    "Problem ośmiu hetmanów jako CSP": "classic example instance",
    # ML frameworks & tools
    "Framework scikit-learn": "tooling",
    "Frameworki i biblioteki deep learning": "tooling (PyTorch/TF/HF)",
    "Frameworki uczenia maszynowego": "tooling overview",
    "System WEKA": "tooling",
    "Moduł Experimenter w WEKA": "WEKA UI module",
    "Moduł Explorer w WEKA": "WEKA UI module",
    "Moduł KnowledgeFlow w WEKA": "WEKA UI module",
    "Format danych ARFF": "WEKA file format",
    "Pipeline'y w scikit-learn": "tooling API",
    # Planning systems & PDDL versions
    "System planujący FF (satisficing, forward search, enforced hill-climbing)": "specific planner product",
    "System planujący LAMA (Weighted A*, FF + landmark heuristic)": "specific planner product",
    "System planujący Fast Downward Stone Soup (optimal, A*, portfolio)": "specific planner product",
    "Wersje i ewolucja PDDL (1.2, 2.1, 2.2, 3, PPDDL, PDDL+)": "standards versioning trivia",
    "Tablica trójkątna do katalogowania planów częściowych": "POP bookkeeping structure",
    "Pliki dziedzinowe i problemowe PDDL": "file layout detail",
    "SAT Planning (kodowanie planu jako problemu CNF)": "advanced planning technique",
    "Przeszukiwanie symboliczne (BDD, zbiory stanów)": "advanced planning technique",
    # Deep learning architecture zoo (beyond core theory)
    "Zbiór danych ImageNet": "dataset/benchmark name",
    "Architektura Word2Vec CBOW": "specific architecture variant",
    "Architektura Word2Vec Skip-gram": "specific architecture variant",
    "GPT (Generative Pre-Trained Transformer)": "specific modern model",
    "Architektura i pre-trening BERT": "specific modern model",
    "Strategie dekodowania autoregresywnego": "NLP inference detail",
    "Głębokie RNN": "architecture variant",
    "Dwukierunkowe RNN": "architecture variant",
    "RNN do klasyfikacji sekwencji": "application detail",
    "Neurony biologiczne vs sztuczne": "motivational biology comparison",
    # Classification pipeline / engineering
    "Klasyfikacja manualna dokumentów": "non-ML baseline",
    "Automatyczna klasyfikacja oparta na regułach": "non-ML baseline",
    "Pułapki selekcji cech (wyciek danych testowych)": "ML engineering pitfall",
    "Krzywa uczenia (potrzeba więcej danych)": "practical diagnostics",
    "Heurystyczna selekcja cech (tf-idf, częstość termów)": "feature engineering heuristic",
    "Porównanie chi-kwadrat i informacji wzajemnej": "feature selection comparison",
    "Porównanie modelu wielomianowego i dwumianowego NB": "model comparison detail",
    "Estymacja parametrów modelu Bernoulli vs wielomianowego": "parameter counting detail",
    "Złożoność czasowa NB": "complexity trivia",
    "Selekcja cech dla NB (różnice Bernoulli vs wielomianowy)": "feature selection nuance",
    # NB theory edge cases (rarely examined deeply)
    "Wygładzanie vs nadmierne dopasowanie": "short comparative remark",
    "Dlaczego NB działa mimo naruszenia założeń": "intuitive justification",
    "Niedokładność prawdopodobieństw a posteriori w NB": "NB limitation detail",
    "Naruszenie założenia warunkowej niezależności NB": "assumption caveat (parent concept kept)",
    # Training engineering
    "Optymalizacja treningu (learning rate, momentum, Adam)": "optimizer catalog",
    "Epoki, batch i minibatch (SGD)": "training loop mechanics",
    "Rozwiązania problemów gradientów": "engineering fixes (clip, batch norm)",
    "Graf obliczeniowy": "autodiff implementation view",
    # Advanced CSP / search refinements
    "Backjumping i zbiór konfliktowy": "advanced backtracking",
    "Conflict-directed backjumping": "advanced backtracking",
    "Przeszukiwanie chronologiczne (chronological backtracking)": "backtracking variant",
    "Uczenie się więzów (constraint learning)": "advanced CSP",
    "k-spójność": "higher-order consistency theory",
    "Silna k-spójność": "higher-order consistency theory",
    "Stabilne i niestabilne propagatory": "propagation theory detail",
    "Propagacja dziedziny vs propagacja zakresu": "CP implementation distinction",
    "Procedura REVISE": "AC-3 subprocedure",
    "Złożoność algorytmów spójności łukowej (AC-3, AC-4)": "complexity trivia",
    "Dwukierunkowe przeszukiwanie wszerz (Bi-BFS)": "search variant",
    "Przeszukiwanie heurystyczne ograniczone pamięciowo (IDA*, SMA*)": "memory-limited A* variants",
    "Algorytm Tabu Search": "local search variant (less central than hill climbing)",
    "Zastosowania przeszukiwania heurystycznego (A*)": "application list",
    "Jakość heurystyki (efektywny współczynnik rozgałęzienia b*)": "heuristic analysis detail",
    "Złożoność i kolejność rozwijania węzłów w alfa-beta": "alpha-beta optimization detail",
    # POP fine points
    "Możliwe zagrożenia przy zmiennych wolnych w POP": "POP edge case",
    "Rozszerzone pojęcie osiągania warunku pre w POP ze zmiennymi": "POP technical extension",
    "Linearyzacja planu częściowego": "POP conversion step",
    # Logic / KR formalism detail
    "Formalna definicja sieci semantycznej G=(V,S,u)": "formal notation detail",
    "Tablica relacji": "representation mechanism",
    "Wybór argumentów predykatu": "modeling guideline",
    "Asercja i implikacja jako klauzule Hornowskie": "Horn clause taxonomy",
    # Game taxonomy (classification labels)
    "Klasyfikacja gier według liczby graczy": "game taxonomy",
    "Klasyfikacja gier według losowości": "game taxonomy",
    "Gry kooperacyjne i niekooperacyjne": "game taxonomy",
    "Gry o sumie zerowej i niezerowej": "game taxonomy",
    # RL implementation / summary
    "Charakterystyka uczenia ze wzmocnieniem bez modelu": "summary characteristics",
    "Ruchy eksploracyjne": "tic-tac-toe demo detail",
    "Aktualizacja wartości (backup)": "TD backup step name",
    # Clustering / k-Means extras
    "Optymalizacje i rozszerzenia k-Means": "algorithm variants",
    "Problemy i inicjalizacja k-Means": "practical k-Means issues",
    # C4.5 / ID3 engineering
    "Obsługa brakujących wartości atrybutów w C4.5": "C4.5 engineering extension",
    "Testy nierównościowe i obsługa atrybutów numerycznych w C4.5": "C4.5 engineering extension",
    "Zakłócenia w danych dla drzew decyzyjnych (szum, braki, wielkość próbki)": "data quality remarks",
    # Misc peripheral
    "Gry logiczne jako obszar zastosowań SI": "motivation slide",
    "Projektowanie heurystyk (relaksacja, kombinacja, uczenie)": "heuristic design methods overview",
    "Ocena jakości skupień": "clustering evaluation (less common)",
    # LLMs (lec11) — pipeline detail, tooling, technique catalogs
    "Proces wytwarzania LLM (dane vs model)": "LLM production pipeline diagram",
    "Typy instrukcji w dostrajaniu": "instruction-type list",
    "Proximal Policy Optimization (PPO)": "specific RL algorithm detail",
    "Zasady pisania promptów": "prompt-writing tips",
    "Zaawansowane techniki promptowania (Reflexion, self-consistency, least-to-most)": "advanced prompting technique catalog",
    "Optymalizacja i automatyczny dobór promptów": "advanced prompt optimization",
    "Parametry generowania LLM (temperatura, top-p, kary)": "API generation parameters",
    # Semantic retrieval / RAG / agents (lec12) — lists, specific models, case studies
    "Zadania wyszukiwania tekstów (QA, IR, CQA, filtrowanie, rekomendacja)": "task taxonomy list",
    "Miary oceny rankingu trafności (precyzja@k, MAP, MRR, nDCG)": "ranking metrics list",
    "monoBERT (cross-encoder do re-rankingu)": "specific re-ranking model",
    "Systemy wieloagentowe (multiagent, planner–executor)": "frontier architecture overview",
    "ToRA – agent rozumujący z integracją narzędzi": "tool-integration case study",
}


def main() -> None:
    with open(JSON_PATH, encoding="utf-8") as f:
        concepts = json.load(f)

    names = {c["concept"] for c in concepts}
    unknown = set(EXAM_UNLIKELY) - names
    if unknown:
        raise SystemExit(f"Unknown concept names in EXAM_UNLIKELY: {sorted(unknown)}")

    marked = 0
    for item in concepts:
        name = item["concept"]
        if name in EXAM_UNLIKELY:
            item["exam_unlikely"] = 1
            item["exam_unlikely_reason"] = EXAM_UNLIKELY[name]
            marked += 1
        else:
            item["exam_unlikely"] = 0
            item.pop("exam_unlikely_reason", None)

    with open(JSON_PATH, "w", encoding="utf-8") as f:
        json.dump(concepts, f, ensure_ascii=False, indent=2)
        f.write("\n")

    lines = [
        "# Concepts marked as exam-unlikely",
        "",
        f"**{marked}** of **{len(concepts)}** concepts marked (`exam_unlikely: 1`).",
        "Review and tell whether to remove them or keep selected ones.",
        "",
        "| Concept | Reason |",
        "|---------|--------|",
    ]
    by_name = {c["concept"]: c for c in concepts}
    for name, reason in sorted(
        EXAM_UNLIKELY.items(),
        key=lambda item: lecture_sort_key(by_name.get(item[0], {"concept": item[0], "source": ""})),
    ):
        lines.append(f"| {name} | {reason} |")

    REVIEW_PATH.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"Marked {marked} concepts as exam_unlikely in {JSON_PATH}")
    print(f"Review list: {REVIEW_PATH}")


if __name__ == "__main__":
    main()
