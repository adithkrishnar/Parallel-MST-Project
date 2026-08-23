import { useState, useEffect } from 'react';
import axios from 'axios';
import ForceGraph2D from 'react-force-graph-2d';
import { Play, Settings2, Activity, Cpu, CheckCircle, XCircle } from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  BarElement
} from 'chart.js';
import { Line, Bar } from 'react-chartjs-2';
import './index.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const API_URL = 'http://localhost:3001/api';

function App() {
  const [config, setConfig] = useState({
    V: 100,
    E: 300,
    algorithm: 2, // 0=Prim, 1=SeqKruskal, 2=ParKruskal
    num_threads: 4
  });
  
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [benchmarkData, setBenchmarkData] = useState(null);

  const runAlgorithm = async () => {
    setLoading(true);
    try {
      const res = await axios.post(`${API_URL}/run`, config);
      setResult(res.data);
      
      // Update graph visualization based on MST edges
      const nodes = Array.from({ length: config.V }, (_, i) => ({ id: i }));
      const links = res.data.edges.map(e => ({
        source: e.u,
        target: e.v,
        weight: e.w
      }));
      setGraphData({ nodes, links });

    } catch (error) {
      console.error(error);
      alert(error.response?.data?.error || 'Execution failed');
    } finally {
      setLoading(false);
    }
  };

  const runBenchmarks = async () => {
    // Run different thread counts to build speedup chart
    setLoading(true);
    try {
      const seqRes = await axios.post(`${API_URL}/run`, { ...config, algorithm: 1 });
      const seqTime = seqRes.data.time;
      
      const threads = [1, 2, 4, 8];
      const parallelTimes = [];
      
      for (const t of threads) {
        const parRes = await axios.post(`${API_URL}/run`, { ...config, algorithm: 2, num_threads: t });
        parallelTimes.push(parRes.data.time);
      }
      
      setBenchmarkData({
        seqTime,
        threads,
        parallelTimes
      });
      
    } catch (error) {
      console.error(error);
      alert('Benchmarking failed');
    } finally {
      setLoading(false);
    }
  };

  const chartData = benchmarkData ? {
    labels: benchmarkData.threads.map(t => `${t} Threads`),
    datasets: [
      {
        label: 'Execution Time (s)',
        data: benchmarkData.parallelTimes,
        borderColor: '#3b82f6',
        backgroundColor: 'rgba(59, 130, 246, 0.5)',
        yAxisID: 'y',
      },
      {
        label: 'Speedup (x)',
        data: benchmarkData.parallelTimes.map(t => benchmarkData.seqTime / t),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.5)',
        yAxisID: 'y1',
        type: 'line'
      }
    ]
  } : null;

  return (
    <div className="app-container">
      <h1 className="header-title">Parallel Minimum Spanning Tree</h1>
      
      <div className="control-panel glass-panel">
        <h2><Settings2 size={24} style={{display:'inline', verticalAlign:'middle', marginRight:'8px'}}/>Configuration</h2>
        
        <div className="form-group">
          <label>Number of Vertices (V)</label>
          <input 
            type="number" 
            value={config.V} 
            onChange={e => setConfig({...config, V: parseInt(e.target.value)})}
            min="10" max="50000"
          />
        </div>
        
        <div className="form-group">
          <label>Number of Edges (E)</label>
          <input 
            type="number" 
            value={config.E} 
            onChange={e => setConfig({...config, E: parseInt(e.target.value)})}
            min="10" max="250000"
          />
        </div>
        
        <div className="form-group">
          <label>Algorithm</label>
          <select 
            value={config.algorithm} 
            onChange={e => setConfig({...config, algorithm: parseInt(e.target.value)})}
          >
            <option value={0}>Prim's Algorithm (Sequential)</option>
            <option value={1}>Kruskal's Algorithm (Sequential)</option>
            <option value={2}>Kruskal's Algorithm (Parallel)</option>
          </select>
        </div>
        
        {config.algorithm === 2 && (
          <div className="form-group">
            <label>Number of Threads</label>
            <select 
              value={config.num_threads} 
              onChange={e => setConfig({...config, num_threads: parseInt(e.target.value)})}
            >
              <option value={1}>1 Thread</option>
              <option value={2}>2 Threads</option>
              <option value={4}>4 Threads</option>
              <option value={8}>8 Threads</option>
              <option value={16}>16 Threads</option>
            </select>
          </div>
        )}
        
        <button className="btn" onClick={runAlgorithm} disabled={loading}>
          {loading ? <div className="loader"></div> : <><Play size={18}/> Execute Algorithm</>}
        </button>
        
        <button className="btn" style={{background: 'rgba(255,255,255,0.1)'}} onClick={runBenchmarks} disabled={loading || config.V > 5000}>
          <Activity size={18}/> Run Benchmarks (Wait)
        </button>
      </div>

      <div className="main-content">
        {result && (
          <div className="metrics-grid">
            <div className="metric-card glass-panel">
              <div className="metric-label">Algorithm</div>
              <div className="metric-value" style={{color: '#f8fafc', fontSize: '1.2rem'}}>{result.algorithm}</div>
            </div>
            <div className="metric-card glass-panel">
              <div className="metric-label">Total MST Weight</div>
              <div className="metric-value">{result.weight}</div>
            </div>
            <div className="metric-card glass-panel">
              <div className="metric-label">Execution Time</div>
              <div className="metric-value">{(result.time * 1000).toFixed(2)} ms</div>
            </div>
            <div className="metric-card glass-panel">
              <div className="metric-label">Correctness</div>
              <div className={`metric-value ${result.correct ? 'success' : 'danger'}`} style={{display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'}}>
                {result.correct ? <><CheckCircle /> PASS</> : <><XCircle /> FAIL</>}
              </div>
            </div>
          </div>
        )}

        <div className="glass-panel" style={{padding: 0, overflow: 'hidden'}}>
          <div style={{padding: '1rem', borderBottom: '1px solid rgba(255,255,255,0.1)'}}>
            <h3 style={{display:'flex', alignItems:'center', gap:'8px'}}><Cpu size={20}/> MST Visualization</h3>
          </div>
          <div className="visualization-container">
            {graphData.nodes.length > 0 ? (
              <ForceGraph2D
                graphData={graphData}
                nodeAutoColorBy="id"
                nodeRelSize={4}
                linkColor={() => 'rgba(255,255,255,0.4)'}
                linkWidth={1.5}
                backgroundColor="#0f172a"
              />
            ) : (
              <div style={{height: '100%', display:'flex', alignItems:'center', justifyContent:'center', color: '#94a3b8'}}>
                Run an algorithm to visualize the graph
              </div>
            )}
          </div>
        </div>

        {benchmarkData && (
          <div className="glass-panel charts-container">
            <div>
              <h3>Execution Time Scaling</h3>
              <Bar 
                data={chartData} 
                options={{
                  scales: {
                    y: { type: 'linear', display: true, position: 'left', title: {display: true, text: 'Time (s)'} },
                    y1: { type: 'linear', display: true, position: 'right', grid: {drawOnChartArea: false}, title: {display: true, text: 'Speedup (x)'} },
                  },
                  plugins: { legend: { position: 'top' } }
                }} 
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
