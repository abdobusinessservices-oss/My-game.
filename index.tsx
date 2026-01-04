
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';

// --- Mount App ---
// Mount the main App component which uses the refactored services and shared types.
const root = ReactDOM.createRoot(document.getElementById('root')!);
root.render(<App />);
