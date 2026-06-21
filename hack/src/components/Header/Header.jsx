/**
 * @file Header.jsx
 * @description Top application header. Purely presentational — no props, no state.
 * Displays the app identity and the Anna AI Hackathon badge.
 */

import React from 'react';
import './Header.css';

export default function Header() {
  return (
    <header className="header">
      <div className="header__inner">
        <div className="header__brand">
          {/* App icon / logo */}
          <span className="header__icon" aria-hidden="true">✦</span>
          <div className="header__titles">
            <h1 className="header__title">Release Note Sculptor</h1>
            <p className="header__subtitle">Context-Aware Release Notes, Powered by Anna AI</p>
          </div>
        </div>

        <div className="header__meta">
          <span className="header__badge header__badge--hackathon">
            🏆 Anna AI Hackathon
          </span>
          <span className="header__badge header__badge--version">v1.0.0</span>
        </div>
      </div>
    </header>
  );
}
