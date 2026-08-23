const express = require('express');
const cors = require('cors');
const { exec } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = 3001;
const CPP_ENGINE_DIR = path.join(__dirname, '..', 'cpp_engine');
const EXE_PATH = path.join(CPP_ENGINE_DIR, 'mst.exe');

const { runAlgorithm } = require('./fallback_engine');

app.post('/api/run', (req, res) => {
    const { V, E, algorithm, num_threads } = req.body;

    if (V === undefined || E === undefined || algorithm === undefined || num_threads === undefined) {
        return res.status(400).json({ error: 'Missing parameters' });
    }

    if (fs.existsSync(EXE_PATH)) {
        const command = `"${EXE_PATH}" ${V} ${E} ${algorithm} ${num_threads}`;
        exec(command, { cwd: CPP_ENGINE_DIR, maxBuffer: 1024 * 1024 * 10 }, (error, stdout, stderr) => {
            if (error) {
                console.warn('C++ execution failed, falling back to JS Engine');
                const result = runAlgorithm(V, E, algorithm, num_threads);
                return res.json(result);
            }
            try {
                const result = JSON.parse(stdout);
                res.json(result);
            } catch (parseError) {
                const result = runAlgorithm(V, E, algorithm, num_threads);
                return res.json(result);
            }
        });
    } else {
        console.warn('C++ executable not found, falling back to JS Engine');
        const result = runAlgorithm(V, E, algorithm, num_threads);
        return res.json(result);
    }
});

app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
});
