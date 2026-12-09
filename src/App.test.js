import { render, screen } from '@testing-library/react';
import App from './App';
import ThemeProvider from './context/ThemeContext';

// Smoke test: the whole app (header, routes, home page) renders without crashing.
test('renders the app with the login link for guests', () => {
  render(
    <ThemeProvider>
      <App />
    </ThemeProvider>
  );
  expect(screen.getAllByText(/login/i).length).toBeGreaterThan(0);
});
