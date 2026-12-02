import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { Redis } from '@upstash/redis';
import { Shelter, Evacuee, MissingReport, Hotspot, AirQualityStation, CorporateConcession } from '@/types';
import {
  INITIAL_SHELTERS,
  INITIAL_EVACUEES,
  INITIAL_MISSING_REPORTS,
  INITIAL_AQI_STATIONS,
  INITIAL_CORPORATE_CONCESSIONS,
} from './seeds';
import hotspotsData from '@/data/hotspots_bnpb_2026.json';

interface DatabaseSchema {
  shelters: Shelter[];
  evacuees: Evacuee[];
  missing_reports: MissingReport[];
  aqi_stations: AirQualityStation[];
  corporate_concessions: CorporateConcession[];
  auth: {
    password_salt: string;
    password_hash: string;
  };
}

const REDIS_DB_KEY = 'si-karhutla:db:v1';
const IS_VERCEL = process.env.VERCEL === '1';
const PROJECT_DB_FILE = path.resolve(process.cwd(), 'data', 'db.json');
const WRITABLE_DB_FILE = IS_VERCEL
  ? path.join(os.tmpdir(), 'si-karhutla-db.json')
  : PROJECT_DB_FILE;

// Salted scrypt hash fallback (no plaintext password stored in repository)
const FALLBACK_AUTH = {
  password_salt: '08a29a8fb4a597cdd502235e992089b2',
  password_hash:
    '5a55c12af90a62dc821696bede23a2af0af6eb1c10f8d055d2511edb9bad9a874325480c0691fdf97824609fa01008ad5c6bf1df89d22a29d4e097447c64a0e9',
};

let redisClient: Redis | null | undefined;

function getRedisClient(): Redis | null {
  if (redisClient !== undefined) return redisClient;

  // Supports both Upstash Marketplace env vars and Vercel KV env vars
  const url = (process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '').trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '').trim();

  if (url && token) {
    redisClient = new Redis({ url, token });
  } else {
    redisClient = null;
  }
  return redisClient;
}

function createInitialData(): DatabaseSchema {
  return {
    shelters: structuredClone(INITIAL_SHELTERS),
    evacuees: structuredClone(INITIAL_EVACUEES),
    missing_reports: structuredClone(INITIAL_MISSING_REPORTS),
    aqi_stations: structuredClone(INITIAL_AQI_STATIONS),
    corporate_concessions: structuredClone(INITIAL_CORPORATE_CONCESSIONS),
    auth: { ...FALLBACK_AUTH },
  };
}

function normalizeSchema(parsed: Partial<DatabaseSchema>): DatabaseSchema {
  const fallback = createInitialData();
  return {
    shelters: Array.isArray(parsed.shelters) ? parsed.shelters : fallback.shelters,
    evacuees: Array.isArray(parsed.evacuees) ? parsed.evacuees : fallback.evacuees,
    missing_reports: Array.isArray(parsed.missing_reports)
      ? parsed.missing_reports
      : fallback.missing_reports,
    aqi_stations: Array.isArray(parsed.aqi_stations) ? parsed.aqi_stations : fallback.aqi_stations,
    corporate_concessions: Array.isArray(parsed.corporate_concessions)
      ? parsed.corporate_concessions
      : fallback.corporate_concessions,
    auth:
      parsed.auth?.password_hash && parsed.auth?.password_salt
        ? parsed.auth
        : { ...FALLBACK_AUTH },
  };
}

function readLocalFileDb(): DatabaseSchema {
  for (const candidate of [WRITABLE_DB_FILE, PROJECT_DB_FILE]) {
    if (fs.existsSync(/*turbopackIgnore: true*/ candidate)) {
      try {
        const raw = fs.readFileSync(/*turbopackIgnore: true*/ candidate, 'utf-8');
        return normalizeSchema(JSON.parse(raw));
      } catch (e) {
        console.error(`Error reading ${candidate}, trying fallback`, e);
      }
    }
  }

  const initial = createInitialData();
  writeLocalFileDb(initial);
  return initial;
}

