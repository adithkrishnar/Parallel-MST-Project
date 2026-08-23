#ifndef ALGORITHMS_H
#define ALGORITHMS_H

#include "graph.h"
#include <vector>

struct Result {
    long long weight;
    std::vector<Edge> mst_edges;
    double time_taken;
};

Result primMST(const Graph& graph);
Result kruskalSequential(const Graph& graph);
Result kruskalParallel(const Graph& graph, int num_threads);

#endif // ALGORITHMS_H
