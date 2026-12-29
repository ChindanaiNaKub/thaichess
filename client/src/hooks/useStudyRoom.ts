import { useCallback, useEffect, useRef, useState } from 'react';
import { connectSocket, socket } from '../lib/socket';
import type {
  StudyChatMessage,
  StudyChatSendAck,
  StudyPresenceMember,
  StudyUpdatedBroadcast,
} from '@shared/studySocket';

export interface UseStudyRoomOptions {
  studyId: string | undefined;
  enabled?: boolean;
  onRemoteUpdate?: (update: StudyUpdatedBroadcast) => void;
  onResync?: () => void;
}

export interface UseStudyRoomResult {
  online: StudyPresenceMember[];
  chat: StudyChatMessage[];
  connected: boolean;
  revision: number | null;
  sendChat: (text: string) => Promise<StudyChatSendAck>;
}

export function useStudyRoom({
  studyId,
  enabled = true,
  onRemoteUpdate,
  onResync,
}: UseStudyRoomOptions): UseStudyRoomResult {
  const [online, setOnline] = useState<StudyPresenceMember[]>([]);
  const [chat, setChat] = useState<StudyChatMessage[]>([]);
  const [connected, setConnected] = useState(false);
  const [revision, setRevision] = useState<number | null>(null);
  const updateRef = useRef(onRemoteUpdate);
  const resyncRef = useRef(onResync);

  useEffect(() => {
    updateRef.current = onRemoteUpdate;
    resyncRef.current = onResync;
  });

  useEffect(() => {
    if (!studyId || !enabled) {
      setOnline([]);
      setChat([]);
      setRevision(null);
      return;
    }

    let active = true;
    let everJoined = false;

    const join = () => {
      if (!active) return;
      setConnected(true);
      socket.emit('study_join', { studyId }, (result) => {
        if (!active || !result.ok) return;
        setOnline(result.online ?? []);
        if (result.chat) setChat(result.chat);
        if (typeof result.revision === 'number') setRevision(result.revision);
        if (everJoined) {
          resyncRef.current?.();
        }
      });
      everJoined = true;
    };

    const handleConnect = () => join();
    const handleDisconnect = () => {
      if (active) setConnected(false);
    };
    const handlePresence = (payload: { studyId: string; online: StudyPresenceMember[] }) => {
      if (active && payload.studyId === studyId) {
        setOnline(payload.online);
      }
    };
    const handleUpdated = (payload: StudyUpdatedBroadcast) => {
      if (!active || payload.studyId !== studyId) return;
      setRevision(payload.revision);
      updateRef.current?.(payload);
    };
    const handleChat = (payload: { studyId: string; message: StudyChatMessage }) => {
      if (!active || payload.studyId !== studyId) return;
      setChat((previous) => {
        if (previous.some((message) => message.id === payload.message.id)) return previous;
        return [...previous, payload.message].slice(-50);
      });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('study_presence', handlePresence);
    socket.on('study_updated', handleUpdated);
    socket.on('study_chat_message', handleChat);

    setConnected(socket.connected);
    connectSocket();
    if (socket.connected) {
      join();
    }

    return () => {
      active = false;
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('study_presence', handlePresence);
      socket.off('study_updated', handleUpdated);
      socket.off('study_chat_message', handleChat);
      socket.emit('study_leave', { studyId });
    };
  }, [studyId, enabled]);

  const sendChat = useCallback((text: string) => new Promise<StudyChatSendAck>((resolve) => {
    if (!studyId) {
      resolve({ ok: false, error: 'invalid' });
      return;
    }
    socket.emit('study_chat_send', { studyId, text }, resolve);
  }), [studyId]);

  return { online, chat, connected, revision, sendChat };
}
