// Intentionally empty by default.
// Add Drizzle tables here when the site actually needs a database.
// See examples/d1/db/schema.ts for an opt-in example.
import { sqliteTable, text, integer, uniqueIndex } from 'drizzle-orm/sqlite-core';
export const registrationEvents=sqliteTable('registration_events',{id:text('id').primaryKey(),title:text('title').notNull(),createdAt:text('created_at').notNull(),closedAt:text('closed_at'),bracketId:text('bracket_id')});
export const teamApplications=sqliteTable('team_applications',{id:text('id').primaryKey(),eventId:text('event_id').notNull(),team:text('team').notNull(),teamKey:text('team_key').notNull(),payload:text('payload').notNull(),createdAt:text('created_at').notNull()},t=>[uniqueIndex('team_applications_event_name').on(t.eventId,t.teamKey)]);
export const applicationPlayers=sqliteTable('application_players',{id:text('id').primaryKey(),eventId:text('event_id').notNull(),applicationId:text('application_id').notNull(),steamKey:text('steam_key').notNull()},t=>[uniqueIndex('application_players_event_steam').on(t.eventId,t.steamKey)]);
export const teamLogos=sqliteTable('team_logos',{id:text('id').primaryKey(),data:text('data').notNull(),createdAt:text('created_at').notNull()});
export const registrations=sqliteTable('registrations',{id:text('id').primaryKey(),steamKey:text('steam_key').notNull().unique(),payload:text('payload').notNull(),createdAt:text('created_at').notNull()});
export const siteSections=sqliteTable('site_sections',{key:text('key').primaryKey(),body:text('body').notNull(),version:integer('version').notNull(),updatedAt:text('updated_at').notNull()});
export const adminSessions=sqliteTable('admin_sessions',{tokenHash:text('token_hash').primaryKey(),expiresAt:integer('expires_at').notNull()});
export const loginAttempts=sqliteTable('login_attempts',{key:text('key').primaryKey(),attempts:integer('attempts').notNull(),windowStart:integer('window_start').notNull()});
export const rooms = sqliteTable('rooms', {
  id: text('id').primaryKey(),
  state: text('state').notNull(),
  tokenA: text('token_a').notNull(),
  tokenB: text('token_b').notNull(),
  version: integer('version').notNull().default(0),
  createdAt: text('created_at').notNull(),
  adminLinks: text('admin_links'),
  deletedAt: text('deleted_at'),
});
export const tournaments = sqliteTable('tournaments', {
 id:text('id').primaryKey(),
 state:text('state').notNull(),
 version:integer('version').notNull().default(0),
 createdAt:text('created_at').notNull(),
 deletedAt:text('deleted_at'),
});
