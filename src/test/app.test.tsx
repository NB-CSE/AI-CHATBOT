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

  it('handles AI Chat with Knowledge Base citations, inline unit conversion, and custom folders', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Add chat folder/i }));
    fireEvent.change(screen.getByLabelText('New folder name'), {
      target: { value: 'Projects' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('button', { name: 'Projects' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'All' }));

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

  it('opens lazy Canvas & Tools side drawer and detects JS syntax errors', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Canvas & Tools/i }));
    expect(await screen.findByText('Live Sandbox Preview')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'JS' }));
    const editor = screen.getByLabelText('JS code editor');
    fireEvent.change(editor, { target: { value: 'const broken = (' } });
    expect(screen.getByText(/JavaScript Syntax Issue:/i)).toBeInTheDocument();
  });

  it('opens lazy Settings modal to add Knowledge Base entries and configure AI Twin', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Open Settings/i }));
    expect(
      await screen.findByRole('dialog', { name: /AuraMind Settings/i }),
    ).toBeInTheDocument();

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

  it('starts a new conversation cleanly when asking about an uploaded document', async () => {
    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /Canvas & Tools/i }));
    expect(await screen.findByText('Live Sandbox Preview')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Docs \(0\)/i }));
    const drawerFileInput = document.querySelector(
      '.side-canvas-drawer input[type="file"]',
    ) as HTMLInputElement;
    const sampleDoc = new File(
      ['AuraMind supports multi-document question answering in a single thread.'],
      'guide.txt',
      { type: 'text/plain' },
    );
    fireEvent.change(drawerFileInput, { target: { files: [sampleDoc] } });

    const matches = await screen.findAllByText('guide.txt');
    expect(matches.length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: /Ask Selected/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/Document Insights \(1 attached\)/i)).toBeInTheDocument();
        expect(screen.queryByText(/Generating\.\.\./i)).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );
  });

  it('supports editing user prompts, deleting custom folders, and two-step factory reset', async () => {
    render(<App />);

    // Add and delete a custom folder
    fireEvent.click(screen.getByRole('button', { name: /Add chat folder/i }));
    fireEvent.change(screen.getByLabelText('New folder name'), {
      target: { value: 'TempFolder' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Add' }));
    expect(screen.getByRole('button', { name: 'TempFolder' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Delete folder TempFolder/i }));
    expect(screen.queryByRole('button', { name: 'TempFolder' })).not.toBeInTheDocument();

    // Send prompt and edit/resend it
    fireEvent.change(screen.getByLabelText('Chat prompt input'), {
      target: { value: 'convert 10 km to m' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/10000 m/i)).toBeInTheDocument();
        expect(screen.queryByText(/Generating\.\.\./i)).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    fireEvent.click(screen.getByRole('button', { name: /Edit message/i }));
    fireEvent.change(screen.getByLabelText('Edit prompt text'), {
      target: { value: 'convert 3 kg to g' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save & Resend/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/3000 g/i)).toBeInTheDocument();
        expect(screen.queryByText(/Generating\.\.\./i)).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    // Two-step confirmation for Factory Reset
    fireEvent.click(screen.getByRole('button', { name: /Open Settings/i }));
    const resetBtn = await screen.findByRole('button', { name: /Factory Reset All Local Data/i });
    fireEvent.click(resetBtn);
    expect(screen.getByRole('button', { name: /Click again to confirm reset/i })).toBeInTheDocument();
  });
});
