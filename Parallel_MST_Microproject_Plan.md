# Microproject: Parallel Minimum Spanning Tree Using Prim's/Kruskal's

## 1. Project Title

**Parallel Minimum Spanning Tree (MST) using Prim's/Kruskal's — Union-Find with Synchronized Merges**

---

## 2. Project Overview

This microproject implements a Minimum Spanning Tree (MST) algorithm for a weighted, undirected graph and explores how parts of the computation can be executed in parallel.

The main focus is **Kruskal's algorithm with a Union-Find (Disjoint Set Union / DSU) data structure**, where multiple threads process candidate edges and the operations that merge two components are synchronized to avoid race conditions.

The project can also include **Prim's algorithm as a sequential baseline** for comparison.

### Main idea

Given a connected weighted graph:

- Each vertex represents a node.
- Each edge has a weight/cost.
- The MST connects all vertices with the minimum possible total edge weight.
- Kruskal's algorithm sorts edges by weight and repeatedly joins different connected components.
- Union-Find efficiently detects whether adding an edge creates a cycle.
- In the parallel version, multiple threads examine edges concurrently.
- Because multiple threads may try to modify the same Union-Find structure, the merge operation must be synchronized.

---

## 3. Problem Statement

Traditional MST algorithms process many graph operations sequentially. For large graphs, processing every candidate edge one at a time can become expensive.

The objective of this project is to:

1. Implement a normal MST algorithm.
2. Implement Kruskal's algorithm using Union-Find.
3. Parallelize the edge-processing portion of Kruskal's algorithm.
4. Protect concurrent Union-Find merge operations using synchronization.
5. Compare sequential and parallel execution.
6. Verify that the resulting spanning tree is valid and has the expected minimum cost.

---

## 4. Objectives

### Primary Objectives

- Understand Minimum Spanning Trees.
- Implement Kruskal's algorithm.
- Implement Union-Find / DSU.
- Understand concurrency and parallel processing.
- Implement synchronized component merges.
- Measure execution time.
- Compare sequential and parallel approaches.

### Secondary Objective

Implement Prim's algorithm as an additional baseline and compare:

- Prim's sequential execution.
- Kruskal's sequential execution.
- Parallel Kruskal's execution.

---

## 5. Recommended Technology

For a college microproject, **C++ with OpenMP** is recommended because it makes thread-based parallelism straightforward.

### Software

- C++17 or later
- GCC / MinGW
- OpenMP
- VS Code / Code::Blocks / Visual Studio
- Git/GitHub (optional)

### Why C++ + OpenMP?

OpenMP provides simple APIs for:

- Creating threads
- Parallel loops
- Synchronization
- Critical sections
- Measuring execution time

---

# 6. Core Concepts

## 6.1 Minimum Spanning Tree

For a connected, weighted, undirected graph, an MST is a set of edges that:

- Connects every vertex.
- Contains exactly `V - 1` edges.
- Contains no cycle.
- Has minimum possible total weight.

If the graph has `V` vertices, the MST contains:

```text
V - 1 edges
```

---

## 6.2 Kruskal's Algorithm

Basic steps:

1. Sort all edges according to weight.
2. Initially, every vertex is its own component.
3. Select the smallest remaining edge.
4. Check whether its two endpoints belong to different components.
5. If they are different, add the edge to the MST.
6. Merge the two components.
7. Continue until the MST contains `V - 1` edges.

### Complexity

Sorting dominates the sequential algorithm:

```text
O(E log E)
```

where:

- `V` = number of vertices
- `E` = number of edges

---

## 6.3 Union-Find / Disjoint Set Union

Union-Find maintains a collection of disjoint sets.

It mainly provides two operations:

### Find

Determines the representative/root of a vertex.

```text
find(x)
```

### Union

Merges two different sets.

```text
union(x, y)
```

Use:

- Path compression
- Union by rank or size

to make these operations very efficient.

With both optimizations, the amortized complexity is approximately:

```text
O(alpha(V))
```

per operation, where `alpha` is the inverse Ackermann function.

---

# 7. Why Synchronization Is Required

This is the most important part of the microproject.

Suppose two threads simultaneously process:

```text
Edge A: 1 -- 2
Edge B: 1 -- 3
```

Both threads may call:

```text
find()
union()
```

on the same Union-Find structure.

Without synchronization, one thread may read or modify the parent array while another thread is modifying it.

This can cause:

- Race conditions
- Incorrect parent values
- Incorrect component detection
- Duplicate/invalid MST edges
- Incorrect MST cost
- Program crashes in poorly designed implementations

