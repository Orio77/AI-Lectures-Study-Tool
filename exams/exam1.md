### Zestaw 1 (Angielski)

1. When is it worth using a bidirectional breadth-first search algorithm?
a) When we know that there is a suitably short path between the initial and final state in the state space search graph.
b) When breadth-first search consumes too much memory to find a solution.
c) This algorithm is always slower than breadth-first search because it expands two search graphs.
d) When we have deterministically reversible operators and a very efficient hash function for states.

2. How can the training process of a neural network be controlled to ensure the best outcome of this process?
e) The Adam algorithm can be used to control the dynamic adjustment of the learning rate by normalising using the variance of the error gradients.
f) In the early epochs of learning, the optimisation of the learning rate or momentum value should be based on the limited use of validation data.
g) Using the Adam algorithm to initialise the weights of the network and further control the error gradients using dropout neurons.
h) The key is the initialisation of weight values before starting the learning process, so a level of 80% of previously determined values from prior training should be applied.

3. Alpha-beta pruning algorithm – mark one true statement:
a) Alpha is currently the lowest value of the move evaluation at the level of the previous move.
b) Beta is currently the lowest considered value of the situation on the board.
c) It uses a heuristic evaluation function to assess paths in the game tree to skip those that are less promising.
d) Alpha-beta transforms the Min-max algorithm into a heuristic search algorithm for move sequences.

4. Define the characteristics of the following environment for an agent supporting a tourist in planning a city tour and continuously adjusting the plan to the changing wishes of the tourist and the situation during the trip:
e) accessible, nondeterministic, dynamic, non-episodic.
f) inaccessible, nondeterministic, dynamic, non-episodic.
g) inaccessible, deterministic, dynamic, episodic.
h) inaccessible, nondeterministic, static, non-episodic.

5. k-nearest neighbours (k-NN) classification algorithm – mark the correct statement:
a) It is an unsupervised machine learning algorithm that generates groups of k nearest objects.
b) It uses the k nearest objects to classify an object according to the dominant pattern.
c) It stops working for values of k less than 3.
d) It assigns an object to class A when there are k close objects, all of class A.

6. What is the role of constraint propagation in constraint satisfaction problem solving algorithms?
e) Constraint propagation means collectively applying heuristics to determine the most promising search directions.
f) The goal of constraint propagation is to identify the deep cause of the need to backtrack during the search.
g) The constraint propagation phase precedes searching and leads to a reduction in problem complexity.
h) Constraint propagation is a recursive process controlled by a directed constraint graph and leads to narrowing the domains of variables.

7. Min-max algorithm for playing logical games – indicate the true statements:
i) The heuristic evaluation function of the game state must be consistent with the payoff function.
j) It works well only when it is possible to fully expand the game tree, i.e., to terminal states.
k) The heuristic evaluation function of the game state should return values of estimated winnings from the perspective of each opponent according to the given level of the game tree.
l) The game tree is expanded according to the values of the heuristic evaluation function for the next nodes: from the best (max) to the least promising (min).

8. How does variable unification work within planning algorithms?
e) Unification of variables from preconditions results in transferring symbolic expressions to effects and the final state.
f) Unification finds such substitutions of values for variables that all predicates are satisfied.
g) Unification means reducing expressions to syntactically identical forms and propagating changes through variables.
h) Unification allows for delayed determination of the meaning of variables and their chaining in matching.

9. How is an object described by a vector of attributes and their values classified using a decision tree?
e) Attributes are analysed according to the values of the InfoGain measure normalised by the entropy of the class distribution.
f) If there is no node corresponding to a specific attribute and its specific value, the decision tree does not classify that object.
g) The vector of attributes is compared with the characteristic vector of the node, and the calculated value of the measure determines further processing.
h) For the attribute assigned to a given node of the tree, the InfoGain measure is calculated for each of its values, and the highest value is selected.

10. Indicate the true statements regarding knowledge representation based on logic.
m) Cause-and-effect relationships, as well as the temporal sequence of events, can be presented using logical implication.
n) A logical statement based on implication for a false premise is always true.
o) Inference schemes in logical deduction are based on the degree of matching facts to premises.
p) In the case of a chain of logical deduction, such as p1→q1; q1→q2; q2→q3, we can infer both forward and backward.

