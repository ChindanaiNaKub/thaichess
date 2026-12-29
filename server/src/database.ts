/**
 * Database facade — re-exports domain modules for stable import paths.
 * Implementation lives in ./database/*.
 */

export {
  initDatabase,
  getDatabaseStats,
  pingDatabase,
  getLibsqlConnectionOptions,
  getDatabaseConfig,
  assertProductionUsesDurableDatabase,
} from './database/connection';

export {
  INITIAL_USER_RATING,
  getLeaderboard,
  getLeaderboardCount,
  getActivePlayers,
  getLoginCodeByEmail,
  upsertUserByEmail,
  getUserByEmail,
  getUserById,
  getUserByUsername,
  getPublicPlayer,
  updateUsername,
  updateUserAvatar,
  getUsernameChangeCooldown,
  createSession,
  cleanupExpiredSessions,
  cleanupExpiredLoginCodes,
  cleanupExpiredVerifications,
  cleanupExpiredAuthSessions,
  runAllCleanupJobs,
  getUserBySessionTokenHash,
  deleteSessionByTokenHash,
  deleteUser,
  type AuthUser,
  type LeaderboardEntry,
  type PublicPlayerProfile,
} from './database/auth';

export {
  saveCompletedGame,
  getRecentGames,
  getRecentGamesForPlayer,
  getGame,
  searchGames,
  getOpeningStats,
  getPositionGames,
  getGameCount,
  getBotPerformanceStats,
  getStats,
  type SavedGame,
  type RecentGamesFilter,
  type GameSearchParams,
  type GameSearchResult,
  type OpeningMoveStat,
  type OpeningStatsResult,
  type BotPerformanceStats,
} from './database/games';

export {
  getCachedGameAnalysis,
  saveCachedGameAnalysis,
  type GameAnalysisCacheRecord,
} from './database/analysisCache';

export {
  saveFeedback,
  getFeedback,
  getFeedbackCount,
  getFeedbackForAdmin,
  moderateFeedback,
  type SavedFeedback,
} from './database/feedback';

export type {
  FairPlayStatus,
  FairPlayEventType,
  FairPlayCaseStatus,
} from './database/fairPlay';

export {
  recordFairPlayEvent,
  getFairPlayCases,
  getFairPlayCaseCount,
  dismissFairPlayCase,
  restrictUserForFairPlay,
  clearFairPlayRestriction,
  type FairPlayEventRecord,
  type FairPlayCaseRecord,
} from './database/fairPlay';

export {
  getPuzzleProgressForUser,
  getCompletedPuzzleIdsForUser,
  markPuzzlePlayed,
  markPuzzleCompleted,
  markPuzzleAttempt,
  mergePuzzleProgress,
  mergeCompletedPuzzles,
  type PuzzleProgressRecord,
} from './database/puzzleProgress';

export {
  getDailyStreakRecord,
  qualifyDailyStreak,
  setDailyStreakHidden,
  markDailyPuzzleSolved,
  getDailyPuzzleCompletions,
  type DailyStreakRecord,
  type DailyPuzzleCompletion,
} from './database/dailyHabits';

export { getAwardStats } from './database/awards';

export {
  createFriendStreakInvite,
  getFriendStreakByInviteCode,
  acceptFriendStreakInvite,
  listFriendStreaksForUser,
  getFriendStreakById,
  advanceFriendStreaksForUser,
  type FriendStreakRecord,
  type AcceptFriendStreakResult,
} from './database/friendStreaks';

export {
  getCampByOwner,
  getCampById,
  createCamp,
  updateCampProfile,
  updateCampLeague,
  setCampSpecialization,
  recordCampDailyBout,
  listOtherCampsInDivision,
  recordCampBout,
  listCampBouts,
  listFeaturedCampBouts,
  createCampFixtures,
  listCampFixtures,
  getCampFixtureById,
  markCampFixturePlayed,
  getDivisionStandings,
  listCampPointLedger,
  addCampSitePoints,
  deductCampSitePoints,
  getCampFixtureBet,
  listCampFixtureBets,
  createCampFixtureBet,
  settleCampFixtureBet,
  type CampPointLedgerRecord,
  type CampFixtureBetRecord,
  type CampRecord,
  type CampBoutRecord,
  type CampFeaturedBoutRecord,
  type CampBoutMode,
  type CampFixtureRecord,
  type CampStandingRow,
  type StoredCampBoutReport,
} from './database/camps';

export {
  getStreakReminderRecord,
  setStreakReminderSettings,
  listStreakReminderCandidates,
  markStreakReminderSent,
  getDefaultStreakReminderSettings,
  type StreakReminderRecord,
  type StreakReminderCandidate,
} from './database/streakReminders';

export {
  createStudy,
  getStudyById,
  getStudyDetails,
  getStudyRevision,
  listPublicStudies,
  listStudiesForMember,
  updateStudyMeta,
  deleteStudy,
  listStudyChapters,
  getStudyChapter,
  createStudyChapter,
  updateStudyChapter,
  deleteStudyChapter,
  reorderStudyChapters,
  importStudyChapters,
  getStudyMemberRole,
  listStudyMembers,
  addStudyMember,
  removeStudyMember,
  hasStudyLike,
  likeStudy,
  unlikeStudy,
  incrementStudyViews,
  listPublicStudySeoEntries,
  type CreateStudyInput,
  type ListStudiesParams,
  type StudyMutationResult,
  type StudyMetaPatch,
  type StudyChapterPatch,
} from './database/studies';