Therefore, the **merge operation must be protected**.

---

# 8. Important Parallelization Design

Do not simply put `#pragma omp parallel for` around the complete normal Kruskal loop.

A naïve implementation such as:

```cpp
#pragma omp parallel for
for (...) {
    if (find(u) != find(v)) {
        unite(u, v);
    }
}
```

is unsafe because multiple threads can simultaneously modify the Union-Find structure.

Instead, use a controlled design.

## Recommended approach

### Stage 1 — Sort edges

Sort the complete edge list sequentially.

```text
Sort edges by weight
```

This provides the correct Kruskal ordering.

### Stage 2 — Divide candidate edges

Divide the sorted edge list among multiple threads.

```text
Thread 1 -> edges 0 ... k
Thread 2 -> edges k ... 2k
Thread 3 -> edges 2k ... 3k
...
```

### Stage 3 — Concurrent candidate processing

Each thread examines its assigned edges.

### Stage 4 — Synchronized merge

Whenever a thread needs to merge two components:

```text
LOCK
    find(u)
    find(v)
    if roots are different:
        union(u, v)
        add edge to MST
UNLOCK
```

In OpenMP this can be implemented using:

```cpp
#pragma omp critical
{
    // find
    // union
    // MST insertion
}
```

The critical section must contain the complete read-check-update sequence so that the decision and merge are atomic with respect to other threads.

---

# 9. Important Correctness Issue

A completely arbitrary parallel processing order of Kruskal edges can produce a **spanning tree that is not the true MST**.

Therefore, the project should explicitly discuss this.

The safest implementation for a microproject is:

### Parallel candidate discovery + synchronized ordered commit

1. Keep the edges sorted by weight.
2. Process candidate edges in parallel.
3. Ensure the final union/commit respects the sorted Kruskal order.
4. Synchronize updates to the shared DSU.
5. Stop after `V - 1` successful merges.

Another practical option is to create thread-local candidate edges first and then perform their union operations in sorted order.

This gives a much stronger correctness argument than allowing threads to commit arbitrary edges.

---

# 10. Suggested Project Architecture

```text
                 Input Graph
                      |
                      v
             Edge List Creation
                      |
                      v
               Sort by Weight
                      |
          +-----------+-----------+
          |                       |
          v                       v
    Sequential MST          Parallel MST
          |                       |
       Kruskal               Threads
          |                       |
      Union-Find          Candidate Edges
          |                       |
          |                Synchronized
          |                    Union
          |                       |
          +-----------+-----------+
                      |
                      v
                 MST Result
                      |
                      v
              Correctness Check
                      |
                      v
              Performance Report
```

---

# 11. Project Modules

## Module 1 — Graph Input

Accept:

```text
Number of vertices
Number of edges
Edges
```

Example:

```text
5 7

0 1 10
0 2 6
0 3 5
1 3 15
2 3 4
2 4 8
3 4 7
```

Each edge contains:

```cpp
struct Edge {
    int u;
    int v;
    int weight;
};
```

---

## Module 2 — Sequential Kruskal

Implement the standard algorithm first.

Pseudo-code:

```text
Kruskal(Graph):
    sort all edges by weight

    initialize Union-Find

    for each edge (u, v, w):
        if find(u) != find(v):
            union(u, v)
            add edge to MST

        if MST has V - 1 edges:
            break

    return MST
```

---

## Module 3 — Union-Find

Create:

```cpp
class UnionFind {
private:
    vector<int> parent;
    vector<int> rank;

public:
    int find(int x);
    bool unite(int x, int y);
};
```

Use:

```text
Path Compression
Union by Rank
```

---

## Module 4 — Parallel Kruskal

Use OpenMP.

Basic structure:

```cpp
#pragma omp parallel
{
    int thread_id = omp_get_thread_num();

    // Determine the range assigned to this thread

    for (...) {
        // Examine candidate edge

        // Shared DSU update must be synchronized
        #pragma omp critical
        {
            // find
            // union
            // add to MST
        }
    }
}
```

Do not assume this simple version automatically has the same MST as sequential Kruskal. The implementation should enforce an ordered commit strategy or otherwise explain and validate the parallelization method.

---

# 12. Prim's Algorithm

Prim's algorithm can be implemented as a baseline.

Basic steps:

1. Select a starting vertex.
2. Mark it as part of the MST.
3. Find the minimum-weight edge connecting the MST to an unvisited vertex.
4. Add that vertex and edge.
5. Repeat until all vertices are included.

