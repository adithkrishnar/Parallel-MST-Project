#ifndef GRAPH_H
#define GRAPH_H

#include <vector>

struct Edge {
    int u;
    int v;
    int weight;
};

class Graph {
public:
    int V;
    int E;
    std::vector<Edge> edges;

    Graph(int v, int e);
    
    // Generates a random connected graph
    void generateRandomGraph();
};

#endif // GRAPH_H
