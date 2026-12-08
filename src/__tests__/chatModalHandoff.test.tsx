// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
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

  it('does not populate a draft when no handoff question is supplied', () => {
    render(<ChatModal isOpen onClose={() => {}} />);

    const input = screen.getByPlaceholderText(
      /พิมพ์คำถามหรือสินทรัพย์ให้ AI วิเคราะห์/
    ) as HTMLInputElement;

    expect(input.value).toBe('');
    expect(sendRoomMessage).not.toHaveBeenCalled();
  });
});