Basic complexity using an adjacency matrix:

```text
O(V²)
```

Using a priority queue and adjacency list:

```text
O(E log V)
```

For this microproject, Prim's main purpose is **comparison and validation**, while synchronized parallel Union-Find is the main research/implementation focus.

---

# 13. Input Dataset

Use several graph sizes.

### Small

```text
V = 10
E = 20
```

### Medium

```text
V = 1,000
E = 5,000
```

### Large

```text
V = 10,000
E = 50,000
```

### Extra Large

```text
V = 50,000
E = 250,000
```

The exact sizes depend on your computer.

For meaningful performance comparison, generate graphs programmatically rather than manually entering hundreds of edges.

---

# 14. Random Graph Generator

Create a function such as:

```cpp
vector<Edge> generateGraph(int V, int E);
```

Generate:

```text
u = random vertex
v = random vertex
weight = random positive value
```

Avoid:

```text
u == v
```

Optionally ensure that the graph is connected by first generating a random spanning tree and then adding random edges.

This is important because MST algorithms require a connected graph if you want an MST covering all vertices.

---

# 15. Correctness Verification

Every result must be verified.

Check:

### Check 1

MST contains:

```text
V - 1 edges
```

### Check 2

The graph is connected.

### Check 3

The MST contains no cycle.

### Check 4

Calculate total MST weight.

### Check 5

Compare parallel result with sequential Kruskal.

For every test graph:

```text
Sequential Kruskal weight
=
Parallel Kruskal weight
```

Ideally also compare with Prim's result:

```text
Kruskal weight
=
Parallel Kruskal weight
=
Prim weight
```

If the weights differ, the parallel algorithm is not correctly preserving MST semantics.

---

# 16. Performance Measurement

Measure execution time using:

```cpp
omp_get_wtime()
```

Example:

```cpp
double start = omp_get_wtime();

kruskal(graph);

double end = omp_get_wtime();

cout << "Time: " << end - start << " seconds";
```

Measure:

- Prim's time
- Sequential Kruskal time
- Parallel Kruskal time

Use multiple thread counts:

```text
1 thread
2 threads
4 threads
8 threads
```

Only use thread counts supported by your machine.

---

# 17. Metrics to Calculate

## Execution Time

```text
Time = end_time - start_time
```

## Speedup

```text
Speedup = Sequential Time / Parallel Time
```

Example:

```text
Sequential = 4.0 sec
Parallel   = 2.0 sec

Speedup = 4.0 / 2.0
        = 2.0x
```

## Efficiency

```text
Efficiency = Speedup / Number of Threads
```

For 4 threads:

```text
Efficiency = 2.0 / 4
           = 0.5
           = 50%
```

---

# 18. Expected Results

Create a table like:

| Vertices | Edges | Algorithm | Threads | Time | MST Weight |
|---:|---:|---|---:|---:|---:|
| 1000 | 5000 | Prim | 1 | ... | ... |
| 1000 | 5000 | Kruskal | 1 | ... | ... |
| 1000 | 5000 | Parallel Kruskal | 2 | ... | ... |
| 1000 | 5000 | Parallel Kruskal | 4 | ... | ... |
| 1000 | 5000 | Parallel Kruskal | 8 | ... | ... |

Repeat for larger datasets.

---

# 19. Graphs for the Report

Create at least these charts:

## Chart 1 — Execution Time

X-axis:

```text
Number of threads
```

Y-axis:

```text
Execution time
```

## Chart 2 — Speedup

X-axis:

```text
Number of threads
```

Y-axis:

```text
Speedup
```

## Chart 3 — Dataset Scaling

X-axis:

```text
Number of edges
```

Y-axis:

```text
Execution time
```

These charts make the project much stronger during evaluation.

---

# 20. Suggested Folder Structure

```text
parallel-mst/
│
├── README.md
├── report/
│   └── microproject_report.md
│
├── src/
│   ├── main.cpp
│   ├── graph.cpp
│   ├── graph.h
│   ├── union_find.cpp
│   ├── union_find.h
│   ├── kruskal.cpp
│   ├── kruskal.h
│   ├── prim.cpp
│   ├── prim.h
│   ├── parallel_kruskal.cpp
│   └── parallel_kruskal.h
│
├── data/
│   ├── small.txt
│   ├── medium.txt
│   └── large.txt
│
├── results/
│   ├── results.csv
│   └── charts/
│
└── docs/
    └── algorithm.md
```

For a very small college project, everything can also be kept in:

