/**
 * Zod Validation Schemas
 * 
 * This module provides runtime validation schemas using Zod.
 * Use these schemas to validate data at system boundaries:
 * - Socket.IO events
 * - API requests/responses  
 * - External data (puzzles, game states)
 * - Environment variables
 * 
 * All schemas export both:
 * - The Zod schema object (for .parse(), .safeParse())
 * - The inferred TypeScript type (for type safety)
 */

// Core game types
export * from './types';

// Socket.IO event payloads
export * from './socketEvents';

// API endpoint payloads
export * from './api';

// Puzzle data
export * from './puzzle';

// Makruk Studies
export * from './study';

// Daily streak and daily puzzle payloads
export * from './dailyHabits';

// Environment configuration
export * from './env';

// AI camp (manager mode)
export * from './camp';
