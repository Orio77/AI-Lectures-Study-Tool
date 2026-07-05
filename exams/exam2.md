### Zestaw 2 (Polska Wersja A)

1. Czym różni się podejście indukcyjne od dedukcyjnego w sztucznej inteligencji?
a) Metody dedukcyjne mogą osiągnąć bardzo wysoką dokładność działania, ale mają duże problemy z kompletnością.
b) Dużym problemem dla metod dedukcyjnych jest bardzo duża złożoność naturalnych środowisk działania agentów i to, że są ciągłe (continuous).
c) Indukcyjne podejście jest ograniczone poprzez obciążenia wynikające z założonego kształtu hipotezy oraz reprezentatywności skończonych próbek danych.
d) Indukcyjne podejście umożliwia tworzenie logicznych teorii na podstawie danych jako podstawy działania rozumujących agentów.

2. Zaznacz prawidłowe stwierdzenia odnoszące się do heurystyk w rozwiązywaniu problemów z ograniczeniami?
a) Heurystyka najbardziej ograniczonej zmiennej jest używana w fazie propagacji ograniczeń.
b) Heurystyka najmniej ograniczonej zmiennej umożliwia wybór zmiennej, która otwiera największą liczbę ścieżek przeszukiwania.
c) Heurystyka najbardziej ograniczającej wartości wskazuje ścieżki przeszukiwania, które aktywują najmniejszą liczbę ograniczeń.
d) Heurystyka najmniej ograniczającej wartości umożliwia przyspieszenie procesu przeszukiwania poprzez unikanie nawrotów.

3. Problem horyzontu w algorytmie alfa-beta grania w gry logiczne - wybierz prawidłowe:
a) Problem horyzontu oznacza ograniczoną głębokość przeszukiwania drzewa gry pomimo zastosowania dynamicznie pogłębianej funkcji ewaluacji stanu gry.
b) Problem horyzontu można uwzględnić w wartości heurystycznej funkcji ewaluacji stanu gry poprzez dodanie dodatkowego czynnika zmniejszającego wartość stanu.
c) Problem horyzontu to wystąpienie nagłej zmiany sytuacji podczas gry zgodnie z jej regułami.
d) Jednym ze sposobów poradzenia sobie z problemem horyzontu jest dynamicznie pogłębiane przeszukiwanie drzewa gry oparte na relaksacji problemu.

4. Co składa się na definicję operatora w problemach planowania i jak to jest wykorzystywane?
a) Definicja operatora określa stan wymagany do zastosowania oraz pozytywne i negatywne efekty.
b) Struktura definicji operatora umożliwia konstruowanie szeregu heurystyk dla algorytmów planowania, np. punktów charakterystycznych (landmarks) lub heurystyk opartych na potencjale
c) Definicja operatora zawiera funkcyjne związki pomiędzy zmiennymi a stanami wyjściowymi, aby wspierać planowanie jako proces przepływu pomiędzy stanami.
d) Definicja operatora opiera się na unifikacji warunków wejściowych z warunkami nałożonymi na stan wynikowy.

5. Czy wnioskowanie wstecz (backward chaining) jest równoważne wnioskowaniu wprzód (forward chaining)?
a) Wnioskowanie wstecz oparte jest na schemacie tzw. wnioskowania abdukcyjnego, gdy tymczasem wprzód jest oparte na poprawnej dedukcji logicznej.
b) Dla tego samego zbioru faktów wnioskowanie wstecz da te same rezultaty, co wnioskowanie wprzód.
c) Wnioskowanie wstecz sprawdza mniejszy zbiór faktów, aby dojść do rozstrzygnięć, ale jego wadą jest wychodzenie od hipotez.
d) Wnioskowanie wstecz może być efektywniejsze obliczeniowo, ponieważ może prowadzić do mniejszego kosztu pozyskiwania informacji ze środowiska.

6. Po co potrzebne jest wygładzanie (smoothing) i jak ono działa?
a) Wygładzanie sprowadza się do korekty oszacowań prawdopodobieństw, aby zwiększyć wpływ wybranych cech.
b) Wygładzanie opiera się na przyznaniu pewnej masy prawdopodobieństwa zdarzeniom występującym w danych testowych, a nieobecnym w danych treningowych.
c) Wygładzanie zapobiega generowaniu przez klasyfikator przypadkowo błędnych decyzji spowodowanych problemami z reprezentatywnością zbioru treningowego.
d) Metody opierają się na losowej korekcie rozkładu masy prawdopodobieństwa w celu zwiększenia prawdopodobieństwa dla zdarzeń nieobserwowanych w danych treningowych.

