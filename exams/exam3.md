### Zestaw 3 (Polska Wersja B)

1. Wskaż prawdziwe stwierdzenia w odniesieniu do niepoinformowanych algorytmów przeszukiwania.
a) Algorytm przeszukiwania w głąb nie może być kompletny i optymalny dla dużych danych
b) Algorytm przeszukiwania jest mało praktyczny, ponieważ nie jest kompletny i optymalny przy częstych zmianach w kolejce węzłów do rozwinięcia
c) Wszystkie algorytmy przeszukiwania można wyprowadzić z jednego schematu poprzez zmianę porządku w kolejce węzłów do rozwinięcia.
d) Algorytm iteracyjnego przeszukiwania w głąb jest kompletny i optymalny dzięki wprowadzonej heurystyce wyboru węzła do rozwinięcia.

2. Rozwiązywanie problemów z ograniczeniami - wskaż prawidłowe stwierdzenia
a) Zastosowanie heurystyk w algorytmie przeszukiwania przestrzeni wartości zmiennych nie poprawia jego złożoności pesymistycznej, a jedynie średnią
b) Rozwiązanie problemu opiera się albo na algorytmie przeszukiwania z nawrotami z wykorzystaniem heurystyk, albo na propagacji ograniczeń w celu zbudowania kompletnego podstawienia
c) Algorytm rozwiązywania problemu realizuje schemat przeszukiwania z nawrotami i wykorzystuje analizę struktury grafu ograniczeń (inaczej węzłów).
d) Celem jest zbudowanie spójnego grafu ograniczeń określającego rozwiązania jako łańcuchy węzłów.

3. Algorytm obcinania Alfa-Beta do grania w gry logiczne - wskaż prawdziwe stwierdzenia
a) Algorytm obcinania alfa-beta poprawia złożoność algorytmu min-max dwukrotnie w pesymistycznym przypadku.
b) Złożoność algorytmu alfa-beta nie jest lepsza niż min-max w pesymistycznym przypadku i nie zależy od jakości heurystycznej funkcji ewaluacji stanu gry.
c) Parametry alfa i beta określają wartości maksymalne i minimalne dla bezpośredniego poddrzewa dla analizowanego właśnie węzła stanu drzewa gry.
d) Parametry alfa i beta reprezentują wartości funkcji ewaluacji zbierane dla kolejnych poziomów rozwinięcia drzewa gry w celu wyznaczenia punktów przerwania.

4. Dlaczego w konstrukcji planu pojawiają się zagrożenia i jak sobie z nimi radzić?
a) Zagrożenia wynikają z negatywnych efektów realizacji poszczególnych operatorów i wymagają wprowadzania dodatkowych ograniczeń porządku linearnego.
b) Wynikają z niepełnej specyfikacji operatorów skutkującej niejednoznacznością efektu ich użycia.
c) Relacje przyczynowe wynikające z definicji operatorów mogą prowadzić do cykli w realizacji planu.
d) Zagrożenia wynikają z możliwego braku dostępności zasobów w trakcie realizacji planu i wymagają wprowadzania do planu możliwości opóźnienia realizacji akcji.

5. Wskaż prawdziwe stwierdzenia odnoszące się do sieci semantycznych jako reprezentacji wiedzy.
a) Zwiększenie zbioru różnych relacji używanych w sieci semantycznej prowadzi do zwiększenia jest siły ekspresji i użyteczności.
b) Sieć semantyczna w ogólnej postaci etykietowanego grafu nie zapewnia reprezentacji wiedzy opartej na logice.
c) Wiedzę zapisaną w postaci tekstowej zawsze możemy zapisać automatycznie w postaci sieci semantycznej - różnią się tylko formatem zapisu.
d) Za pomocą trójek (Obiekt, Atrybut, Wartość) można wyrazić relacje o dowolnej krotności (liczbie argumentów).