```text
main.cpp
```

and separated later if needed.

---

# 21. Development Steps

Follow this order.

## Step 1 — Understand MST

Study:

- Graph
- Weighted graph
- Spanning tree
- MST
- Cycle
- Connected components

## Step 2 — Implement Union-Find

Implement:

```text
find()
union()
```

Test it independently.

## Step 3 — Implement Kruskal

Run it on a small graph.

Verify the MST manually.

## Step 4 — Implement Prim

Use the same graph.

Verify:

```text
Prim MST weight == Kruskal MST weight
```

## Step 5 — Generate Large Graphs

Create random connected graphs.

## Step 6 — Add OpenMP

Compile with OpenMP.

For GCC:

```bash
g++ -O2 -fopenmp src/main.cpp -o mst
```

Run:

```bash
./mst
```

On Windows MinGW:

```bash
g++ -O2 -fopenmp main.cpp -o mst.exe
```

Then:

```bash
mst.exe
```

## Step 7 — Implement Parallel Edge Processing

Divide candidate edges among threads.

## Step 8 — Synchronize DSU Merges

Protect the entire check-and-merge operation.

Conceptually:

```text
lock
    find u
    find v

    if different:
        union
        add edge
unlock
```

## Step 9 — Preserve Kruskal Correctness

Do not allow arbitrary thread scheduling to decide which heavier edge is accepted before a lighter edge.

Use an ordered commit mechanism or a parallel Kruskal design that preserves the necessary weight ordering.

## Step 10 — Benchmark

Run:

```text
1 thread
2 threads
4 threads
8 threads
```

## Step 11 — Verify

For every dataset:

```text
Prim weight
Kruskal weight
Parallel Kruskal weight
```

must agree.

## Step 12 — Prepare Report

Include:

- Introduction
- Problem statement
- Objectives
- Literature/background
- Algorithms
- System design
- Parallelization method
- Synchronization mechanism
- Implementation
- Experimental setup
- Results
- Graphs
- Advantages
- Limitations
- Future scope
- Conclusion
- References

---

# 22. Report Structure

## Chapter 1 — Introduction

Explain:

- Graph algorithms
- MST
- Need for efficient computation
- Parallel computing

## Chapter 2 — Problem Statement

Explain why sequential processing can become expensive for large graphs.

## Chapter 3 — Existing Algorithms

Explain:

- Prim's algorithm
- Kruskal's algorithm
- Union-Find

## Chapter 4 — Proposed System

Explain:

```text
Sequential Kruskal
        ↓
Parallel candidate processing
        ↓
Synchronized Union-Find
        ↓
MST
```

## Chapter 5 — Implementation

Explain:

- Graph representation
- Edge structure
- DSU
- OpenMP
- Synchronization

## Chapter 6 — Results

Include:

- Execution-time table
- Speedup table
- Graphs
- MST weights

## Chapter 7 — Advantages

- Demonstrates parallel programming.
- Uses a real graph optimization problem.
- Demonstrates race-condition prevention.
- Provides measurable performance results.
- Combines algorithm design with concurrency.

## Chapter 8 — Limitations

Be honest about:

- Sorting can remain a bottleneck.
- Synchronization creates overhead.
- A critical section can reduce parallel scalability.
- Small graphs may be faster sequentially.
- Increasing thread count does not guarantee better performance.

## Chapter 9 — Future Scope

Possible improvements:

- Parallel edge sorting.
- More advanced parallel MST algorithms.
- Lock-free/atomic Union-Find research.
- GPU-based MST.
- CUDA implementation.
- Distributed MST.
- Very large graph datasets.
- Comparison with Borůvka's algorithm.

## Chapter 10 — Conclusion

Summarize whether parallel execution improved performance and under what graph sizes/thread counts it helped.

---

# 23. Viva Questions

Prepare these questions.

### Q1. What is an MST?

A minimum spanning tree connects all vertices of a connected weighted undirected graph with minimum total edge weight and contains exactly `V - 1` edges.

### Q2. What is Kruskal's algorithm?

Kruskal's algorithm sorts edges by weight and repeatedly adds the smallest edge that connects two different components.

### Q3. Why is Union-Find used?

It efficiently determines whether two vertices belong to the same connected component and merges components when an edge is accepted.

### Q4. What is path compression?

Path compression makes nodes point directly to the root during `find()`, reducing future search time.

### Q5. What is union by rank?

It attaches the smaller tree under the root of the larger-rank tree to keep the Union-Find tree shallow.

### Q6. Why is synchronization required?

