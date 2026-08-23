#include <iostream>
#include <string>
#include <vector>
#include "graph.h"
#include "algorithms.h"

using namespace std;

// Simple JSON serializer for output
void printJSON(const Result& res, const string& algo, bool isCorrect) {
    cout << "{" << endl;
    cout << "  \"algorithm\": \"" << algo << "\"," << endl;
    cout << "  \"weight\": " << res.weight << "," << endl;
    cout << "  \"time\": " << res.time_taken << "," << endl;
    cout << "  \"correct\": " << (isCorrect ? "true" : "false") << "," << endl;
    cout << "  \"edges\": [" << endl;
    for (size_t i = 0; i < res.mst_edges.size(); ++i) {
        cout << "    {\"u\": " << res.mst_edges[i].u << ", \"v\": " << res.mst_edges[i].v << ", \"w\": " << res.mst_edges[i].weight << "}";
        if (i < res.mst_edges.size() - 1) cout << ",";
        cout << endl;
    }
    cout << "  ]" << endl;
    cout << "}" << endl;
}

int main(int argc, char* argv[]) {
    if (argc < 5) {
        cerr << "Usage: " << argv[0] << " <V> <E> <algorithm> <num_threads>" << endl;
        cerr << "Algorithm: 0=Prim, 1=SeqKruskal, 2=ParKruskal" << endl;
        return 1;
    }

    int V = stoi(argv[1]);
    int E = stoi(argv[2]);
    int algo = stoi(argv[3]);
    int num_threads = stoi(argv[4]);

    Graph g(V, E);
    g.generateRandomGraph();

    // To verify correctness, run sequential kruskal as baseline
    Result baseline = kruskalSequential(g);

    Result res;
    bool correct = false;
    string algo_name;

    if (algo == 0) {
        res = primMST(g);
        algo_name = "Prim";
        correct = (res.weight == baseline.weight);
    } else if (algo == 1) {
        res = baseline; // Already computed
        algo_name = "Sequential Kruskal";
        correct = true;
    } else if (algo == 2) {
        res = kruskalParallel(g, num_threads);
        algo_name = "Parallel Kruskal";
        correct = (res.weight == baseline.weight);
    }

    printJSON(res, algo_name, correct);

    return 0;
}
