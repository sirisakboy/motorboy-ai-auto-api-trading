// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ChatModal } from '../components/ChatModal';
import { sendRoomMessage } from '../services/chatRoomService';

Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
  configurable: true,
  value: vi.fn(),
});

vi.mock('../services/chatRoomService', () => ({
  GLOBAL_ROOM_ID: 'global',
  subscribeRoomMessages: vi.fn(() => () => {}),
  sendRoomMessage: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('../services/aiChatService', () => ({
  generateAiChatReply: vi.fn().mockResolvedValue('AI reply'),
  getAiEngineStatus: () => ({
    labelTh: 'Test AI',
    badgeTh: 'TEST AI',
    isOnlineLlm: false,
  }),
}));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('ChatModal mascot handoff', () => {
  it('places the handed-off question in the editable draft without sending it', () => {
    render(
      <ChatModal
        isOpen
        onClose={() => {}}
        initialPrompt="ช่วยวิเคราะห์ BTC จากข้อมูลล่าสุด"
      />
    );

    const input = screen.getByPlaceholderText(
      /พิมพ์คำถามหรือสินทรัพย์ให้ AI วิเคราะห์/
    ) as HTMLInputElement;

    expect(input.value).toBe('ช่วยวิเคราะห์ BTC จากข้อมูลล่าสุด');
    expect(sendRoomMessage).not.toHaveBeenCalled();
  });

  it('exposes an accessible dialog, traps keyboard focus, and closes on Escape', () => {
    const onClose = vi.fn();
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();

    render(<ChatModal isOpen onClose={onClose} />);

    const dialog = screen.getByRole('dialog', { name: /AI Deep Analyze/i });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.activeElement).toBe(dialog);

    const focusable = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
    expect(focusable.length).toBeGreaterThan(1);

    focusable[focusable.length - 1].focus();
    fireEvent.keyDown(document, { key: 'Tab' });
    expect(document.activeElement).toBe(focusable[0]);

    focusable[0].focus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(focusable[focusable.length - 1]);

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    cleanup();
    expect(document.activeElement).toBe(opener);
    opener.remove();
  });

  it('does not populate a draft when no handoff question is supplied', () => {
    render(<ChatModal isOpen onClose={() => {}} />);

    const input = screen.getByPlaceholderText(
      /พิมพ์คำถามหรือสินทรัพย์ให้ AI วิเคราะห์/
    ) as HTMLInputElement;

    expect(input.value).toBe('');
    expect(sendRoomMessage).not.toHaveBeenCalled();
  });
});
