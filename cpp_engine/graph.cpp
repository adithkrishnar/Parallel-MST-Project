#include "graph.h"
#include <random>
#include <algorithm>
#include <set>

Graph::Graph(int v, int e) : V(v), E(e) {}

void Graph::generateRandomGraph() {
    edges.clear();
    std::mt19937 rng(42); // Fixed seed for reproducibility or use std::random_device
    
    // Create a random spanning tree first to ensure connectedness
    std::vector<int> nodes;
    for (int i = 0; i < V; ++i) nodes.push_back(i);
    std::shuffle(nodes.begin(), nodes.end(), rng);
    
    std::uniform_int_distribution<int> weight_dist(1, 100);
    
    // set of edges to avoid duplicates
    auto edge_hash = [this](int u, int v) {
        if (u > v) std::swap(u, v);
        return (long long)u * V + v;
    };
    std::set<long long> existing_edges;
    
    // Add V-1 edges for the spanning tree
    for (int i = 1; i < V; ++i) {
        std::uniform_int_distribution<int> parent_dist(0, i - 1);
        int u = nodes[parent_dist(rng)];
        int v = nodes[i];
        int w = weight_dist(rng);
        edges.push_back({u, v, w});
        existing_edges.insert(edge_hash(u, v));
    }
    
    // Add remaining edges
    std::uniform_int_distribution<int> node_dist(0, V - 1);
    while (edges.size() < E) {
        int u = node_dist(rng);
        int v = node_dist(rng);
        if (u == v) continue;
        
        long long hash = edge_hash(u, v);
        if (existing_edges.find(hash) == existing_edges.end()) {
            existing_edges.insert(hash);
            int w = weight_dist(rng);
            edges.push_back({u, v, w});
        }
    }
}
