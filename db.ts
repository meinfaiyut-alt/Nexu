import Database from 'better-sqlite3';

const db = new Database('nexus.db');

db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS layers (
    id TEXT PRIMARY KEY,
    parentId TEXT,
    name TEXT,
    backgroundUrl TEXT,
    northStar TEXT,
    macroVictory TEXT,
    compass TEXT,
    rollingRadar TEXT
  );

  CREATE TABLE IF NOT EXISTS nodes (
    id TEXT PRIMARY KEY,
    layerId TEXT,
    x REAL,
    y REAL,
    width REAL,
    height REAL,
    label TEXT,
    content TEXT,
    linkedLayerId TEXT,
    keepInMind TEXT,
    captainsLog TEXT,
    externalPortals TEXT,
    requiresCheckout INTEGER,
    wbsSector TEXT,
    tulpeeAvatar TEXT
  );
`);

// Existing layer migrations
try { db.exec('ALTER TABLE layers ADD COLUMN macroVictory TEXT'); } catch (e) {}
try { db.exec('ALTER TABLE layers ADD COLUMN compass TEXT'); } catch (e) {}
try { db.exec('ALTER TABLE layers ADD COLUMN rollingRadar TEXT'); } catch (e) {}

// --- V3 ARCHITECTURE MIGRATIONS (Nodes) ---
try { db.exec('ALTER TABLE nodes ADD COLUMN keepInMind TEXT'); } catch (e) {}
try { db.exec('ALTER TABLE nodes ADD COLUMN captainsLog TEXT'); } catch (e) {}
try { db.exec('ALTER TABLE nodes ADD COLUMN externalPortals TEXT'); } catch (e) {}
try { db.exec('ALTER TABLE nodes ADD COLUMN requiresCheckout INTEGER'); } catch (e) {}
try { db.exec('ALTER TABLE nodes ADD COLUMN wbsSector TEXT'); } catch (e) {}
try { db.exec('ALTER TABLE nodes ADD COLUMN tulpeeAvatar TEXT'); } catch (e) {}

export default db;