11. What does feature selection give us, and how can it be realised?
a) Feature selection is done by calculating associative measures on a possibly complete dataset to reduce statistical error in exploring associations.
b) Feature selection can lead to improved classifier performance by eliminating informationally redundant features.
c) Selection can lead to a reduction in the amount of training data needed by decreasing the complexity of estimated probabilities within the classifier.
d) Selection is based on measures of association or correlation between the distribution of the feature occurrences and the decision class.

12. Indicate the true statements regarding the functioning of decision trees.
e) Attributes assigned to nodes closer to the root of the tree have greater weight and more strongly influence the tree's decision.
f) During classification, the algorithm moves between individual nodes according to the estimated probability of a certain value of the attribute assigned to the given source node.
g) A decision tree does not define how to proceed in the absence of a value for a certain attribute in the training data, and this requires the application of some heuristics.
h) The choice of the path leaving a given node is determined by the distribution of entropy of the various values of the attribute.

13. k-means clustering algorithm – select the correct statements:
e) Proper initialisation of the initial centroid settings is crucial for obtaining good results.
f) Each run of the algorithm can yield different results with the same value of k.
g) The number of clusters obtained as a result of the algorithm's operation must be predetermined and cannot be established automatically.
h) It requires smoothing the values of individual attributes to improve the distribution of centroids in the algorithm's initialisation.

14. What are the consequences of overfitting a neural network, and how can they be prevented?
e) To reduce overfitting, randomly selected neurons can be dropped during individual learning iterations.
f) The neural network has too many active parameters and consequently generates many competing and often incorrect solutions.
g) To reduce overfitting, the size of the hidden layer should be increased by adding additional neurons and repeating the learning process with random changes in the positions of the new neurons.
h) During training, random changes can be introduced into the data to adapt the network to the non-determinism of the world.

15. What is the difference between Reinforcement Learning and supervised learning?
a) In supervised learning, there are positive and negative examples, while reward is always a scalar value greater than zero and expresses the success of actions over time.
b) The reward signal does not describe the outcome of each action.
c) In supervised learning, information from the teacher (or from annotations) serves as a pattern for the outcome of each action, while reward is general information about the direction of actions.
d) Patterns in supervised learning do not inform about errors in action, while reward can be both positive and negative.

16. Mark the true statements regarding a generative agent (LLM-based agent)?
e) All of the agent's knowledge is stored in the parameters of its internal LLM.
f) The memory module constitutes a RAG system with a dynamic document database.
g) Effectors are parts of the prompt related to specific function calls.
h) Observations of the state of the environment are provided in the form of textual descriptions.

17. Training large generative language models (LLMs) – mark the correct statements:
i) Autoregressive training of the language model can also be based on data used for its alignment.
j) Fine-tuning involves weakly supervised retraining of the model to prompts characteristic of a given domain.
k) The model's skills are the result of its fine-tuning within supervised learning.
l) The model alignment process directs the models towards generations preferred by humans.

18. Which of the statements regarding the division of the dataset is true?
i) The dataset is divided into two basic sets: a training set and a test set for final verification.
j) K-fold cross-validation divides n datasets from different sources into k-1 subsets for training and 1 for testing.
k) The dataset is divided into subsets to separate the data and take into account the fact that training/test examples are not independent of hypotheses.
l) The development set (devset) is iteratively extracted k times from the training set.

19. What are threats in a partially ordered planning algorithm?
i) A threat is the absence of a path for a specific unification of the initial values of variables.
j) Threats arise when subgraphs sharing critical nodes of these subtrees appear in the partial order graph.
k) We speak of a threat when the number of unmet goal requirements begins to exceed the number of operators that have not yet been used in the plan.
l) A threat is the lack of linear constraints for actions that remove state elements that are the basis for causal constraints.

20. How does constraint propagation affect the efficiency of constraint satisfaction problem-solving algorithms?
m) Constraint propagation dynamically reduces the effective size of variable domains.
n) It is an alternative approach to backtracking search based on heuristic forward searching.
o) Constraint propagation shifts the search to the level of local operations within the variable domain.
p) It breaks the problem into independent subproblems of constraint solving within individual pairs variables.