function writeLocalFileDb(data: DatabaseSchema): void {
  try {
    const dir = path.dirname(WRITABLE_DB_FILE);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const tempFile = `${WRITABLE_DB_FILE}.tmp`;
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tempFile, WRITABLE_DB_FILE);
  } catch (e) {
    console.error('Error writing local DB file:', e);
  }
}

let memoryFallbackDb: DatabaseSchema | null = null;

async function loadDb(): Promise<DatabaseSchema> {
  const redis = getRedisClient();
  if (redis) {
    const existing = await redis.get<DatabaseSchema>(REDIS_DB_KEY);
    if (existing) {
      return normalizeSchema(existing);
    }
    const seeded = createInitialData();
    await redis.set(REDIS_DB_KEY, seeded);
    return seeded;
  }

  if (!memoryFallbackDb) {
    memoryFallbackDb = readLocalFileDb();
  }
  return memoryFallbackDb;
}

async function persistDb(data: DatabaseSchema): Promise<void> {
  const redis = getRedisClient();
  if (redis) {
    await redis.set(REDIS_DB_KEY, data);
    return;
  }

  memoryFallbackDb = data;
  writeLocalFileDb(data);
}

// ==================== SHELTERS ====================
export async function getAllShelters(): Promise<Shelter[]> {
  const db = await loadDb();
  return db.shelters;
}

export async function getShelterById(id: number): Promise<Shelter | undefined> {
  const db = await loadDb();
  return db.shelters.find((s) => s.id === id);
}

// ==================== EVACUEES ====================
export async function getAllEvacuees(): Promise<Evacuee[]> {
  const db = await loadDb();
  return db.evacuees;
}

export async function searchEvacuees(query: string, shelterId?: number): Promise<Evacuee[]> {
  const db = await loadDb();
  const q = query.trim().toLowerCase();

  return db.evacuees.filter((e) => {
    const matchesQuery =
      !q ||
      e.full_name.toLowerCase().includes(q) ||
      e.origin_village.toLowerCase().includes(q) ||
      (e.shelter_name && e.shelter_name.toLowerCase().includes(q));

    const matchesShelter = shelterId ? e.shelter_id === shelterId : true;
    return matchesQuery && matchesShelter;
  });
}

export async function addEvacuee(
  data: Omit<Evacuee, 'id' | 'admitted_at' | 'updated_at'>
): Promise<Evacuee> {
  const db = await loadDb();
  const newId = db.evacuees.length > 0 ? Math.max(...db.evacuees.map((e) => e.id)) + 1 : 1;
  const now = new Date().toISOString();

  const shelter = db.shelters.find((s) => s.id === data.shelter_id);
  const shelter_name = shelter ? shelter.name : data.shelter_name || 'Posko Tidak Diketahui';

  const newEvacuee: Evacuee = {
    ...data,
    id: newId,
    shelter_name,
    admitted_at: now,
    updated_at: now,
  };

  db.evacuees.unshift(newEvacuee);

  if (shelter) {
    shelter.current_occupants += 1;
  }

  await persistDb(db);
  return newEvacuee;
}

// ==================== MISSING REPORTS ====================
export async function getAllReports(status?: string): Promise<MissingReport[]> {
  const db = await loadDb();
  if (!status) return db.missing_reports;
  return db.missing_reports.filter((r) => r.status === status);
}

export async function getReportByTicket(ticketCode: string): Promise<MissingReport | undefined> {
  const db = await loadDb();
  return db.missing_reports.find((r) => r.ticket_code.toUpperCase() === ticketCode.toUpperCase());
}

