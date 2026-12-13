import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { CATEGORIES, CONTENT_TYPES, PLATFORMS } from '../domain'

/*
 * Tables d'authentification (Better Auth, Phase 4) :
 * user, session, account, verification et rate_limit.
 */

export const user = pgTable(
  'user',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    email: text('email').notNull().unique(),
    emailVerified: boolean('email_verified').notNull().default(false),
    image: text('image'),
    role: text('role').notNull().default('user'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [check('user_role_valid', sql`${t.role} IN ('admin', 'user')`)],
)

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (t) => [index('session_user_id_idx').on(t.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at', { withTimezone: true }),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at', { withTimezone: true }),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('account_user_id_idx').on(t.userId)],
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('verification_identifier_idx').on(t.identifier)],
)

export const rateLimit = pgTable('rate_limit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
})

export const contentTypeEnum = pgEnum('content_type', CONTENT_TYPES)
export const platformEnum = pgEnum('platform', PLATFORMS)
export const categoryEnum = pgEnum('category', CATEGORIES)

const timestamps = {
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}

/** Statistiques courantes : une seule ligne (id = 1). */
export const statistics = pgTable(
  'statistics',
  {
    id: integer('id').primaryKey().default(1),
    instagramFollowers: integer('instagram_followers').notNull(),
    instagramFollowing: integer('instagram_following'),
    tiktokFollowers: integer('tiktok_followers').notNull(),
    tiktokLikes: integer('tiktok_likes').notNull(),
    mostViewedVideo: integer('most_viewed_video').notNull(),
    /** Date du relevé affichée publiquement. */
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('statistics_singleton', sql`${t.id} = 1`),
    check(
      'statistics_non_negative',
      sql`${t.instagramFollowers} >= 0 AND (${t.instagramFollowing} IS NULL OR ${t.instagramFollowing} >= 0)
          AND ${t.tiktokFollowers} >= 0 AND ${t.tiktokLikes} >= 0 AND ${t.mostViewedVideo} >= 0`,
    ),
  ],
)

/** Historique simple des relevés (une ligne par enregistrement). */
export const statisticsHistory = pgTable(
  'statistics_history',
  {
    id: serial('id').primaryKey(),
    instagramFollowers: integer('instagram_followers').notNull(),
    instagramFollowing: integer('instagram_following'),
    tiktokFollowers: integer('tiktok_followers').notNull(),
    tiktokLikes: integer('tiktok_likes').notNull(),
    mostViewedVideo: integer('most_viewed_video').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index('statistics_history_recorded_at_idx').on(t.recordedAt)],
)

export const brands = pgTable(
  'brands',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    logoUrl: text('logo_url'),
    description: text('description'),
    category: text('category'),
    displayOrder: integer('display_order').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index('brands_active_order_idx').on(t.isActive, t.displayOrder),
    check('brands_slug_format', sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$'`),
    check('brands_name_not_blank', sql`length(trim(${t.name})) > 0`),
  ],
)

export const portfolioItems = pgTable(
  'portfolio_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** NULL = contenu général non lié à une marque. RESTRICT : jamais de suppression silencieuse. */
    brandId: uuid('brand_id').references(() => brands.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    description: text('description'),
    contentType: contentTypeEnum('content_type').notNull(),
    platform: platformEnum('platform').notNull(),
    externalUrl: text('external_url'),
    thumbnailUrl: text('thumbnail_url'),
    category: categoryEnum('category').notNull(),
    publicationDate: date('publication_date', { mode: 'string' }),
    displayOrder: integer('display_order').notNull().default(0),
    /** Brouillon par défaut : rien n'est public sans action explicite. */
    isPublished: boolean('is_published').notNull().default(false),
    showInGeneralPortfolio: boolean('show_in_general_portfolio').notNull().default(true),
    ...timestamps,
  },
  (t) => [
    index('portfolio_items_brand_idx').on(t.brandId, t.isPublished, t.displayOrder),
    index('portfolio_items_general_idx').on(t.isPublished, t.showInGeneralPortfolio, t.displayOrder),
    check('portfolio_items_title_not_blank', sql`length(trim(${t.title})) > 0`),
    check('portfolio_items_external_url_https', sql`${t.externalUrl} IS NULL OR ${t.externalUrl} ~ '^https://'`),
  ],
)

/** Paramètres publics modifiables : une seule ligne (id = 1). */
export const settings = pgTable(
  'settings',
  {
    id: integer('id').primaryKey().default(1),
    contactEmail: text('contact_email').notNull(),
    contactPhone: text('contact_phone').notNull(),
    whatsappNumber: text('whatsapp_number').notNull(),
    instagramUrl: text('instagram_url').notNull(),
    instagramHandle: text('instagram_handle').notNull(),
    tiktokUrl: text('tiktok_url').notNull(),
    tiktokHandle: text('tiktok_handle').notNull(),
    heroTagline: text('hero_tagline'),
    availabilityLabel: text('availability_label'),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [check('settings_singleton', sql`${t.id} = 1`)],
)

export type Statistics = typeof statistics.$inferSelect
export type Brand = typeof brands.$inferSelect
export type NewBrand = typeof brands.$inferInsert
export type PortfolioItem = typeof portfolioItems.$inferSelect
export type NewPortfolioItem = typeof portfolioItems.$inferInsert
export type Settings = typeof settings.$inferSelect
