import React from 'react';

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  retries: number;
}

// Safety net for render-time crashes the removeChild/insertBefore patch in
// index.tsx can't fully prevent (e.g. a timing edge case in exactly when
// Google Translate mutates the DOM relative to a React commit). Without any
// boundary, an uncaught render error unmounts the entire app and leaves the
// site blank with no way to recover short of a manual refresh — this turns
// that into a near-instant auto-retry instead.
class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, retries: 0 };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.warn('Recovered from a render error:', error.message);
  }

  componentDidUpdate(_prevProps: Props, prevState: State) {
    if (this.state.hasError && !prevState.hasError && this.state.retries < 3) {
      // A brief delay lets whatever DOM mutation caused this (almost always
      // Google Translate) finish, then we try rendering again.
      setTimeout(() => {
        this.setState((s) => ({ hasError: false, retries: s.retries + 1 }));
      }, 50);
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.state.retries >= 3) {
        return (
          <div
            style={{
              minHeight: '100vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: '14px',
              fontFamily: 'sans-serif',
              padding: '24px',
              textAlign: 'center',
            }}
          >
            <p style={{ color: '#44403c', margin: 0 }}>Something went wrong loading this page.</p>
            <button
              onClick={() => window.location.reload()}
              style={{
                padding: '10px 22px',
                borderRadius: 9999,
                background: '#9e164a',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                fontWeight: 700,
              }}
            >
              Reload Page
            </button>
          </div>
        );
      }
      return null;
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
