/**
 * @file App.jsx
 * @description Root application component.
 * Composes the top-level layout: the Header and the MainWorkspace.
 * Keeps the root component clean by delegating all state and logic
 * to the MainWorkspace and its children.
 */

import React from 'react';
import Header from './components/Header/Header.jsx';
import MainWorkspace from './components/MainWorkspace/MainWorkspace.jsx';

export default function App() {
  return (
    <div className="app-shell">
      <Header />
      <main className="app-main">
        <MainWorkspace />
      </main>
    </div>
  );
}