export async function createMissingReport(data: {
  reporter_name: string;
  reporter_phone: string;
  victim_name: string;
  victim_age: number;
  last_seen_location: string;
  description: string;
}): Promise<MissingReport> {
  const db = await loadDb();
  const newId =
    db.missing_reports.length > 0 ? Math.max(...db.missing_reports.map((r) => r.id)) + 1 : 1;

  let ticket_code = `TKT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  while (db.missing_reports.some((r) => r.ticket_code === ticket_code)) {
    ticket_code = `TKT-2026-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  const newReport: MissingReport = {
    id: newId,
    ticket_code,
    reporter_name: data.reporter_name,
    reporter_phone: data.reporter_phone,
    victim_name: data.victim_name,
    victim_age: data.victim_age,
    last_seen_location: data.last_seen_location,
    description: data.description,
    status: 'PENDING_VERIFICATION',
    reported_at: new Date().toISOString(),
    verified_at: null,
  };

  db.missing_reports.unshift(newReport);
  await persistDb(db);
  return newReport;
}

export async function updateReportStatus(
  id: number,
  status: MissingReport['status'],
  options?: {
    matched_shelter_id?: number;
    officer_notes?: string;
  }
): Promise<MissingReport | null> {
  const db = await loadDb();
  const report = db.missing_reports.find((r) => r.id === id);
  if (!report) return null;

  report.status = status;
  report.verified_at = new Date().toISOString();

  if (options?.matched_shelter_id) {
    report.matched_shelter_id = options.matched_shelter_id;
    const shelter = db.shelters.find((s) => s.id === options.matched_shelter_id);
    report.matched_shelter_name = shelter ? shelter.name : null;

    if (status === 'FOUND_AT_SHELTER') {
      const alreadyIn = db.evacuees.some(
        (e) =>
          e.full_name.toLowerCase() === report.victim_name.toLowerCase() &&
          e.shelter_id === options.matched_shelter_id
      );
      if (!alreadyIn) {
        const newEvacueeId =
          db.evacuees.length > 0 ? Math.max(...db.evacuees.map((e) => e.id)) + 1 : 1;
        const now = new Date().toISOString();
        db.evacuees.unshift({
          id: newEvacueeId,
          shelter_id: options.matched_shelter_id,
          shelter_name: report.matched_shelter_name || undefined,
          full_name: report.victim_name,
          age: report.victim_age,
          gender: 'Laki-laki',
          origin_village: report.last_seen_location,
          health_condition: 'Sehat',
          notes: `Ditemukan melalui tiket ${report.ticket_code}. Catatan: ${
            options.officer_notes || 'Telah dievakuasi ke posko.'
          }`,
          admitted_at: now,
          updated_at: now,
        });
        if (shelter) {
          shelter.current_occupants += 1;
        }
      }
    }
  }

  if (options?.officer_notes !== undefined) {
    report.officer_notes = options.officer_notes;
  }

  await persistDb(db);
  return report;
}

// ==================== HOTSPOTS ====================
export function getHotspots(filter?: {
  satellite?: string;
  province?: string;
  minConfidence?: number;
}): Hotspot[] {
  let list = hotspotsData as Hotspot[];

  if (filter?.satellite && filter.satellite !== 'ALL') {
    list = list.filter((h) => h.satellite === filter.satellite);
  }
  if (filter?.province && filter.province !== 'ALL') {
    list = list.filter((h) => h.province === filter.province);
  }
  if (filter?.minConfidence !== undefined) {
    const minConf = filter.minConfidence;
    list = list.filter((h) => h.confidence >= minConf);
  }

  return list;
}

// ==================== AQI & CONCESSIONS ====================
export async function getAirQualityStations(): Promise<AirQualityStation[]> {
  const db = await loadDb();
  return db.aqi_stations;
}

export async function getCorporateConcessions(): Promise<CorporateConcession[]> {
  const db = await loadDb();
  return db.corporate_concessions;
}

// ==================== AUTH ====================
export async function verifySharedPassword(password: string): Promise<boolean> {
  const envPassword = process.env.OFFICER_PASSWORD;
  if (envPassword) {
    const a = Buffer.from(password, 'utf8');
    const b = Buffer.from(envPassword, 'utf8');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }

  const db = await loadDb();
  const salt = db.auth?.password_salt || FALLBACK_AUTH.password_salt;
  const expectedHash = db.auth?.password_hash || FALLBACK_AUTH.password_hash;

  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHash, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}
