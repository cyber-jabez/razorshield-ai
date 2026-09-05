import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import Login from '../pages/Login';
import Simulator from '../pages/Simulator';

describe('Frontend Component Tests', () => {
  it('renders login page with RazorShield title and form', () => {
    render(
      <MemoryRouter>
        <Login />
      </MemoryRouter>
    );
    expect(screen.getByText('RazorShield PRO')).toBeDefined();
    expect(screen.getByText('Enterprise Transaction Risk & Defense Suite')).toBeDefined();
    expect(screen.getByText('Access Risk Control Center')).toBeDefined();
  });

  it('renders gateway sandbox page with parameters and analyze trigger', () => {
    render(
      <MemoryRouter>
        <Simulator />
      </MemoryRouter>
    );
    expect(screen.getByText('Gateway Ingestion Console')).toBeDefined();
    expect(screen.getByText('Analyze Transaction')).toBeDefined();
    expect(screen.getByText(/High-Severity Incident/)).toBeDefined();
  });
});
