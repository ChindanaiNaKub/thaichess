import type { Socket } from 'socket.io';
import type { ClientToServerEvents, ServerToClientEvents } from '../../shared/types';
import type { StudyMemberRole } from '../../shared/study';
import { canEditStudy, canReadStudy, createStudyNodeId, validateStudyTree } from '../../shared/study';
import {
  StudyChapterUpdatePayloadSchema,
  StudyChatSendPayloadSchema,
  StudyJoinPayloadSchema,
  StudyLeavePayloadSchema,
  type StudyChatMessage,
  type StudyChatSendAck,
  type StudyChapterUpdateAck,
  type StudyJoinAck,
  type StudyPresenceMember,
} from '../../shared/studySocket';
import {
  getStudyById,
  getStudyChapter,
  getStudyMemberRole,
  getStudyRevision,
  updateStudyChapter,
} from './database';
import type { AuthUser } from './database';
import { logInfo } from './logger';
import type { AuthenticatedSocketData } from './socketHandlers';

type ServerSocket = Socket<ClientToServerEvents, ServerToClientEvents, Record<string, never>, AuthenticatedSocketData>;

export interface StudySocketIoLike {
  to: (roomOrSocketId: string) => {
    emit: <Ev extends keyof ServerToClientEvents>(
      event: Ev,
      ...args: Parameters<ServerToClientEvents[Ev]>
    ) => unknown;
  };
}

const CHAT_HISTORY_LIMIT = 50;
const CHAT_MIN_INTERVAL_MS = 2000;
const CHAT_MAX_PER_MINUTE = 30;

// shortcut: Study chat and presence live in memory only. Restarting the server
// clears them; persisting chat history later means adding a study_chat table.
const studyPresence = new Map<string, Map<string, StudyPresenceMember>>();
const studyChatHistory = new Map<string, StudyChatMessage[]>();
const socketStudies = new Map<string, Set<string>>();
const chatRateState = new Map<string, { lastAt: number; minuteStart: number; minuteCount: number }>();

export function resetStudySocketState(): void {
  studyPresence.clear();
  studyChatHistory.clear();
  socketStudies.clear();
  chatRateState.clear();
}

function studyRoom(studyId: string): string {
  return `study:${studyId}`;
}

function getDisplayName(authUser: AuthUser | null): string {
  if (!authUser) return 'Guest';
  const username = authUser.username?.trim();
  if (username) return username;
  const localPart = authUser.email?.split('@')[0]?.trim();
  if (localPart) return localPart;
  return authUser.name?.trim() || 'Player';
}

function getPresenceList(studyId: string): StudyPresenceMember[] {
  const members = studyPresence.get(studyId);
  if (!members) return [];
  const byUser = new Map<string, StudyPresenceMember>();
  for (const member of members.values()) {
    const existing = byUser.get(member.userId);
    if (!existing || (existing.isGuest && !member.isGuest)) {
      byUser.set(member.userId, member);
    }
  }
  return Array.from(byUser.values());
}

function broadcastPresence(io: StudySocketIoLike, studyId: string): void {
  io.to(studyRoom(studyId)).emit('study_presence', {
    studyId,
    online: getPresenceList(studyId),
  });
}

function removeSocketFromStudy(io: StudySocketIoLike, socketId: string, studyId: string): void {
  const members = studyPresence.get(studyId);
  if (members) {
    members.delete(socketId);
    if (members.size === 0) {
      studyPresence.delete(studyId);
    }
  }
  const studies = socketStudies.get(socketId);
  if (studies) {
    studies.delete(studyId);
    if (studies.size === 0) {
      socketStudies.delete(socketId);
    }
  }
  broadcastPresence(io, studyId);
}

function parseAck<T>(ack: unknown): (result: T) => void {
  return typeof ack === 'function' ? ack as (result: T) => void : () => undefined;
}

