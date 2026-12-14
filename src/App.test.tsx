import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

afterEach(cleanup);
import App from './App';

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ data: {} })));
});

describe('App', () => {
  it('opens a casket and shows a total value', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Master' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open master casket' }));
    expect(await screen.findByText(/gp$/, { selector: '.loot__value' })).toBeTruthy();
    expect(screen.getByText(/^1 casket opened/)).toBeTruthy();
  });
});

describe('trail estimate', () => {
  it('shows the steps and time for an opened casket', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Easy' }));
    fireEvent.click(screen.getByRole('button', { name: 'Open easy casket' }));
    expect(screen.getByText(/^Trail: [2-4] steps · ~/)).toBeTruthy();
  });

  it('shows totals when opening many', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open 10' }));
    expect(screen.getByText(/per clue/)).toBeTruthy();
  });
});
