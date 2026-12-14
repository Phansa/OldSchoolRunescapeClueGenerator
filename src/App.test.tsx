import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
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