6. W jaki sposób działa wytrenowany naiwny klasyfikator Bayesowski?
a) Decyzję opiera na wykorzystaniu estymatów warunkowych prawdopodobieństw cech klasyfikowanego obiektu względem klas.
b) Na podstawie obiektu do klasyfikacji wylicza estymaty warunkowego wystąpienia poszczególnych klas pod warunkiem zaistnienia tego obiektu.
c) W prosty sposób mnoży oszacowane prawdopodobieństwa warunkowego wystąpienia poszczególnych cech.
d) Wykorzystuje naiwne założenia upraszczające do policzenia warunkowego prawdopodobieństwa kompleksu cech w oparciu o estymacja z próbki (maximum likelihood estimates).

7. W jaki sposób i w jakim zakresie drzewo decyzyjne może działać dla danych numerycznych (ciągłych)?
a) Dane numeryczne mogą być potraktowane jak symboliczne, jeżeli liczba możliwych wartości jest ograniczona dla atrybutu.
b) Przestrzeń wartości atrybutu numerycznego musi zostać skwantowana do skończonej liczby przedziałów w oparciu o zysk informacyjny dla klasyfikacji.
c) Przestrzeń wartości atrybutu numerycznego musi zostać skwantowana do równomiernego rozkładu wartości z doborem rytmu na podstawie maksymalizacji korelacji z rozkładem klasy decyzyjnej w danych treningowych.
d) Do atrybutu musimy przypisać zbiór przedziałów jego wartości, w celu powiązania łuków w drzewie z zachłanną heurystyką zysku informacyjnego.

8. Algorytm k najbliższych sąsiadów (k-Nearest-Neighbour, k-NN)
a) Większym problemem jest zbyt mała niż zbyt duża liczba atrybutów w opisie wzorców.
b) Algorytm k-NN wylicza centroid z k-najbardziej podobnych przypadków do klasyfikowanego przypadku x, aby podjąć decyzję na podstawie podobieństwa x do centroidu.
c) Aby zmniejszyć wpływ różnych zakresów atrybutów można powiększyć liczbę k rozpatrywanych obiektów odniesienia i dzięki temu uzyskać lepszą normalizację wartości atrybutów.
d) Podejmuje decyzję na podstawie podobieństwa obiektu klasyfikowanego x do podobnych do niego obiektów wzorcowych.

9. Do czego służy i jak działa Adam Optimiser?
a) Kontroluje i automatycznie adoptuje współczynniki prędkości uczenia, aby dostosować proces uczenia sieci do danych.
b) Jest to algorytm stosowany do regularyzacji struktury sieci neuronowej dopasowując jej strukturę do zadań treningu.
c) Kontroluje poziom dropout, aby wygładzić przebieg procesu uczenia i jego zbieżność.
d) Służy do optymalizacji poziomów wyjścia z warstwy softmax, tak aby uzyskać lepszy rozkład prawdopodobieństwa.

10. Czego uczy się agent stosujący algorytm Q-learning i w jaki sposób?
a) Każda para stan - akcja musi być wybrana nieskończoną liczbą razy, aby algorytm zadziałał poprawnie.
b) Uczy się funkcji wartości akcji w stanie poprzez zastosowanie metod różnic czasowych (ang. temporal-difference learning method) i zachłanną estymację zdyskontowanych przyszłych wzmocnień.
c) Wybiera akcje zachłannie (z prawdopodobieństwem 1-ε), aby estymować wstecz wartości poprzednich akcji.
d) Uczy się polityki (ang. policy) na podstawie wartości akcji przy za założeniu, że optymalna polityka jest tożsama z zachłanną.

11. Czy re-ranker może być zaimplementowany przy pomocy generatywnego modelu językowego LLM-a?
a) LLM może być użyty jako re-ranker do selekcji dokumentów w systemie RAG.
b) Nie, ponieważ re-ranker musi umożliwiać przetworzenie całej kolekcji dokumentów off-line w celu jej poindeksowania.
c) LLM byłby bardzo drogim rozwiązaniem jako re-ranker, dlatego stosuje się modele typu BERT.
d) Nie, ponieważ LLM nie umożliwia jednoczesnego przetwarzania pytania i dokumentu.

