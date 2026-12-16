import {sqliteTable,text,integer,primaryKey} from 'drizzle-orm/sqlite-core'
export const notes=sqliteTable('notes',{owner:text().notNull(),id:text().notNull(),data:text().notNull(),rev:integer().notNull()},t=>[primaryKey({columns:[t.owner,t.id]})])
export const accounts=sqliteTable('accounts',{name:text().primaryKey(),owner:text().notNull().unique(),salt:text().notNull(),verifier:text().notNull()})
export const devices=sqliteTable('devices',{digest:text().primaryKey(),owner:text().notNull(),expires:integer().notNull()})
export const limits=sqliteTable('limits',{bucket:text().primaryKey(),hits:integer().notNull(),until:integer().notNull()})