7. W jaki sposób konstrukcja drzewa decyzyjnego zapewnia budowę skutecznego zbioru reguł klasyfikacji?
a) Jako korzeń danego poddrzewa wybierany jest ten atrybut, który zwiększa stopień poinformowania w ramach podzbiorów obiektów treningowych wyznaczanych przez jego wartości.
b) W ramach konstrukcji drzewa preferowane są atrybuty o mniejszej liczbie wartości, a przez to dzielące dane treningowe na bardziej spójne podzbiory.
c) Poziom, na którym używamy danego atrybutu jest skorelowany z jego entropią w zbiorze danych uczących.
d) Algorytm oparty na współczynniku przyrostu informacji (gain ratio) zmniejsza tendencję do wcześniejszego wybierania atrybutów o dużej liczbie możliwych wartości.

8. Zaznacz prawdziwe stwierdzenia odnoszące się do uczenia opartego na pamięci (Memory-based learning, Instance-based Learning).
a) Operacje edycji obiektu w celu przekształcenia go do jednego lub kilku z zadanych wzorców mogą być podstawą decyzji w ramach uczenia opartego na pamięci (Memory-based Learning).
b) Autoregresywne trenowanie dużych generatywnych modeli językowych (LLM) jest rodzajem uczenia opartego na pamięci (Memory-based Learning).
c) Uczenie oparte na pamięci (Memory-based Learning) sprowadza się do uczenia się miary podobieństwa na podstawie danych.
d) Uczenie oparte na pamięci (Memory-based Learning) zwykle wymaga więcej danych treningowych niż algorytmy uczenia maszynowego oparte na indukcji.

9. Jak trenowane są sztuczne sieci neuronowe?
a) Dla zadanego wzorca wyjściowego wykonywana jest propagacja wsteczna przez sieć, aby policzyć sygnał wyjściowy i na jego podstawie oszacować różnicę od rzeczywistego oraz dostosować
b) Wartość błędu jest porównywana wstecz z wyjściem z każdego neuronu i na tej podstawie dopasowywane są jego wagi, aby zbliżać jego wyjście do odwrotności błędu.
a) Gradient funkcji straty jest wykorzystana do wyliczenia wpływu poszczególnych neuronów i następnie adekwatnej modyfikacji wag neuronów.
b) Zgodnie z regułą wstecznej propagacji błędu korekta wag neuronów z warstwy ukrytej zależy od wyliczonego wpływu na funkcję straty neuronów z następnej warstwy.

10. W jaki sposób uczy się agent w ramach schematu uczenia ze wzmocnieniem?
a) Agent wykonuje sekwencje akcji podążając zachłannie w kierunku rosnącego sygnału wzmocnienia i rozbudowuje swoją politykę opisującą znane sekwencje akcji.
b) Celem jest maksymalizacja wzmocnienia osiąganego dzięki wykonaniu akcji w stanie i uaktualnieniu jej wyniku.
c) Na zasadzie metod różnic czasowych (ang. temporal-difference learning method) koryguje oszacowania wartości stanu lub akcji w wyniku akcji zachłannych jednocześnie eksplorując działaniami losowymi.
d) Agent wykonuje losowe akcje eksplorujące i zbiera informacje statystyczne o zależnościach pomiędzy stanami.

11. Czy systemy typu RAG halucynują?
a) Bi-encoder i re-ranker, które stanowią większą część systemu RAG, nie generują halucynacji z definicji.
b) System RAG oparty jest na wyszukiwaniu odpowiedzi w treści dokumentów, więc pojęcie halucynacji nie ma zastosowania do niego.
c) Kombinacja bi-encoder i re-ranker skutecznie filtruje wszystkie halucynacje.
d) System RAG generuje odpowiedź na pytanie, a nie cytuje więc halucynacje są możliwe.

12. Wykorzystanie LLM - zaznacz prawidłowe stwierdzenia?
a) Technika ciągu myśli (chain of thought) ukierunkowana jest na sukcesywne przeprowadzenie LLM poprzez ciąg stanów sieci zwiększających prawdopodobieństwo poprawnej generacji.
b) Uczenie w kontekście (in-context learning) w ramach pobudzeń (prompts) umożliwia douczanie LLM do nowych umiejętności.
c) W oparciu o przykłady podane w pobudzeniu (a few-shot prompt) LLM uczy się na podstawie indukcji i wykonuje lepiej nowe zadanie.
d) Użycie przykładów negatywnych w ramach pobudzeń (prompts) typu a few-shot może skutkować zwiększeniem skuteczności wykonania zadania przez LLM.

