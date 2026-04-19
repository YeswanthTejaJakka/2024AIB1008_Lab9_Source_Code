import React, { useState } from 'react';

function App() {
  const [hours, setHours] = useState('');
  const [predictResult, setPredictResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Optimization state
  const [a, setA] = useState('');
  const [b, setB] = useState('');
  const [optResult, setOptResult] = useState(null);

  const handlePredict = async () => {
    setLoading(true);
    try {
        const backendUrl = `http://${window.location.hostname}:8000/predict`;
        const response = await fetch(backendUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ hours: parseFloat(hours) }),
        });
        
        const data = await response.json();
        
        if (data.success) {
            setPredictResult(data.prediction);
        } else {
            console.error("Prediction failed");
        }
    } catch (error) {
        console.error("Error connecting to FastAPI:", error);
    } finally {
        setLoading(false);
    }
  };

  const handleOptimize = async () => {
    setLoading(true);
    try {
        const backendUrl = `http://${window.location.hostname}:8000/optimize`;
        const response = await fetch(backendUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ a: parseFloat(a), b: parseFloat(b) }),
        });
        
        const data = await response.json();
        
        if (data.success) {
            setOptResult(data.result);
        } else {
            console.error("Optimization failed");
        }
    } catch (error) {
        console.error("Error connecting to FastAPI:", error);
    } finally {
        setLoading(false);
    }
  };

  const styles = {
    container: {
      minHeight: '100vh',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center',
      background: 'linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)',
      fontFamily: "'Segoe UI', sans-serif",
      gap: '20px',
      padding: '20px'
    },
    card: {
      background: '#ffffff',
      padding: '30px',
      borderRadius: '20px',
      boxShadow: '0 15px 35px rgba(0,0,0,0.3)',
      width: '400px',
      textAlign: 'center'
    },
    input: {
      width: '80px',
      padding: '10px',
      margin: '10px',
      borderRadius: '10px',
      border: '2px solid #1e3c72',
      fontSize: '18px',
      textAlign: 'center',
      outline: 'none',
    },
    button: {
      backgroundColor: '#f39c12',
      color: 'white',
      padding: '12px 20px',
      border: 'none',
      borderRadius: '10px',
      fontSize: '16px',
      cursor: 'pointer',
      fontWeight: 'bold',
      width: '100%',
      marginTop: '10px'
    },
    resultBox: {
      marginTop: '20px',
      padding: '15px',
      borderRadius: '12px',
      backgroundColor: '#f8fafc',
      border: '2px dashed #cbd5e1',
      textAlign: 'left'
    }
  };

  return (
    <div style={styles.container}>
      {/* Task 1: AI Predictor */}
      <div style={styles.card}>
        <h2 style={{ color: '#1e3c72', margin: '0' }}>AI Grader</h2>
        <p style={{ color: '#64748b', fontSize: '14px' }}>Predict student performance</p>
        
        <input 
          type="number" 
          value={hours} 
          onChange={(e) => setHours(e.target.value)}
          style={styles.input}
          placeholder="Hrs"
        />
        
        <button onClick={handlePredict} disabled={loading} style={styles.button}>
          Predict Result
        </button>

        {predictResult !== null && (
          <div style={styles.resultBox}>
            <div style={{ fontSize: '14px', color: '#64748b' }}>Predicted Score</div>
            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e3c72' }}>{predictResult}%</div>
          </div>
        )}
      </div>

      {/* Task 2: Distributed Optimization Solver */}
      <div style={styles.card}>
        <h2 style={{ color: '#1e3c72', margin: '0' }}>Ray Optimizer</h2>
        <p style={{ color: '#64748b', fontSize: '14px' }}>Distributed Linear Programming Solver</p>
        <p style={{ color: '#64748b', fontSize: '12px' }}>Maximize Z = aX + bY</p>
        
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <input 
            type="number" 
            value={a} 
            onChange={(e) => setA(e.target.value)}
            style={styles.input}
            placeholder="a"
          />
          <input 
            type="number" 
            value={b} 
            onChange={(e) => setB(e.target.value)}
            style={styles.input}
            placeholder="b"
          />
        </div>
        
        <button onClick={handleOptimize} disabled={loading} style={styles.button}>
          Solve Distributed
        </button>

        {optResult && (
          <div style={styles.resultBox}>
            <div style={{ fontSize: '14px', fontWeight: 'bold', marginBottom: '5px' }}>
                Status: <span style={{ color: optResult.status === 'Optimal' ? '#16a34a' : '#dc2626' }}>{optResult.status}</span>
            </div>
            {optResult.status === 'Optimal' && (
              <>
                <div>X: {optResult.x?.toFixed(2)}</div>
                <div>Y: {optResult.y?.toFixed(2)}</div>
                <div>Max Z: {optResult.z?.toFixed(2)}</div>
              </>
            )}
            <div style={{ marginTop: '10px', fontSize: '12px', color: '#64748b' }}>
              Handled by Ray Worker: {optResult.worker_id}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;