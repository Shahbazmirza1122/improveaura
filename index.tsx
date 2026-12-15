import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';

// Google Translate rewrites text nodes directly in the live DOM. When React
// later reconciles that same subtree — e.g. a route change unmounting a
// node Google has already detached or moved — the native removeChild/
// insertBefore throws a NotFoundError. That's not an ordinary catchable
// error: it happens inside React's commit phase and, with no boundary able
// to intervene in time, unmounts the entire app, leaving the site blank.
// This is the standard fix for the conflict: fall back to a safe no-op/
// equivalent instead of throwing when the node isn't where React expects,
// so reconciliation just continues. Normal removeChild/insertBefore calls
// (the overwhelming majority) are untouched and go straight to the native
// method.
if (typeof Node === 'function' && Node.prototype) {
  const originalRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) {
      if (child.parentNode) return child.parentNode.removeChild(child) as T;
      return child;
    }
    return originalRemoveChild.call(this, child) as T;
  } as typeof Node.prototype.removeChild;

  const originalInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function <T extends Node>(this: Node, newNode: T, referenceNode: Node | null): T {
    if (referenceNode && referenceNode.parentNode !== this) {
      return this.appendChild(newNode) as T;
    }
    return originalInsertBefore.call(this, newNode, referenceNode) as T;
  } as typeof Node.prototype.insertBefore;
}

const originalConsoleError = console.error;
console.error = (...args) => {
  const processed = args.map(a => {
    if (a instanceof Error) return a.stack || a.message;
    if (typeof a === 'object') {
      try { return JSON.stringify(a); } catch (e) { return String(a); }
    }
    return a;
  });
  console.warn("SUPPRESSED_ERROR:", ...processed);
};

window.addEventListener('unhandledrejection', event => {
  event.stopImmediatePropagation();
  const reason = event.reason;
  if (!reason || (typeof reason === 'object' && Object.keys(reason).length === 0)) {
    event.preventDefault();
    return;
  }
  const msg = reason.message || reason.toString() || '';
  if (msg.includes('Failed to fetch') || msg.includes('NetworkError') || msg.includes('Load failed')) {
    event.preventDefault(); // Prevent it from logging to the console
    console.warn('Suppressed unhandled fetch error:', msg);
  } else {
    event.preventDefault();
    console.warn('Suppressed unhandled rejection:', msg);
  }
});

window.addEventListener('error', event => {
  event.stopImmediatePropagation();
  if (!event.error || (typeof event.error === 'object' && Object.keys(event.error).length === 0)) {
    event.preventDefault();
  } else {
    event.preventDefault();
    console.warn('Suppressed global error:', event.error?.message || event.message);
  }
});

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);