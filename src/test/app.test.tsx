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

  it('supports slash command autocomplete, Study & Quiz flip/quiz flow, Command Palette, Pin & Save to Brain', async () => {
    render(<App />);

    // Open Study & Quiz studio and flip flashcard + switch to Quiz Battle
    fireEvent.click(screen.getByRole('button', { name: /Open Study & Quiz Studio/i }));
    expect(await screen.findByText(/Study & Quiz Studio/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Click card to flip/i));
    expect(screen.getByText(/Click card to flip back to prompt/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Quiz Battle$/i }));
    expect(screen.getByText(/Question 1 \//i)).toBeInTheDocument();

    // Open Command Palette via topbar button
    fireEvent.click(screen.getByRole('button', { name: /Open Command Palette/i }));
    expect(await screen.findByRole('dialog', { name: /Command Palette/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Close palette/i }));

    // Trigger slash autocomplete & send /compare
    const input = screen.getByLabelText('Chat prompt input');
    fireEvent.change(input, { target: { value: '/' } });
    expect(screen.getByRole('listbox', { name: /Slash commands/i })).toBeInTheDocument();
    fireEvent.change(input, { target: { value: '/compare React vs Next.js' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(
      () => {
        expect(screen.getByText(/File-system App Router/i)).toBeInTheDocument();
        expect(screen.queryByText(/Generating\.\.\./i)).not.toBeInTheDocument();
      },
      { timeout: 4000 },
    );

    // Save latest reply to Brain (KB) and pin conversation
    const saveBtns = screen.getAllByRole('button', { name: /Save to Brain/i });
    fireEvent.click(saveBtns[saveBtns.length - 1]);
    expect(screen.getByRole('button', { name: /Saved!/i })).toBeInTheDocument();

    const pinBtn = screen.getByRole('button', { name: /^Pin /i });
    fireEvent.click(pinBtn);
    expect(screen.getByRole('button', { name: /^Unpin /i })).toBeInTheDocument();
  });

  it('launches Study Studio directly from /quiz chat reply and loads Code Studio Quick Templates', async () => {
    render(<App />);

    // Send /quiz react in chat and use Start Interactive Quiz CTA
    fireEvent.change(screen.getByLabelText('Chat prompt input'), {
      target: { value: '/quiz react' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    const launchBtn = await screen.findByRole('button', { name: /Start Interactive Quiz/i }, { timeout: 4000 });
    fireEvent.click(launchBtn);
    expect(await screen.findByText(/Study & Quiz Studio/i)).toBeInTheDocument();
    expect(screen.getByText(/Question 1 \//i)).toBeInTheDocument();

    // Switch to Code Canvas and apply Calculator quick template
    fireEvent.click(screen.getByRole('button', { name: /Code Canvas/i }));
    fireEvent.click(screen.getByRole('button', { name: 'Calculator' }));
    expect(screen.getByDisplayValue('Interactive Calculator')).toBeInTheDocument();
  });

  it('renders interactive Mind-Map, Generative Vector Art, Creative Lab remix, and cycles Vibe themes', async () => {
    render(<App />);

    // Cycle ambient vibe theme
    expect(document.documentElement.getAttribute('data-vibe')).toBe('obsidian-gold');
    fireEvent.click(screen.getByRole('button', { name: /Switch ambient vibe/i }));
    expect(document.documentElement.getAttribute('data-vibe')).toBe('emerald-matrix');

    // Render interactive Mind-Map artifact from chat
    fireEvent.change(screen.getByLabelText('Chat prompt input'), {
      target: { value: '/mindmap React' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    expect(
      await screen.findByRole('img', { name: /Mind map for React/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Interactive Frontend Architecture/i)).toBeInTheDocument();

    // Generate Vector Art & click Remix to open Creative Lab
    fireEvent.change(screen.getByLabelText('Chat prompt input'), {
      target: { value: '/art Neon Cyber Horizon' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    const remixBtn = await screen.findByRole('button', { name: /^Remix$/i }, { timeout: 4000 });
    fireEvent.click(remixBtn);
    expect(await screen.findByText(/Creative Lab & Soundscape/i)).toBeInTheDocument();
    expect(screen.getByDisplayValue('Neon Cyber Horizon')).toBeInTheDocument();
  });

  it('supports Prompt Enhancer wand, interactive Bar/Donut /chart, and playable /game Bug Hunter', async () => {
    render(<App />);

    // Enhance a short prompt inside the composer
    const input = screen.getByLabelText('Chat prompt input') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: 'build portfolio' } });
    fireEvent.click(screen.getByRole('button', { name: /Enhance prompt/i }));
    expect(input.value).toContain('responsive layout');

    // Render interactive /chart and switch Bar -> Donut
    fireEvent.change(input, { target: { value: '/chart Sales: Q1=25, Q2=55, Q3=85' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(
      await screen.findByRole('img', { name: /Chart for Sales/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Donut' }));
    expect(screen.getByRole('img', { name: /Donut chart for Sales/i })).toBeInTheDocument();

    // Launch /game 0 and catch the buggy line
    fireEvent.change(input, { target: { value: '/game 0' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    const suspectLine = await screen.findByText(/await res\.json\(\)/i, {}, { timeout: 4000 });
    fireEvent.click(suspectLine.closest('button')!);
    expect(screen.getByText(/Sharp eyes — Bug Caught!/i)).toBeInTheDocument();
  });

  it('supports /music sequencer, /palette studio, /flashcards flip deck, topbar active fix, and Enter slash completion', async () => {
    render(<App />);

    // Verify Creative Lab activation does not double-activate Canvas & Tools
    const createBtn = screen.getByRole('button', { name: /Open Creative Lab/i });
    const canvasBtn = screen.getByRole('button', { name: /Canvas & Tools/i });
    fireEvent.click(createBtn);
    expect(createBtn.className).toContain('active');
    expect(canvasBtn.className).not.toContain('active');
    // Switching directly via Canvas & Tools opens Code Canvas without closing drawer
    fireEvent.click(canvasBtn);
    expect(canvasBtn.className).toContain('active');
    expect(createBtn.className).not.toContain('active');

    // Verify partial slash command autocompletes cleanly on Enter
    const input = screen.getByLabelText('Chat prompt input') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: '/mus' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(input.value).toBe('/music ');

    // Submit /music and interact with a beat pad
    fireEvent.change(input, { target: { value: '/music Lo-Fi Coding Chill' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Pocket Synth: Lo-Fi Coding Chill/i, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Play Beat/i })).toBeInTheDocument();

    // Submit /palette and copy swatch
    fireEvent.change(input, { target: { value: '/palette Neon Cyberpunk UI' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Palette Studio: Neon Cyberpunk UI/i, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Copy CSS/i })).toBeInTheDocument();

    // Submit /flashcards and flip card inline
    fireEvent.change(input, { target: { value: '/flashcards react' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Question · Click to reveal answer/i, {}, { timeout: 4000 })).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Question · Click to reveal answer/i));
    expect(screen.getByText(/Answer · Click to see prompt/i)).toBeInTheDocument();
  });

  it('supports /memory match game, /gradient studio, /breathe focus orb, Neon Snake template, and Explorer validation', async () => {
    render(<App />);

    // Play /memory card match game
    const input = screen.getByLabelText('Chat prompt input') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: '/memory Space Discovery' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Memory Match: Space Discovery/i, {}, { timeout: 4000 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Hidden tile 1' }));
    expect(screen.getAllByRole('button', { name: /card$/i }).length).toBeGreaterThanOrEqual(1);

    // Render /gradient studio
    fireEvent.change(input, { target: { value: '/gradient Cyber Sunset Glow' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Gradient Studio: Cyber Sunset Glow/i, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByText(/AuraMind Glass Card Preview/i)).toBeInTheDocument();

    // Render /breathe orb & toggle session
    fireEvent.change(input, { target: { value: '/breathe Calm Study' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Focus Breath: Calm Study/i, {}, { timeout: 4000 })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Start Session/i }));
    expect(screen.getByRole('button', { name: /Stop Session/i })).toBeInTheDocument();

    // Open Code Canvas & load Neon Snake Mini-Game template
    fireEvent.click(screen.getByRole('button', { name: /Canvas & Tools/i }));
    fireEvent.click(await screen.findByRole('button', { name: 'Neon Snake Game' }));
    expect(screen.getByDisplayValue('Neon Snake Mini-Game')).toBeInTheDocument();

    // Verify Explorer guards empty search cleanly
    fireEvent.click(screen.getByRole('button', { name: /Explorer/i }));
    const wikiInput = await screen.findByLabelText('Wikipedia topic');
    fireEvent.change(wikiInput, { target: { value: '   ' } });
    fireEvent.submit(wikiInput.closest('form')!);
    expect(screen.getByText(/Enter a topic before searching Wikipedia\./i)).toBeInTheDocument();
  });

  it('supports categorized welcome tabs, ArrowUp prompt recall, /draw pixel studio, /board kanban, and /typing arena', async () => {
    render(<App />);

    // Verify categorized studio welcome tabs switch cleanly
    fireEvent.click(screen.getByRole('tab', { name: /Games & Fun/i }));
    expect(screen.getByRole('button', { name: /Code Speed Typing/i })).toBeInTheDocument();

    // Launch /draw pixel studio & paint pixels with Mirror X
    const input = screen.getByLabelText('Chat prompt input') as HTMLTextAreaElement;
    fireEvent.change(input, { target: { value: '/draw Cyber Bot' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Pixel Draw Studio: Cyber Bot/i, {}, { timeout: 4000 })).toBeInTheDocument();
    expect(screen.getByRole('grid', { name: /16 by 16 pixel canvas/i })).toBeInTheDocument();

    // Verify ArrowUp on empty composer recalls previous prompt
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    expect(input.value).toBe('/draw Cyber Bot');

    // Launch /board and add a custom task card
    fireEvent.change(input, { target: { value: '/board Hackathon Launch' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Sprint Board: Hackathon Launch/i, {}, { timeout: 4000 })).toBeInTheDocument();
    const taskInput = screen.getByLabelText('Add board task');
    fireEvent.change(taskInput, { target: { value: 'Ship live demo' } });
    fireEvent.submit(taskInput.closest('form')!);
    expect(screen.getByText('Ship live demo')).toBeInTheDocument();

    // Launch /typing arena and type exact Python snippet (index 2)
    fireEvent.change(input, { target: { value: '/typing 2' } });
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));
    expect(await screen.findByText(/Speed Typing: Python List Comp/i, {}, { timeout: 4000 })).toBeInTheDocument();
    const typeInput = screen.getByLabelText('Type the snippet above');
    fireEvent.change(typeInput, {
      target: { value: 'squares = [n * n for n in nums if n % 2 == 0]' },
    });
    expect(screen.getByText(/Finished at/i)).toBeInTheDocument();
  });
});
