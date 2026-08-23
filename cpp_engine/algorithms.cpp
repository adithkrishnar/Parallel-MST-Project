#include "algorithms.h"
#include "union_find.h"
#include <algorithm>
#include <queue>
#include <omp.h>
#include <iostream>

using namespace std;

Result primMST(const Graph& graph) {
    Result res;
    res.weight = 0;
    int V = graph.V;

    vector<vector<pair<int, int>>> adj(V);
    for (const auto& edge : graph.edges) {
        adj[edge.u].push_back({edge.v, edge.weight});
        adj[edge.v].push_back({edge.u, edge.weight});
    }

    double start = omp_get_wtime();

    priority_queue<pair<int, pair<int, int>>, vector<pair<int, pair<int, int>>>, greater<pair<int, pair<int, int>>>> pq;
    vector<bool> inMST(V, false);
    
    pq.push({0, {0, -1}}); // weight, {u, parent}

    while (!pq.empty() && res.mst_edges.size() < V - 1) {
        auto [weight, u_p] = pq.top();
        int u = u_p.first;
        int p = u_p.second;
        pq.pop();

        if (inMST[u]) continue;

        inMST[u] = true;
        if (p != -1) {
            res.weight += weight;
            res.mst_edges.push_back({u, p, weight});
        }

        for (auto& neighbor : adj[u]) {
            int v = neighbor.first;
            int w = neighbor.second;
            if (!inMST[v]) {
                pq.push({w, {v, u}});
            }
        }
    }

    res.time_taken = omp_get_wtime() - start;
    return res;
}

Result kruskalSequential(const Graph& graph) {
    Result res;
    res.weight = 0;
    
    vector<Edge> edges = graph.edges;
    
    double start = omp_get_wtime();
    
    sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) {
        return a.weight < b.weight;
    });

    UnionFind uf(graph.V);

    for (const auto& edge : edges) {
        if (uf.find(edge.u) != uf.find(edge.v)) {
            uf.unite(edge.u, edge.v);
            res.weight += edge.weight;
            res.mst_edges.push_back(edge);
        }
        if (res.mst_edges.size() == graph.V - 1) break;
    }

    res.time_taken = omp_get_wtime() - start;
    return res;
}

Result kruskalParallel(const Graph& graph, int num_threads) {
    Result res;
    res.weight = 0;
    
    vector<Edge> edges = graph.edges;
    
    double start = omp_get_wtime();
    
    // Stage 1: Sort edges sequentially
    sort(edges.begin(), edges.end(), [](const Edge& a, const Edge& b) {
        return a.weight < b.weight;
    });

    UnionFind uf(graph.V);
    int mst_edge_count = 0;
    int num_edges = edges.size();

    omp_set_num_threads(num_threads);

    #pragma omp parallel for ordered
    for (int i = 0; i < num_edges; ++i) {
        int u = edges[i].u;
        int v = edges[i].v;
        
        // Fast unsynchronized check (heuristic)
        bool possible = false;
        if (uf.find(u) != uf.find(v)) {
            possible = true;
        }

        #pragma omp ordered
        {
            if (possible && mst_edge_count < graph.V - 1) {
                // Synchronized strict check and merge
                if (uf.find(u) != uf.find(v)) {
                    uf.unite(u, v);
                    res.weight += edges[i].weight;
                    res.mst_edges.push_back(edges[i]);
                    mst_edge_count++;
                }
            }
        }
    }

    res.time_taken = omp_get_wtime() - start;
    return res;
}