13. Dlaczego perceptron wielowarstwowy (Multilayer Perceptron) jest również nazywany siecią w pełni połączoną?
a) Każdy neuron przekazuje informacje do każdego innego w sieci.
b) Sygnały przepływają z każdej warstwy do każdej pozostałej z pominięciem warstwy, z której pochodzi sygnał źródła.
c) Nazwa podkreśla fakt, że każdy neuron następnej warstwy obserwuje wszystkie neurony warstwy poprzedniej i w oparciu o mechanizm uwagi (ang. attention) wybiera najistotniejsze pobudzenia.
d) Ponieważ jest grafem acyklicznym łączącym wszystkie wejścia ze wszystkimi wyjściami o długości ścieżek równej liczbie warstw sieci.

14. Jaki jest porządek przypisania atrybutów do węzłów drzewa decyzyjnego?
a) Dowolny pod warunkiem wyboru atrybutów charakteryzujących się największą wartością InfoGain w całym zbiorze danych.
b) Pojedyncza ścieżka zawiera grupę atrybutów wyznaczoną algorytmem grupowania i dokonaną następnie nienadzorowaną selekcją atrybutów.
c) Porządek w każdej ścieżce drzewa (korzeń - liścia) wynika z redukcji niepewności.
d) Przypisanie atrybutów do węzłów wynika z nienadzorowanej oceny kontekstowej entropii krzyżowej.

15. Dlaczego nienadzorowane uczenie maszynowe działa i w jaki stopniu?
a) Nienadzorowane uczenie maszynowe eksploruje podobieństwa pomiędzy obiektami, aby dokonywać transferu własności lub określać klasy równoważności.
b) Nienadzorowane uczenie maszynowe działa w oparciu o transformację części atrybutów w klasy decyzyjne w oparciu o analizę korelacji.
c) Nienadzorowane uczenie maszynowe opiera się na rozszerzeniu danych etykietowanych w oparciu o grupowanie danych.
d) Nienadzorowane uczenie maszynowe działa jedynie wtedy, gdy wyniki grupowania danych są skorelowane z przyjętą hierarchia klas dla danych.

16. Wskaż prawdziwe stwierdzenie w odniesieniu do wykorzystania danych w uczeniu maszynowym:
e) k-krotna walidacja krzyżowa to testowanie klasyfikatora na k różnych zbiorach z k różnych źródeł
f) Do poprawnego przeprowadzania całości procesu uczenia z nauczycielem potrzebny jest podział danych na trzy zbiory
g) Powtarzanie cykli uczenia po tym jak wynik się już ustabilizował powoduje nadmierne dopasowanie do danych.
h) k krotna walidacja krzyżowa gwarantuje uniknięcie efektu nadmiernego dopasowania do danych.

17. Na czym polega algorytm planowania częściowego porządku?
a) Na hierarchicznym podziale problemu na obszary lokalnych podplanów, które są potem łączone.
b) Na braku rozróżnienia akcji, które są generowane dla tych samych operatorów.
c) Plan częściowego porządku dopuszcza sprzeczne sekwencje akcji, gdzie sprzeczności są rozstrzygane później poprzez dodatkowe przeszukiwanie.
d) Na wykorzystaniu w reprezentacji planu jedynie niezbędnych ograniczeń.

18. Jakie są prawdziwe własności funkcji oceniającej w algorytmach grania w gry logiczne?
a) Funkcja oceniająca musi być zgodna z funkcją wypłaty dla węzłów końcowych oraz estymować ją dla wszystkich stanów pośrednich.
b) Musi zwrócić 0 dla węzła końcowego drzewa gry i być zgodna z funkcją wypłaty dla pozostałych
c) Funkcja oceniająca to funkcja heurystyczna kosztu wygrania w jednym ruchu
d) Funkcja oceniająca to dowolna funkcja liniowa zbioru cech opisujących stan gry

19. Jakie typy heurystyk można wykorzystać w rozwiązywaniu problemów z ograniczeniami?
a)
b) Heurystykę najszybszego ograniczenia wybierającą zmienną o najniższej możliwej wartości
c) Heurystykę podziału dziedziny zmiennej, który maksymalizuje zysk informacyjny (InfoGain).
d) Heurystykę najbardziej ograniczającej zmiennej, która opiera się na największej liczbie wychodzących ograniczeń.
e) Heurystykę transformacji grafu ograniczeń do grafu binarnego poprzez wprowadzenie dodatkowych zmiennych.

20. Kiedy algorytm przeszukiwania przestrzeni stanów oparty wyłącznie na heurystyce jest kompletny i optymalny?
a) Gdy heurystyka jest akceptowalna i zwraca zero dla stanów celu.
b) Kiedy heurystyka daje wartości zdążające asymptotycznie do zera wraz z długością ścieżki.
c) Gdy heurystyka jest wystarczająco optymistyczna.
d) Nigdy, ponieważ bierze pod uwagę tylko koszt estymowany przez heurystykę, a nie bierze pod uwagę kosztu całkowitego dotarcia do stanu.