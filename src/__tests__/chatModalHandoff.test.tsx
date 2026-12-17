// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ChatModal } from '../components/ChatModal';
import { streamChatReply } from '../services/chatStreamClient';

Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

vi.mock('../services/chatStreamClient', () => ({
  streamChatReply: vi.fn(),
  sourcesFromContext: () => [],
}));

vi.mock('../services/chatRoomService', () => ({
  GLOBAL_ROOM_ID: 'global',
  subscribeRoomMessages: vi.fn(() => () => {}),
  sendRoomMessage: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../services/aiChatService', () => ({
  generateAiChatReply: vi.fn().mockResolvedValue('AI reply'),
  getAiEngineStatus: () => ({ labelTh: 'Test AI', badgeTh: 'TEST AI', isOnlineLlm: false }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ChatModal — mascot handoff and keyboard access', () => {
  it('accepts the handoff through initialPrompt and never sends it', () => {
    render(<ChatModal isOpen onClose={() => {}} initialPrompt="ช่วยวิเคราะห์ BTC จากข้อมูลล่าสุด" />);

    const box = document.getElementById('motorboy-chat-input') as HTMLTextAreaElement;
    expect(box.value).toBe('ช่วยวิเคราะห์ BTC จากข้อมูลล่าสุด');
    expect(streamChatReply).not.toHaveBeenCalled();
  });

  it('keeps the older initialQuestion prop working', () => {
    render(<ChatModal isOpen onClose={() => {}} initialQuestion="ขอดู ETH หน่อย" />);
    const box = document.getElementById('motorboy-chat-input') as HTMLTextAreaElement;
    expect(box.value).toBe('ขอดู ETH หน่อย');
  });

  it('exposes an accessible dialog, keeps focus inside it and closes on Escape', async () => {
    const onClose = vi.fn();
    render(<ChatModal isOpen onClose={onClose} />);

    const dialog = screen.getByRole('dialog', { name: /แชทวิเคราะห์ตลาด/ });
    expect(dialog.getAttribute('aria-modal')).toBe('true');

    // focus lands on the first control inside the dialog (deferred one tick)
    await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));

    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    expect(focusable.length).toBeGreaterThan(1);

    // jsdom has no layout (every offsetWidth is 0), so the exact cycling target
    // is not observable here — what matters is that Tab never leaves the dialog.
    focusable[focusable.length - 1].focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    focusable[0].focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
