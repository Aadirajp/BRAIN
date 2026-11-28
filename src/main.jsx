import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('BRAIN Runtime Error:', error, info);
    this.setState({ info });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          backgroundColor: '#121110',
          color: '#FAF7F2',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '24px',
          fontFamily: 'monospace',
        }}>
          <div style={{
            maxWidth: '600px',
            width: '100%',
            backgroundColor: '#1C1917',
            border: '1px solid #C85A32',
            borderRadius: '16px',
            padding: '24px',
          }}>
            <h2 style={{ color: '#C85A32', margin: '0 0 12px 0', fontSize: '18px' }}>
              BRAIN Application Error
            </h2>
            <p style={{ color: '#E7E5E4', fontSize: '14px', lineHeight: '1.5' }}>
              {this.state.error?.message || 'An unexpected runtime error occurred.'}
            </p>
            {this.state.error?.stack && (
              <pre style={{
                marginTop: '16px',
                padding: '12px',
                backgroundColor: '#121110',
                borderRadius: '8px',
                fontSize: '11px',
                overflowX: 'auto',
                color: '#A8A29E',
              }}>
                {this.state.error.stack}
              </pre>
            )}
            <button
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }}
              style={{
                marginTop: '16px',
                padding: '8px 16px',
                backgroundColor: '#C85A32',
                color: '#fff',
                border: 'none',
                borderRadius: '8px',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '12px',
              }}
            >
              Clear Cache & Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>,
)