Multiple threads can simultaneously read and modify shared Union-Find state. Synchronization prevents race conditions during component merging.

### Q7. What is a race condition?

A race condition occurs when multiple threads access shared data concurrently and the result depends on the timing/order of their operations.

### Q8. What is OpenMP?

OpenMP is an API for shared-memory parallel programming in languages such as C, C++, and Fortran.

### Q9. What is a critical section?

A critical section allows only one thread at a time to execute a protected block of code.

### Q10. Why doesn't parallel execution always improve performance?

Thread creation, synchronization, memory access, sorting, and communication overhead can offset the benefit of parallelism.

### Q11. What is speedup?

```text
Speedup = Sequential Time / Parallel Time
```

### Q12. What is the complexity of Kruskal's algorithm?

The standard implementation is dominated by sorting and is:

```text
O(E log E)
```

### Q13. What happens if synchronization is removed?

The program can produce race conditions and potentially an incorrect MST.

### Q14. Why compare with Prim's algorithm?

Prim's algorithm provides an independent MST implementation that can be used to validate the MST weight and compare performance.

---

# 24. Minimum Demonstration Required

For the final demo, show:

1. Input graph.
2. Sequential Prim result.
3. Sequential Kruskal result.
4. Parallel Kruskal result.
5. MST edges.
6. Total MST weight.
7. Number of threads.
8. Execution time.
9. Speedup.
10. Correctness verification.

Example output:

```text
========================================
       PARALLEL MINIMUM SPANNING TREE
========================================

Vertices        : 10000
Edges           : 50000

Sequential Kruskal
MST Weight      : 183742
Time            : 0.842 sec

Parallel Kruskal
Threads         : 4
MST Weight      : 183742
Time            : 0.521 sec

Correctness     : PASS
Speedup         : 1.62x
========================================
```

The numbers above are only an example. Your actual results must come from your implementation.

---

# 25. Final Deliverables

The completed microproject should contain:

- [ ] C++ source code
- [ ] Prim's implementation
- [ ] Sequential Kruskal implementation
- [ ] Union-Find implementation
- [ ] Parallel Kruskal implementation
- [ ] Synchronized merge operation
- [ ] Random graph generator
- [ ] Test datasets
- [ ] Execution-time measurements
- [ ] Speedup calculations
- [ ] Result graphs
- [ ] Project report
- [ ] PPT
- [ ] README
- [ ] Viva questions and answers

---

# 26. Recommended Final Scope

To keep the project achievable while still making it placement-worthy:

### Must Have

```text
Kruskal
+
Union-Find
+
OpenMP
+
Synchronized merges
+
Performance comparison
+
Correctness validation
```

### Good to Have

```text
Prim
+
Random graph generator
+
Multiple datasets
+
Speedup graphs
+
CSV result generation
```

### Advanced / Optional

```text
Parallel sorting
+
Borůvka comparison
+
CUDA version
+
Large-scale graph datasets
```

Do not start with the advanced features. First make the sequential Kruskal implementation correct, then add synchronization and parallelism, and only afterward experiment with optimization.

---

# 27. Final Project Flow

```text
                    START
                      |
                      v
                Generate/Input
                    Graph
                      |
                      v
             Validate Graph
                      |
                      v
        +-------------+-------------+
        |                           |
        v                           v
   Prim's MST              Sequential Kruskal
        |                           |
        |                    Sort Edges
        |                           |
        |                     Union-Find
        |                           |
        +-------------+-------------+
                      |
                      v
             Parallel Kruskal
                      |
                      v
             Divide Candidates
                      |
                      v
                Multiple Threads
                      |
                      v
             Synchronized DSU
                  Merges
                      |
                      v
                 Build MST
                      |
                      v
             Validate V - 1 Edges
                      |
                      v
              Compare MST Weight
                      |
                      v
              Measure Execution
                    Time
                      |
                      v
               Calculate Speedup
                      |
                      v
                 Generate
                  Results
                      |
                      v
                    END
```

---

## 28. Key Point for Evaluation

The strongest part of this project is **not simply saying "we used OpenMP."**

The important technical contribution is:

> **How concurrent threads safely interact with the shared Union-Find structure while preserving the correctness of the MST.**

During your presentation, emphasize:

```text
Parallelism
     +
Shared Union-Find
     +
Race Conditions
     +
Synchronized Merge
     +
MST Correctness
     +
Performance Measurement
```

That combination makes the project a meaningful parallel-computing microproject rather than just a normal MST implementation with a parallel loop added.
