import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Handler = (...args: unknown[]) => void;

const socketMock = vi.hoisted(() => {
  const handlers = new Map<string, Set<Handler>>();
  const emitted: Array<{ event: string; args: unknown[] }> = [];
  return {
    handlers,
    emitted,
    connected: true,
    on(event: string, handler: Handler) {
      if (!handlers.has(event)) handlers.set(event, new Set());
      handlers.get(event)!.add(handler);
    },
    off(event: string, handler: Handler) {
      handlers.get(event)?.delete(handler);
    },
    emitLocal(event: string, ...args: unknown[]) {
      for (const handler of Array.from(handlers.get(event) ?? [])) {
        handler(...args);
      }
    },
  };
});

vi.mock('../lib/socket', () => ({
  socket: {
    get connected() {
      return socketMock.connected;
    },
    on: socketMock.on,
    off: socketMock.off,
    emit: (event: string, ...args: unknown[]) => {
      socketMock.emitted.push({ event, args });
    },
  },
  connectSocket: vi.fn(),
}));

import { useStudyRoom } from '../hooks/useStudyRoom';

describe('useStudyRoom', () => {
  beforeEach(() => {
    socketMock.handlers.clear();
    socketMock.emitted.length = 0;
    socketMock.connected = true;
  });

  it('joins on mount, tracks presence and remote updates, and leaves on unmount', () => {
    const onRemoteUpdate = vi.fn();
    const { result, unmount } = renderHook(() => useStudyRoom({
      studyId: 'study-1',
      onRemoteUpdate,
    }));

    const join = socketMock.emitted.find((entry) => entry.event === 'study_join');
    expect(join?.args[0]).toEqual({ studyId: 'study-1' });
    const ack = join?.args[1] as (result: unknown) => void;
    act(() => {
      ack({
        ok: true,
        revision: 3,
        online: [{ userId: 'u1', username: 'alice', role: 'owner', isGuest: false }],
        chat: [],
      });
    });
    expect(result.current.revision).toBe(3);
    expect(result.current.online).toHaveLength(1);

    act(() => {
      socketMock.emitLocal('study_presence', {
        studyId: 'study-1',
        online: [
          { userId: 'u1', username: 'alice', role: 'owner', isGuest: false },
          { userId: 'guest_1', username: '', role: 'reader', isGuest: true },
        ],
      });
    });
    expect(result.current.online).toHaveLength(2);

    act(() => {
      socketMock.emitLocal('study_updated', {
        studyId: 'study-1',
        chapterId: 'chapter-1',
        chapter: {},
        revision: 4,
        actor: { userId: 'u1', username: 'alice' },
      });
    });
    expect(result.current.revision).toBe(4);
    expect(onRemoteUpdate).toHaveBeenCalledTimes(1);

    act(() => {
      socketMock.emitLocal('study_chat_message', {
        studyId: 'study-1',
        message: { id: 'm1', userId: 'u1', username: 'alice', text: 'hi', at: 1 },
      });
    });
    expect(result.current.chat).toHaveLength(1);

    unmount();
    expect(socketMock.emitted.some((entry) => entry.event === 'study_leave')).toBe(true);
  });

  it('ignores presence events for other studies', () => {
    const { result } = renderHook(() => useStudyRoom({ studyId: 'study-1' }));
    act(() => {
      socketMock.emitLocal('study_presence', {
        studyId: 'other-study',
        online: [{ userId: 'u2', username: 'bob', role: 'owner', isGuest: false }],
      });
    });
    expect(result.current.online).toEqual([]);
  });

  it('sends chat messages and resolves the acknowledgement', async () => {
    const { result } = renderHook(() => useStudyRoom({ studyId: 'study-1' }));
    const promise = result.current.sendChat('hello');
    const chatEmit = socketMock.emitted.find((entry) => entry.event === 'study_chat_send');
    expect(chatEmit?.args[0]).toEqual({ studyId: 'study-1', text: 'hello' });
    const ack = chatEmit?.args[1] as (result: unknown) => void;
    ack({
      ok: true,
      message: { id: 'm1', userId: 'u1', username: 'alice', text: 'hello', at: 1 },
    });
    await expect(promise).resolves.toMatchObject({ ok: true });
  });
});