export function registerStudySocketHandlers(socket: ServerSocket, io: StudySocketIoLike): void {
  socket.on('study_join', async (payload, rawAck) => {
    const ack = parseAck<StudyJoinAck>(rawAck);
    const parsed = StudyJoinPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      ack({ ok: false, error: 'invalid' });
      return;
    }
    const { studyId } = parsed.data;
    const authUser = socket.data.authUser;
    const study = await getStudyById(studyId);
    const role = await getStudyMemberRole(studyId, authUser?.id ?? null);
    if (!study || !canReadStudy(study.visibility, role)) {
      ack({ ok: false, error: 'not_found' });
      return;
    }
    if (study.visibility === 'private' && !authUser) {
      ack({ ok: false, error: 'forbidden' });
      return;
    }

    const revision = (await getStudyRevision(studyId)) ?? 1;
    const room = studyRoom(studyId);
    void socket.join(room);
    let members = studyPresence.get(studyId);
    if (!members) {
      members = new Map();
      studyPresence.set(studyId, members);
    }
    members.set(socket.id, {
      userId: authUser?.id ?? socket.data.playerId,
      username: authUser ? getDisplayName(authUser) : '',
      role: (role ?? 'reader') as StudyMemberRole,
      isGuest: !authUser,
    });
    let studies = socketStudies.get(socket.id);
    if (!studies) {
      studies = new Set();
      socketStudies.set(socket.id, studies);
    }
    studies.add(studyId);

    broadcastPresence(io, studyId);
    ack({
      ok: true,
      revision,
      online: getPresenceList(studyId),
      chat: studyChatHistory.get(studyId) ?? [],
    });
  });

  socket.on('study_leave', (payload) => {
    const parsed = StudyLeavePayloadSchema.safeParse(payload);
    if (!parsed.success) return;
    const room = studyRoom(parsed.data.studyId);
    void socket.leave(room);
    removeSocketFromStudy(io, socket.id, parsed.data.studyId);
  });

  socket.on('study_chapter_update', async (payload, rawAck) => {
    const ack = parseAck<StudyChapterUpdateAck>(rawAck);
    const parsed = StudyChapterUpdatePayloadSchema.safeParse(payload);
    if (!parsed.success) {
      ack({ ok: false, error: 'invalid' });
      return;
    }
    const authUser = socket.data.authUser;
    if (!authUser) {
      ack({ ok: false, error: 'forbidden' });
      return;
    }
    const { studyId, chapterId, tree, title, hideMoves, expectedRevision } = parsed.data;
    const study = await getStudyById(studyId);
    const role = await getStudyMemberRole(studyId, authUser.id);
    if (!study || !canReadStudy(study.visibility, role)) {
      ack({ ok: false, error: 'invalid' });
      return;
    }
    if (!canEditStudy(role)) {
      ack({ ok: false, error: 'forbidden' });
      return;
    }

    const chapter = await getStudyChapter(studyId, chapterId);
    if (!chapter) {
      ack({ ok: false, error: 'invalid' });
      return;
    }
    const validation = validateStudyTree(chapter.position, chapter.counting, tree);
    if (!validation.valid) {
      ack({ ok: false, error: 'invalid' });
      return;
    }

    const result = await updateStudyChapter(
      studyId,
      chapterId,
      { tree, title, hideMoves },
      expectedRevision,
    );
    if (result.status === 'conflict') {
      ack({ ok: false, error: 'conflict', revision: result.revision });
      return;
    }
    if (result.status === 'not_found') {
      ack({ ok: false, error: 'invalid' });
      return;
    }

    io.to(studyRoom(studyId)).emit('study_updated', {
      studyId,
      chapterId,
      chapter: result.chapter,
      revision: result.revision,
      actor: { userId: authUser.id, username: getDisplayName(authUser) },
    });
    ack({ ok: true, revision: result.revision });
  });

  socket.on('study_chat_send', async (payload, rawAck) => {
    const ack = parseAck<StudyChatSendAck>(rawAck);
    const parsed = StudyChatSendPayloadSchema.safeParse(payload);
    if (!parsed.success) {
      ack({ ok: false, error: 'invalid' });
      return;
    }
    const authUser = socket.data.authUser;
    if (!authUser) {
      ack({ ok: false, error: 'forbidden' });
      return;
    }
    const { studyId, text } = parsed.data;
    const study = await getStudyById(studyId);
    if (!study) {
      ack({ ok: false, error: 'not_found' });
      return;
    }
    const role = await getStudyMemberRole(studyId, authUser.id);
    if (!role) {
      ack({ ok: false, error: 'forbidden' });
      return;
    }

    const now = Date.now();
    const state = chatRateState.get(socket.id) ?? { lastAt: 0, minuteStart: now, minuteCount: 0 };
    if (now - state.minuteStart >= 60_000) {
      state.minuteStart = now;
      state.minuteCount = 0;
    }
    if (now - state.lastAt < CHAT_MIN_INTERVAL_MS || state.minuteCount >= CHAT_MAX_PER_MINUTE) {
      ack({ ok: false, error: 'rate_limited' });
      return;
    }
    state.lastAt = now;
    state.minuteCount += 1;
    chatRateState.set(socket.id, state);

    const message: StudyChatMessage = {
      id: createStudyNodeId(),
      userId: authUser.id,
      username: getDisplayName(authUser),
      text: text.trim(),
      at: now,
    };
    const history = studyChatHistory.get(studyId) ?? [];
    history.push(message);
    if (history.length > CHAT_HISTORY_LIMIT) {
      history.splice(0, history.length - CHAT_HISTORY_LIMIT);
    }
    studyChatHistory.set(studyId, history);

    io.to(studyRoom(studyId)).emit('study_chat_message', { studyId, message });
    logInfo('study_chat_message', { studyId, userId: authUser.id });
    ack({ ok: true, message });
  });

  socket.on('disconnect', () => {
    const studies = socketStudies.get(socket.id);
    if (studies) {
      for (const studyId of Array.from(studies)) {
        removeSocketFromStudy(io, socket.id, studyId);
      }
    }
    chatRateState.delete(socket.id);
  });
}

export function getStudyPresenceSnapshot(studyId: string): StudyPresenceMember[] {
  return getPresenceList(studyId);
}