12. Która z faz trenowania LLM jest najbardziej kosztowna obliczeniowo?
a) Faza wychowania (alignment) ponieważ wymaga zaangażowania kilku pomocniczych modeli i wykorzystuje porównywanie preferencji.
b) Faza dostrajania (fine-tuning) ponieważ opiera się na uczeniu z nadzorem i dokładnym porównaniu wyników z dziesiątkami tysięcy wzorów.
c) Faza pre-trenowania (pre-training) jest oparta na prostym mechanizmie nienadzorowanego ucznia autoregresywnego i jest najbardziej kosztowna obliczeniowo.
d) Faza dostrajania (fine-tuning) oparta jest na wnikliwym porównaniu rezultatów ze wzorcami dla setek tysięcy przykładów, ale jest kilka rzędów tańsza obliczeniowo niż faza pretrenowania (pre-training).

13. W jaki sposób trening sieci neuronowej zmienia ją pod określone zadania?
a) Sieć pozostaje taka sama, np. nie zmienia się liczba neuronów oraz ich typ, zostaje jedynie przeorganizowana struktura sieci, w tym zmieniają się położenia wybranych neuronów, zgodnie z poszczególnymi ścieżkami decyzyjnymi.
b) W wyniku treningu w ramach sieci neuronowej tworzą się ścieżki aktywacji związane z rozpoznawaniem poszczególnych klas w trakcie użycia sieci.
c) Trening sieci powoduje, że parametry sieci dostrajają się gradientowo do rozkładu prawdopodobieństwa typu softmax skorelowanego z zadanym zbiorem klas.
d) W wyniku treningu dostosowywane są połączenia pomiędzy neuronami, a nawet wygaszane niektóre, dzięki zmianie wag i rozkładu wartości generowanych na wyjściach.

14. Jak działa drzewo decyzyjne - zaznacz prawidłowe stwierdzenie:
a) Do węzła drzewa przypisana jest alternatywa wartości atrybutów jako test.
b) Węzły drzewa są równoważne dysjunkcji (OR) testów atrybutów, gdy są odczytane według kolejności wzdłuż ścieżki decyzyjnej
c) Decyzje w węźle są podejmowane według dopasowanie klasyfikowanego obiektu do wartości atrybutu przypisanego do tego węzła.
d) W przypadku braku testu dla wartości atrybutu w węźle wykonywany jest nawrót do węzła rodzica.

15. Co lepiej działa w algorytmach wnioskowania na podstawie przypadków: miara podobieństwa czy odległości przetwarzanych obiektów?
a) Przyjęta miara powinna umożliwić określenie pozytywnej korelacji z przenoszeniem interesujących nas własności z jednych obiektów na drugie.
b) Podobieństwo i odległość są tym samym tylko z rozpatrywane z różnych punktów widzenia: maksymalizacji i minimalizacji.
c) Miara podobieństwa pozwala na lepsze niż miara odległości dopasowanie przypadku przetwarzanego do przypadków zapamiętanych.
d) Miara podobieństwa umożliwia określenie atrybutów współdzielonych i różnicujących, podczas gdy miara odległości wskazuje tylko na różnice.

16. Program wykazuje zdolność do automatycznego uczenia się, gdy (wybierz jedną właściwą odpowiedź)
a) Umożliwia zmianę procedury działania w oparciu o zebrane doświadczenia.
b) Wykazuje zdolność do autonomicznej zmiany na podstawie doświadczeń w sposób poprawiający wynik jego działania.
c) Wykorzystuje zasadę indukcji do wydobywania wiedzy w postaci reguł decyzyjnych z prezentowanych danych.
d) Reaguje autonomicznie na obserwowane doświadczenia zmieniając swój stan.

17. Czy różnią się algorytmy planowania od heurystycznego przeszukiwania przestrzeni stanów?
a) To algorytmy heurystycznego przeszukiwania oparte na heurystyce grafu porządku częściowego.
b) Algorytmy planowania nie budują kompletnego grafu przejścia od stanu początkowego do końcowego, a jedynie las grafów częściowych.
c) Algorytmy planowania wykorzystują wiedzę z symbolicznej reprezentacji operatorów zmiany stanu.
d) Algorytmy planowania budują graf akcji deterministycznie i stosują heurystyki później do linearyzacji grafu porządku częściowego do końcowego grafu.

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