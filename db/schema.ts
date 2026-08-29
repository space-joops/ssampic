import {
  doublePrecision,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from "drizzle-orm/pg-core";

const authorColumns = {
  createdBy: varchar("created_by", { length: 64 }).notNull(),
  createdByName: varchar("created_by_name", { length: 100 }).notNull(),
  createdByAvatar: text("created_by_avatar"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
};

export const spots = pgTable(
  "spots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: varchar("name", { length: 80 }).notNull(),
    description: varchar("description", { length: 500 }),
    lat: doublePrecision("lat").notNull(),
    lng: doublePrecision("lng").notNull(),
    // Reference (first) photo — also defines the locked aspect ratio of the spot.
    referenceUrl: text("reference_url").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    ...authorColumns,
  },
  (t) => [
    index("spots_created_at_idx").on(t.createdAt),
    index("spots_lat_lng_idx").on(t.lat, t.lng),
  ],
);

export const photos = pgTable(
  "photos",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    spotId: uuid("spot_id")
      .notNull()
      .references(() => spots.id, { onDelete: "cascade" }),
    url: text("url").notNull(),
    width: integer("width").notNull(),
    height: integer("height").notNull(),
    takenAt: timestamp("taken_at", { withTimezone: true }).notNull(),
    ...authorColumns,
  },
  (t) => [index("photos_spot_taken_idx").on(t.spotId, t.takenAt)],
);

export type Spot = typeof spots.$inferSelect;
export type Photo = typeof photos.$inferSelect;
