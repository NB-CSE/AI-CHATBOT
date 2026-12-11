import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import App from '../App';

describe('AuraMind Unified ChatGPT App integration', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('renders single ChatGPT-style welcome screen with ambient AI-CHATBOT background', () => {
    const { container } = render(<App />);
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(container.querySelector('.ambient-bg .dot-pattern')).toBeInTheDocument();
    expect(container.querySelector('.ambient-bg .glow-a')).toBeInTheDocument();
    expect(container.querySelector('.ambient-bg .glow-b')).toBeInTheDocument();
    expect(screen.getByText(/How can Aura help you today\?/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Chat prompt input')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Canvas & Tools/i })).toBeInTheDocument();
  });

  it('handles AI Chat with Knowledge Base citations and inline unit conversion', async () => {
    render(<App />);

    const input = screen.getByLabelText('Chat prompt input');
    fireEvent.change(input, {
      target: { value: 'How do I study with active recall and pomodoro?' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/KB: Study Techniques/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    fireEvent.change(screen.getByLabelText('Chat prompt input'), {
      target: { value: 'convert 2 GB to MB' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/2048 MB/i)).toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it('opens Canvas & Tools side drawer and detects JS syntax errors', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Canvas & Tools/i }));
    expect(screen.getByText('Live Sandbox Preview')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'JS' }));
    const editor = screen.getByLabelText('JS code editor');
    fireEvent.change(editor, { target: { value: 'const broken = (' } });
    expect(screen.getByText(/JavaScript Syntax Issue:/i)).toBeInTheDocument();
  });

  it('opens Settings modal to add Knowledge Base entries and configure AI Twin', () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Open Settings/i }));
    expect(screen.getByRole('dialog', { name: /AuraMind Settings/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: /Knowledge Base/i }));
    fireEvent.change(screen.getByLabelText('Topic'), { target: { value: 'Campus WiFi' } });
    fireEvent.change(screen.getByLabelText('Canonical Question'), {
      target: { value: 'How do students connect?' },
    });
    fireEvent.change(screen.getByLabelText('Keywords (comma-separated)'), {
      target: { value: 'wifi, campus' },
    });
    fireEvent.change(screen.getByLabelText('Authoritative Response'), {
      target: { value: 'Use SSID AuraCampus with student ID.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Add Entry/i }));
    expect(screen.getByText('Campus WiFi')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Close settings/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
