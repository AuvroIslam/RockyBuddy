import { readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

import { shouldHideWindowOnBlur, shouldRevealWindowInactive } from './window-visibility-policy';

describe('shouldHideWindowOnBlur', () => {
  it('keeps the explainer window visible when focus changes', () => {
    expect(shouldHideWindowOnBlur('screenshotQuestion')).toBe(false);
  });

  it('hides transient utility windows on blur', () => {
    expect(shouldHideWindowOnBlur('petContextMenu')).toBe(true);
  });

  it('wires screenshot blur handling through the visibility policy', () => {
    const mainSource = readFileSync(path.join(process.cwd(), 'src/main/main.ts'), 'utf8');
    expect(mainSource).toContain("shouldHideWindowOnBlur('screenshotQuestion')");
  });

  it('shows windows without activating the app', () => {
    expect(shouldRevealWindowInactive('assistant')).toBe(true);
    expect(shouldRevealWindowInactive('screenshotQuestion')).toBe(true);
    expect(shouldRevealWindowInactive('petContextMenu')).toBe(false);
  });

  it('wires assistant through inactive show calls', () => {
    const mainSource = readFileSync(path.join(process.cwd(), 'src/main/main.ts'), 'utf8');
    expect(mainSource).toContain("shouldRevealWindowInactive('assistant')");
    expect(mainSource).toContain('assistantWindow.showInactive()');
  });

  it('toggleAssistantWindow is defined in main.ts', () => {
    const mainSource = readFileSync(path.join(process.cwd(), 'src/main/main.ts'), 'utf8');
    expect(mainSource).toContain('function toggleAssistantWindow()');
    expect(mainSource).toContain('createAssistantWindow()');
  });

  it('screen explainer window is created and used', () => {
    const mainSource = readFileSync(path.join(process.cwd(), 'src/main/main.ts'), 'utf8');
    expect(mainSource).toContain('createScreenshotQuestionWindow()');
    expect(mainSource).toContain('explainScreenInitial');
  });
});
