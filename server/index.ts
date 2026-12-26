import { alwaysRightThere, tracksByTitle } from "../client/src/content/music-room-tracks";
import { masterTrackShareUrls } from "../client/src/content/music-track-share";
import musicRoomLyrics from "../client/src/content/music-room-lyrics.json";
import { renderPapaTopicLinks } from "../shared/papa-topic-links.mjs";
import { supportGuides } from "../client/src/content/papa-support-guides.json";
import { installPapaConversationRoutes } from "./papa-conversations";
import readingCopy from "../client/src/content/papa-page-reading-copy.json";
import auditSEO from "../client/src/content/papa-seo-audit-overrides.json";
import { withPapaPageSchema } from "../shared/papa-structured-data.mjs";
import { installPapaOutreachDailyRoutes } from "./papa-outreach-daily";
import { installPapaListeningRoutes } from "./papa-listening-pilot";
import { installPapaAiBossOwnerSso } from "./papa-ai-boss-sso";
import { installReviewedDeliveryRoutes } from "./ai-boss-reviewed-delivery-routes";
import { installGhlDigitalSales } from "./ghl-digital-sales";
import { getFreeAgentAudit, selectVerifiedFreeAgent } from "./free-agent-capability-catalog";
import { installAiBossCustomerIntakeRoutes } from "./ai-boss-customer-intake-routes";
import { installAiBossAcceptanceRoutes } from "./ai-boss-customer-acceptance-routes";
import { evaluateAiBossScope } from "./ai-boss-scope-evaluation";
import { pollAiBossPaidOrders } from "./ai-boss-paid-order-poller";
import { getApprovedAiBossPrices } from "./ai-boss-ghl-price-discovery";
import { parseAiBossPriceMap, verifyAndPrepareAiBossPurchase } from "./ai-boss-ghl-verified-purchase";
import { saveFixedServiceWorkingDraft } from "./fixed-service-draft-worker";
import { inspectCustomerDraft } from "./fixed-service-draft-quality";
import { buildCustomerJourney } from "./customer-journey-worker-routing";
import express, { Request, Response, NextFunction } from "express";
import { createServer, type IncomingMessage } from "http";
import type { Socket } from "net";
import tls from "tls";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import Database from "better-sqlite3";
import { resolvePapaDbDirectory } from "./papa-db-location";
import session from "express-session";
import bcrypt from "bcryptjs";
import connectSqlite3 from "connect-sqlite3";
import multer from "multer";
import { nanoid } from "nanoid";
import { createHash, timingSafeEqual } from "crypto";
import dotenv from "dotenv";
import {
  ensureResearchTables,
  createResearchDump,
  listResearchDumps,
  getResearchDumpById,
  setDumpAnalysis,
  deleteSocialSuggestionsForDump,
  insertSocialSuggestion,
  listSocialSuggestions,
  updateSuggestionStatus,
} from "./research-store";
import { analyzeResearchNotes, generateSocialPack } from "./research-ai";
import { isResearchLabWebUser } from "./research-access";
import {
  archiveExecutiveMemory,
  ensureExecutiveMemoryTables,
  getExecutiveMemoryHistory,
  listExecutiveConversationBriefs,
  listExecutiveMemories,
  rememberExecutiveMemory,
  saveExecutiveConversationBrief,
} from "./executive-memory-store";
import {
  createExecutiveAction,
  decideExecutiveAction,
  ensureExecutiveActionQueueTables,
  getExecutiveActionAudit,
  listExecutiveActions,
} from "./executive-action-queue-store";
import { executeApprovedExecutiveAction } from "./executive-action-executor";
import {
  ensureAiBossProjectTables,
  getAiBossProjectWork,
  listAiBossProjects,
  saveAiBossProject,
} from "./ai-boss-project-store";
import { ensureAiBossCampaignTables, getAiBossCampaigns, seedAiBossCampaigns, upsertAiBossCampaignSnapshot } from "./ai-boss-campaign-store";
import {
  ensureAiBossMobileTables,
  getAiBossMissionControl,
  recordAiBossNodeHeartbeat,
} from "./ai-boss-mobile-store";
import {
  approveAndroidSmsReply,
  claimApprovedAndroidSmsReply,
  completeAndroidSmsReply,
  ensureAndroidSmsRelayTables,
  ingestAndroidSms,
  listAndroidSms,
  queueAndroidSmsReply,
} from "./android-sms-relay-store";
import {
  createHumanImpactObservation,
  ensureHumanImpactTables,
  listHumanImpactObservations,
  summarizeHumanImpact,
} from "./human-impact-store";
import {
  ensureSiteCtasTable,
  listSiteCtasPublic,
  listSiteCtasAdmin,
  upsertSiteCta,
  deleteSiteCta,
} from "./site-ctas-store";
import {
  ensureSiteMediaTable,
  getSiteMediaPublic,
  listSiteMediaAdmin,
  upsertSiteMedia,
  deleteSiteMedia,
} from "./site-media-store";
import {
  ensurePricingSettingsTable,
  getPricingSettings,
} from "./pricing-store";
import {
  completeCommerceEvent,
  ensureCommerceEntitlementTables,
  getCommerceProductByCode,
  getMemberEntitledProducts,
  getMemberManuscripts,
  grantMemberProductEntitlement,
  listCommerceProducts,
  memberCanAccessLesson,
  memberCanAccessManuscript,
  memberHasAnyCurriculumEntitlement,
  recordCommerceEvent,
  revokeMemberProductEntitlement,
} from "./commerce-entitlements";
import {
  backfillIntakeSubmissionsToCrmLeads,
  isPapaFunnelIssueTag,
  PAPA_FUNNEL_ISSUE_LABELS,
  syncIntakeSubmissionToCrmLead,
} from "./sync-intake-to-crm";
import { registerSmsCampaignRoutes } from "./sms-campaigns";
import { registerYouTubeIntegrationRoutes } from "./ai-boss-youtube-integration";
import { registerPapaLiveAvatarRoutes } from "./liveavatar-elevenlabs";
import { routeAiBossInstruction } from "./ai-boss-instruction-router";
import { registerWorkerAssignmentEndpoint } from "./ai-boss-worker-assignment-endpoint";
import { papaTwinReviewIntakeRoute } from "./papa-twin-review-intake";
import { claimApprovedWorkerAssignment, reportWorkerResult } from "./ai-boss-worker-relay";
import { registerCloudTrackerOwnerRoutes } from "./worker-cloud-dispatch-v2-owner";
import {
  ensureGhlIntegrationTable,
  getGhlIntegrationPublic,
  saveGhlIntegration,
  clearGhlIntegration,
  resolveGhlCredentials,
} from "./ghl-integration-store";
import { ghlEnsureAiBossEstimateOpportunity, ghlUpsertContactWithTags } from "./ghl-api";
import { recordAiBossEstimateIntakeNote } from "./ai-boss-estimate-notes";
import {
  ensureGhlAutomationTables,
  verifyAutomationAuth,
  parseGhlContactPayload,
  parseClaudePromptBody,
  processGhlNewContact,
  claudePapaComplete,
  automationStatusPayload,
  forwardAlertToCloud,
} from "./ghl-automation";
import {
  buildAssessmentReport,
  buildPapaAiReply,
  findPapaResources,
  getPapaAiStatus,
  papaAssessmentQuestions,
} from "./papa-ai-engine";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const appRoot = path.resolve(__dirname, "..");
dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

/** On-disk training media (served at /media/…). */
const mediaUploadRoot = path.resolve(__dirname, "..", "uploads", "media");

/** Protected delivery copies for curriculum modules whose Drive previews are not buyer-playable. */
const papaAudioDeliveryFilesByOrder = new Map<number, string>([
  [1, "01-listening-without-defending.mp3"],
  [2, "02-owning-impact-without-shame.mp3"],
  [3, "03-the-first-repair-sentence.mp3"],
  [4, "04-presence-over-pressure.mp3"],
  [5, "05-when-your-adult-child-pulls-away.mp3"],
  [6, "06-authority-without-control.mp3"],
  [7, "07-apology-without-explanation.mp3"],
  [8, "08-consistency-after-the-conversation.mp3"],
  [9, "09-rebuilding-trust-in-small-deposits.mp3"],
  [10, "10-when-silence-feels-personal.mp3"],
  [11, "11-leading-with-purpose-not-panic.mp3"],
  [12, "12-becoming-safe-to-talk-to.mp3"],
]);

function protectedPapaAudioPath(sortOrder: number): string | null {
  const filename = papaAudioDeliveryFilesByOrder.get(sortOrder);
  return filename
    ? path.join(appRoot, "server", "private-resources", "papa-life-audio", filename)
    : null;
}

function protectedPapaAudioUrl(lessonId: number, sortOrder: number): string | null {
  return papaAudioDeliveryFilesByOrder.has(sortOrder)
    ? `/api/member/audio/${lessonId}`
    : null;
}

function memberHasLegacyCourseGrant(db: Database.Database, memberId: number, courseId: number): boolean {
  return Boolean(db.prepare(`
    SELECT 1 AS ok FROM member_course_access
    WHERE member_id = ? AND course_id = ? AND granted = 1
    LIMIT 1
  `).get(memberId, courseId));
}

function trainingContentTypeFromMime(mimetype: string): string {
  if (mimetype.startsWith("video/")) return "video";
  if (mimetype.startsWith("audio/")) return "audio";
  if (mimetype === "application/pdf") return "pdf";
  return "document";
}

const mediaUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      fs.mkdirSync(mediaUploadRoot, { recursive: true });
      cb(null, mediaUploadRoot);
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || "") || "";
      cb(null, `${nanoid(18)}${ext}`);
    },
  }),
  limits: { fileSize: 500 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok =
      file.mimetype.startsWith("video/") ||
      file.mimetype.startsWith("audio/") ||
      file.mimetype === "application/pdf";
    if (ok) cb(null, true);
    else cb(new Error("Only video, audio, or PDF files are allowed"));
  },
});

// ─── Database ─────────────────────────────────────────────────────────────────

const dbDirectory = resolvePapaDbDirectory(path.resolve(__dirname, ".."));
const dbPath = path.join(dbDirectory, "leads.db");
const db = new Database(dbPath);
const STRIPE_SECRET_KEY = process.env.STRIPE_SECRET_KEY || "";
const PAPA_LIFE_MEMBERSHIP_COURSE_ID = Number(process.env.PAPA_LIFE_MEMBERSHIP_COURSE_ID || "11");
const MEMBER_ACCOUNT_ACTIVATION_HOURS = 72;
const ELEVENLABS_AGENT_ID = process.env.ELEVENLABS_AGENT_ID || "agent_7601kt209ptbe0qrd9b3e4gezyv6";
const ELEVENLABS_API_KEY = process.env.ELEVENLABS_API_KEY || "";
const ELEVENLABS_EXPECTED_AGENT_NAME = process.env.ELEVENLABS_AGENT_NAME || "Brian Keith Hill";
const ELEVENLABS_EXPECTED_VOICE_ID = process.env.ELEVENLABS_VOICE_ID || "BaubaduBrT13aVlmCWQg";
const ELEVENLABS_EXPECTED_VOICE_NAME = process.env.ELEVENLABS_VOICE_NAME || "Brian Keith Hill 2";

db.exec(`
  CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    invited_by TEXT,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    mobile_phone TEXT NOT NULL,
    business_email TEXT NOT NULL,
    business_name TEXT,
    website TEXT,
    street_address TEXT,
    address2 TEXT,
    city TEXT,
    state TEXT,
    country TEXT,
    postal_code TEXT,
    consent_transactional INTEGER NOT NULL DEFAULT 0,
    consent_marketing INTEGER NOT NULL DEFAULT 0,
    checkout_status TEXT NOT NULL DEFAULT 'form_submitted',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS lead_notes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS admin_users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    display_name TEXT NOT NULL,
    email TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS resources (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    url TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'General',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    due_date TEXT,
    completed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS members (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lead_id INTEGER REFERENCES leads(id) ON DELETE SET NULL,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    payment_status TEXT NOT NULL DEFAULT 'paid',
    trial_started_at TEXT,
    trial_expires_at TEXT,
    paid_at TEXT,
    stripe_customer_id TEXT,
    stripe_checkout_session_id TEXT,
    enrolled_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    pillar TEXT NOT NULL DEFAULT 'General',
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS lessons (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT,
    content_url TEXT,
    content_type TEXT NOT NULL DEFAULT 'video',
    sort_order INTEGER NOT NULL DEFAULT 0,
    duration_minutes INTEGER,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS member_progress (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    lesson_id INTEGER NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
    completed_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(member_id, lesson_id)
  );

  CREATE TABLE IF NOT EXISTS member_journey_steps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    step_key TEXT NOT NULL,
    response TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'in_progress',
    started_at TEXT NOT NULL DEFAULT (datetime('now')),
    completed_at TEXT,
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(member_id, step_key)
  );

  CREATE TABLE IF NOT EXISTS journal_prompts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    pillar TEXT NOT NULL,
    prompt_text TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS journal_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    pillar TEXT NOT NULL,
    prompt TEXT NOT NULL,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS community_circles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT,
    category TEXT NOT NULL,
    member_count INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS community_posts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    circle_id INTEGER NOT NULL REFERENCES community_circles(id) ON DELETE CASCADE,
    body TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS member_circle_memberships (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    circle_id INTEGER NOT NULL REFERENCES community_circles(id) ON DELETE CASCADE,
    joined_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(member_id, circle_id)
  );

  CREATE TABLE IF NOT EXISTS platform_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    event_date TEXT NOT NULL,
    event_time TEXT,
    format TEXT NOT NULL DEFAULT 'zoom',
    location TEXT,
    zoom_link TEXT,
    is_free INTEGER NOT NULL DEFAULT 1,
    is_members_only INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS event_rsvps (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    event_id INTEGER NOT NULL REFERENCES platform_events(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(member_id, event_id)
  );

  CREATE TABLE IF NOT EXISTS resource_library (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT,
    pillar TEXT NOT NULL DEFAULT 'General',
    file_url TEXT,
    type TEXT NOT NULL DEFAULT 'pdf',
    is_free INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS daily_reflections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    prompt_text TEXT NOT NULL,
    pillar TEXT NOT NULL DEFAULT 'General',
    scheduled_date TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS member_daily_reflections (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    reflection_id INTEGER NOT NULL REFERENCES daily_reflections(id) ON DELETE CASCADE,
    marked_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(member_id, reflection_id)
  );

  CREATE TABLE IF NOT EXISTS intake_submissions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    first_name TEXT NOT NULL,
    email TEXT,
    phone TEXT,
    situation TEXT NOT NULL,
    routed_pillar TEXT NOT NULL,
    disconnected_pillar TEXT,
    vision TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS engagement_log (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL,
    event_type TEXT NOT NULL,
    event_detail TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS traffic_clicks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    doorway TEXT NOT NULL,
    destination TEXT NOT NULL,
    source TEXT,
    campaign TEXT,
    referrer TEXT,
    ip_address TEXT,
    user_agent TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS papa_daily_work_reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    report_date TEXT NOT NULL,
    title TEXT NOT NULL,
    outreach TEXT,
    content_creation TEXT,
    scheduling TEXT,
    automation TEXT,
    coaching TEXT,
    pipeline TEXT,
    revenue TEXT,
    research TEXT,
    outcomes TEXT NOT NULL DEFAULT '[]',
    win TEXT,
    markdown TEXT NOT NULL,
    ventures_saved INTEGER NOT NULL DEFAULT 0,
    ventures_error TEXT,
    created_by TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS conversion_pipeline (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT NOT NULL UNIQUE,
    first_name TEXT,
    stage TEXT NOT NULL DEFAULT 'discovery',
    intake_completed INTEGER NOT NULL DEFAULT 0,
    content_interactions INTEGER NOT NULL DEFAULT 0,
    community_posts INTEGER NOT NULL DEFAULT 0,
    event_rsvps INTEGER NOT NULL DEFAULT 0,
    closer_eligible INTEGER NOT NULL DEFAULT 0,
    closer_sent_at TEXT,
    booked_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS papa_ai_interactions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    mode TEXT NOT NULL,
    first_name TEXT,
    email TEXT,
    phone TEXT,
    source_page TEXT,
    user_message TEXT,
    assistant_reply TEXT,
    conversation_summary TEXT,
    provider TEXT NOT NULL DEFAULT 'local',
    assessment_result_json TEXT,
    report_json TEXT,
    recommended_resources_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS member_payment_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER REFERENCES members(id) ON DELETE SET NULL,
    provider TEXT NOT NULL DEFAULT 'external',
    transaction_id TEXT,
    email TEXT,
    amount_cents INTEGER,
    raw_payload_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS papa_institutional_inquiries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    organization TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    interest TEXT NOT NULL,
    source TEXT,
    consent_email INTEGER NOT NULL DEFAULT 0,
    ghl_contact_id TEXT,
    response_status TEXT NOT NULL DEFAULT 'pending',
    response_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS notification_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_type TEXT NOT NULL,
    provider TEXT,
    recipient TEXT,
    subject TEXT NOT NULL,
    status TEXT NOT NULL,
    response_status INTEGER,
    error TEXT,
    payload_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS member_account_activations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    purpose TEXT NOT NULL DEFAULT 'set_password',
    expires_at TEXT NOT NULL,
    used_at TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Guarded migrations
try { db.exec("ALTER TABLE leads ADD COLUMN status TEXT NOT NULL DEFAULT 'New'"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN adult_children_count INTEGER DEFAULT 0"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN emotional_state TEXT"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN primary_pillar TEXT DEFAULT 'Purpose'"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN faith_tradition TEXT"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN daily_reminder INTEGER NOT NULL DEFAULT 0"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN brotherhood_notifications INTEGER NOT NULL DEFAULT 1"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN streak_days INTEGER NOT NULL DEFAULT 0"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN last_active_date TEXT"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'paid'"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN trial_started_at TEXT"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN trial_expires_at TEXT"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN paid_at TEXT"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN stripe_customer_id TEXT"); } catch {}
try { db.exec("ALTER TABLE members ADD COLUMN stripe_checkout_session_id TEXT"); } catch {}
try { db.exec("ALTER TABLE community_posts ADD COLUMN likes INTEGER NOT NULL DEFAULT 0"); } catch {}
try { db.exec("ALTER TABLE platform_events ADD COLUMN max_attendees INTEGER"); } catch {}
db.exec(`
  CREATE TABLE IF NOT EXISTS content_versions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    summary TEXT,
    snapshot_json TEXT NOT NULL,
    published_at TEXT NOT NULL DEFAULT (datetime('now')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS content_drip_rules (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    lesson_id INTEGER NOT NULL UNIQUE REFERENCES lessons(id) ON DELETE CASCADE,
    release_days_after_enroll INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS content_sync_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    provider TEXT NOT NULL DEFAULT 'ghl',
    target_type TEXT NOT NULL,
    target_id INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    payload_json TEXT,
    response_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS form_questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    form_key TEXT NOT NULL,
    question_key TEXT NOT NULL,
    label TEXT NOT NULL,
    help_text TEXT,
    input_type TEXT NOT NULL DEFAULT 'text',
    required INTEGER NOT NULL DEFAULT 0,
    sort_order INTEGER NOT NULL DEFAULT 0,
    placeholder TEXT,
    options_json TEXT,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(form_key, question_key)
  );

  CREATE TABLE IF NOT EXISTS member_course_access (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    member_id INTEGER NOT NULL REFERENCES members(id) ON DELETE CASCADE,
    course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
    granted INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(member_id, course_id)
  );
`);

try {
  db.exec(`
    CREATE TABLE IF NOT EXISTS lead_tags (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lead_id INTEGER NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
      tag_slug TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(lead_id, tag_slug)
    );
    CREATE INDEX IF NOT EXISTS idx_lead_tags_lead ON lead_tags(lead_id);
  `);
} catch (e) {
  console.error("[crm] lead_tags table:", e);
}

try {
  db.exec("ALTER TABLE courses ADD COLUMN show_in_catalog INTEGER NOT NULL DEFAULT 1");
} catch {}
try {
  db.exec("ALTER TABLE intake_submissions ADD COLUMN answers_json TEXT");
} catch {}
try {
  db.exec("ALTER TABLE intake_submissions ADD COLUMN phone TEXT");
} catch {}

try {
  const canonicalCourseId = PAPA_LIFE_MEMBERSHIP_COURSE_ID;
  const canonicalCourseTitle = "From Distance to Reconnection";
  const canonicalCourseDescription =
    "A 12-lesson Papa Life course for fathers of adult children moving from distance, silence, tension, or regret toward reconnection.";
  const canonicalLessons = [
    ["Listening Without Defending", 36],
    ["Owning Impact Without Shame", 37],
    ["The First Repair Sentence", 27],
    ["Presence Over Pressure", 27],
    ["When Your Adult Child Pulls Away", 27],
    ["Authority Without Control", 26],
    ["Apology Without Explanation", 27],
    ["Consistency After the Conversation", 27],
    ["Rebuilding Trust in Small Deposits", 28],
    ["When Silence Feels Personal", 27],
    ["Leading With Purpose, Not Panic", 27],
    ["Becoming Safe to Talk To", 26],
  ] as const;

  const ensureCanonicalCourse = db.transaction(() => {
    const existingCourse = db.prepare("SELECT id FROM courses WHERE id = ?").get(canonicalCourseId);
    if (!existingCourse) {
      db.prepare(
        "INSERT INTO courses (id, title, description, pillar, sort_order, show_in_catalog) VALUES (?, ?, ?, 'General', 1, 1)"
      ).run(canonicalCourseId, canonicalCourseTitle, canonicalCourseDescription);
    } else {
      db.prepare(
        "UPDATE courses SET title = ?, description = ?, pillar = 'General', sort_order = 1, show_in_catalog = 1 WHERE id = ?"
      ).run(canonicalCourseTitle, canonicalCourseDescription, canonicalCourseId);
    }

    const byOrder = db.prepare(
      "SELECT id FROM lessons WHERE course_id = ? AND sort_order = ? ORDER BY id ASC LIMIT 1"
    );
    const byTitle = db.prepare(
      "SELECT id FROM lessons WHERE course_id = ? AND title = ? ORDER BY id ASC LIMIT 1"
    );
    const updateLesson = db.prepare(
      "UPDATE lessons SET title = ?, content_type = 'audio', sort_order = ?, duration_minutes = COALESCE(duration_minutes, ?) WHERE id = ?"
    );
    const insertLesson = db.prepare(
      "INSERT INTO lessons (course_id, title, description, content_url, content_type, sort_order, duration_minutes) VALUES (?, ?, NULL, NULL, 'audio', ?, ?)"
    );

    canonicalLessons.forEach(([title, duration], index) => {
      const sortOrder = index + 1;
      const existing =
        (byTitle.get(canonicalCourseId, title) as { id: number } | undefined) ||
        (byOrder.get(canonicalCourseId, sortOrder) as { id: number } | undefined);
      if (existing) {
        updateLesson.run(title, sortOrder, duration, existing.id);
      } else {
        insertLesson.run(canonicalCourseId, title, sortOrder, duration);
      }
    });
  });

  ensureCanonicalCourse();
  console.log("[courses] ensured canonical Papa Life course " + canonicalCourseId + " with 12 lessons");
} catch (e) {
  console.error("[courses] unable to ensure canonical Papa Life curriculum:", e);
}

try {
  db.exec("CREATE INDEX IF NOT EXISTS idx_papa_ai_interactions_session ON papa_ai_interactions(session_id, created_at)");
} catch {}
try {
  db.exec("CREATE INDEX IF NOT EXISTS idx_member_payment_events_member ON member_payment_events(member_id, created_at)");
} catch {}
try {
  db.exec("CREATE INDEX IF NOT EXISTS idx_member_payment_events_email ON member_payment_events(email, created_at)");
} catch {}
try {
  db.exec("CREATE INDEX IF NOT EXISTS idx_notification_events_created ON notification_events(created_at)");
} catch {}
try {
  db.exec("CREATE INDEX IF NOT EXISTS idx_member_account_activations_lookup ON member_account_activations(token_hash, expires_at, used_at)");
} catch {}
try { db.exec("ALTER TABLE papa_ai_interactions ADD COLUMN source_page TEXT"); } catch {}
try { db.exec("ALTER TABLE papa_ai_interactions ADD COLUMN conversation_summary TEXT"); } catch {}
try { db.exec("ALTER TABLE papa_ai_interactions ADD COLUMN assessment_result_json TEXT"); } catch {}

try {
  const intakeCols = db.prepare("PRAGMA table_info(intake_submissions)").all() as Array<{
    name: string;
    notnull: number;
  }>;
  const emailCol = intakeCols.find((c) => c.name === "email");
  const emailIsNotNull = Number(emailCol?.notnull ?? 0) === 1;
  const hasPhone = intakeCols.some((c) => c.name === "phone");
  const hasAnswersJson = intakeCols.some((c) => c.name === "answers_json");
  if (emailIsNotNull) {
    const phoneSelect = hasPhone ? "phone" : "NULL as phone";
    const answersSelect = hasAnswersJson ? "answers_json" : "NULL as answers_json";
    db.exec("BEGIN");
    db.exec(`
      CREATE TABLE intake_submissions_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        first_name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        situation TEXT NOT NULL,
        routed_pillar TEXT NOT NULL,
        disconnected_pillar TEXT,
        vision TEXT,
        answers_json TEXT,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      INSERT INTO intake_submissions_new
        (id, first_name, email, phone, situation, routed_pillar, disconnected_pillar, vision, answers_json, created_at)
      SELECT
        id,
        first_name,
        email,
        ${phoneSelect},
        situation,
        routed_pillar,
        disconnected_pillar,
        vision,
        ${answersSelect},
        created_at
      FROM intake_submissions;

      DROP TABLE intake_submissions;
      ALTER TABLE intake_submissions_new RENAME TO intake_submissions;
    `);
    db.exec("COMMIT");
  }
} catch {
  try {
    db.exec("ROLLBACK");
  } catch {}
}

try {
  const pillarOpts = JSON.stringify(["Presence", "Authority", "Purpose", "Alignment"]);
  db.prepare(
    `UPDATE form_questions SET options_json = ?, updated_at = datetime('now')
     WHERE form_key = 'intake_submission' AND question_key IN ('routed_pillar','disconnected_pillar')
       AND (options_json IS NULL OR options_json = '' OR options_json = '[]')`
  ).run(pillarOpts);
} catch {}

ensureResearchTables(db);
ensureExecutiveMemoryTables(db);
ensureHumanImpactTables(db);
ensureExecutiveActionQueueTables(db);
ensureAiBossProjectTables(db);
ensureAiBossMobileTables(db);
ensureAndroidSmsRelayTables(db);
ensureAiBossCampaignTables(db);
seedAiBossCampaigns(db);
ensureSiteCtasTable(db);
ensureSiteMediaTable(db);
ensurePricingSettingsTable(db);
ensureCommerceEntitlementTables(db);

const intakeQuestionCount = (
  db.prepare("SELECT COUNT(*) as c FROM form_questions WHERE form_key = 'intake_submission'").get() as { c: number }
).c;
if (intakeQuestionCount === 0) {
  const insertQ = db.prepare(
    "INSERT INTO form_questions (form_key, question_key, label, input_type, required, sort_order, placeholder) VALUES (?, ?, ?, ?, ?, ?, ?)"
  );
  insertQ.run("intake_submission", "first_name", "First name", "text", 1, 1, "Your first name");
  insertQ.run("intake_submission", "email", "Email", "email", 0, 2, "you@example.com");
  insertQ.run("intake_submission", "phone", "Phone", "tel", 0, 3, "Your best phone number");
  insertQ.run("intake_submission", "situation", "Current situation", "textarea", 1, 4, "What is happening right now?");
  insertQ.run("intake_submission", "routed_pillar", "Primary pillar", "select", 1, 5, null);
  insertQ.run("intake_submission", "disconnected_pillar", "Disconnected pillar", "select", 0, 6, null);
  insertQ.run("intake_submission", "vision", "Future vision", "textarea", 0, 7, "What do you want life to look like?");
}
try {
  const hasPhoneQuestion = (
    db.prepare(
      "SELECT COUNT(*) as c FROM form_questions WHERE form_key = 'intake_submission' AND question_key = 'phone'"
    ).get() as { c: number }
  ).c;
  if (hasPhoneQuestion === 0) {
    db.prepare(
      "INSERT INTO form_questions (form_key, question_key, label, input_type, required, sort_order, placeholder, active) VALUES (?, ?, ?, ?, ?, ?, ?, 1)"
    ).run("intake_submission", "phone", "Phone", "tel", 0, 3, "Your best phone number");
  }
  db.prepare(
    "UPDATE form_questions SET required = 0, updated_at = datetime('now') WHERE form_key = 'intake_submission' AND question_key IN ('email', 'phone')"
  ).run();
} catch {}

// Seed default admin if not exists
const existingAdmin = db.prepare("SELECT id FROM admin_users WHERE username = ?").get("papalife");
if (!existingAdmin) {
  const hash = bcrypt.hashSync("PaPaLife123!@", 10);
  db.prepare("INSERT INTO admin_users (username, password_hash, display_name, email) VALUES (?, ?, ?, ?)")
    .run("papalife", hash, "PAPA Life Admin", "brian@bossmobility.net");
}
// Ensure admin email is up-to-date
db.prepare("UPDATE admin_users SET email = ? WHERE username = ? AND email != ?")
  .run("brian@bossmobility.net", "papalife", "brian@bossmobility.net");

// Seed default journal prompts if empty
const promptCount = (db.prepare("SELECT COUNT(*) as c FROM journal_prompts").get() as { c: number }).c;
if (promptCount === 0) {
  const insertPrompt = db.prepare("INSERT INTO journal_prompts (pillar, prompt_text, sort_order) VALUES (?, ?, ?)");
  [
    ["Purpose", "What is your deepest motivation for being a father, beyond providing financially?", 1],
    ["Purpose", "Describe a moment when you felt completely aligned with your purpose as a dad. What made it powerful?", 2],
    ["Purpose", "What legacy do you want your adult children to carry forward from your relationship?", 3],
    ["Authority", "Reflect on a time you led your family with grace rather than force. What was the outcome?", 1],
    ["Authority", "Where do you struggle most between being too passive or too controlling as a father?", 2],
    ["Authority", "What does healthy authority look like in your relationship with your adult child?", 3],
    ["Presence", "When was the last time your adult child felt truly heard by you? What did that look like?", 1],
    ["Presence", "What distractions keep you from being emotionally present with your family?", 2],
    ["Presence", "Write about a specific moment this week where you showed up fully for your child.", 3],
    ["Alignment", "How well do your daily actions align with your stated values as a father?", 1],
    ["Alignment", "Where does tension exist between your faith, family, and business priorities?", 2],
    ["Alignment", "What one change would bring your life into greater alignment with who you want to be?", 3],
  ].forEach(([pillar, text, order]) => insertPrompt.run(pillar, text, order));
}

// Seed Brotherhood circles
const circleCount = (db.prepare("SELECT COUNT(*) as c FROM community_circles").get() as { c: number }).c;
if (circleCount === 0) {
  const ic = db.prepare("INSERT INTO community_circles (name, description, category, sort_order) VALUES (?, ?, ?, ?)");
  ic.run("Purpose Pillar Circle", "Discover and live out your God-given purpose as a father.", "Purpose", 1);
  ic.run("Authority & Leadership", "Lead your family with strength, grace, and godly authority.", "Authority", 2);
  ic.run("Presence Brotherhood", "Show up fully for your children — emotionally and physically.", "Presence", 3);
  ic.run("Life Alignment Circle", "Align your faith, family, and business into one coherent whole.", "Alignment", 4);
}

// Seed daily reflections
const reflCount = (db.prepare("SELECT COUNT(*) as c FROM daily_reflections").get() as { c: number }).c;
if (reflCount === 0) {
  const ir = db.prepare("INSERT INTO daily_reflections (prompt_text, pillar) VALUES (?, ?)");
  ir.run("How did you show up as a father yesterday? What's one thing you'd do differently today?", "Presence");
  ir.run("What's one way your adult child needs you to lead differently this week?", "Authority");
  ir.run("Write down one area where your daily actions don't match your stated values.", "Alignment");
  ir.run("What does your legacy look like 10 years from now? Describe it in detail.", "Purpose");
  ir.run("When did you last tell your child you are proud of them? Plan to do it today.", "Presence");
  ir.run("What fear is holding you back from stepping fully into your father role?", "Authority");
  ir.run("Where does God want you to grow as a father this season?", "Purpose");
  ir.run("List three things your family needs from you that only YOU can give.", "Alignment");
}

// Seed resource library
const resourceLibraryFileUrls = [
  {
    title: "The PAPA Framework Guide",
    fileUrl: "/resources/library/papa-framework-guide.pdf",
    filename: "papa-framework-guide.pdf",
  },
  {
    title: "Purpose Discovery Worksheet",
    fileUrl: "/resources/library/purpose-discovery-worksheet.pdf",
    filename: "purpose-discovery-worksheet.pdf",
  },
  {
    title: "Authority Without Anger Workbook",
    fileUrl: "/api/member/library/3/download",
    filename: "authority-without-anger-workbook.pdf",
  },
  {
    title: "Presence Practices (30-Day Plan)",
    fileUrl: "/resources/library/presence-practices-30-day-plan.pdf",
    filename: "presence-practices-30-day-plan.pdf",
  },
  {
    title: "Life Alignment Assessment",
    fileUrl: "/resources/library/life-alignment-assessment.pdf",
    filename: "life-alignment-assessment.pdf",
  },
  {
    title: "Cosmic Insights: Lunar Journal Companion",
    fileUrl: "/api/member/library/6/download",
    filename: "cosmic-insights-lunar-journal-companion.pdf",
  },
];

const resourceLibCount = (db.prepare("SELECT COUNT(*) as c FROM resource_library").get() as { c: number }).c;
if (resourceLibCount === 0) {
  const irlib = db.prepare("INSERT INTO resource_library (title, description, pillar, file_url, type, is_free, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)");
  irlib.run("The PAPA Framework Guide", "Your complete roadmap to the 4 pillars of fatherhood mastery.", "General", "/resources/library/papa-framework-guide.pdf", "pdf", 1, 1);
  irlib.run("Purpose Discovery Worksheet", "A deep-dive exercise to uncover your God-given purpose as a dad.", "Purpose", "/resources/library/purpose-discovery-worksheet.pdf", "pdf", 1, 2);
  irlib.run("Authority Without Anger Workbook", "Learn to lead with strength and grace, not fear.", "Authority", "/api/member/library/3/download", "pdf", 0, 3);
  irlib.run("Presence Practices (30-Day Plan)", "Daily micro-habits to be more present with your adult children.", "Presence", "/resources/library/presence-practices-30-day-plan.pdf", "pdf", 1, 4);
  irlib.run("Life Alignment Assessment", "Score your alignment across faith, family, and business.", "Alignment", "/resources/library/life-alignment-assessment.pdf", "pdf", 1, 5);
  irlib.run("Cosmic Insights: Lunar Journal Companion", "Use moon cycles to guide your fatherhood reflections.", "General", "/api/member/library/6/download", "pdf", 0, 6);
}
const updateResourceLibraryFileUrl = db.prepare(
  "UPDATE resource_library SET file_url = ? WHERE title = ? AND (file_url IS NULL OR file_url = '' OR file_url LIKE '/resources/library/%' OR file_url LIKE '/api/member/library/%/download')"
);
for (const resource of resourceLibraryFileUrls) {
  updateResourceLibraryFileUrl.run(resource.fileUrl, resource.title);
}

// Seed platform events
const eventCount = (db.prepare("SELECT COUNT(*) as c FROM platform_events").get() as { c: number }).c;
if (eventCount === 0) {
  const iev = db.prepare("INSERT INTO platform_events (title, description, event_date, event_time, format, is_free, is_members_only, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  iev.run("Brotherhood Power Hour", "Weekly live call — share wins, get coaching, build brotherhood.", "2026-04-02", "7:00 PM EST", "zoom", 0, 1, 1);
  iev.run("Purpose Deep Dive Workshop", "3-hour intensive on discovering and living your fatherhood purpose.", "2026-04-12", "10:00 AM EST", "zoom", 0, 1, 2);
  iev.run("New Member Orientation", "Get oriented to the PAPA Life platform and community.", "2026-04-05", "6:00 PM EST", "zoom", 1, 0, 3);
  iev.run("Fathers & Sons Strategy Day", "In-person day of strategy, bonding, and breakthrough.", "2026-04-26", "9:00 AM EST", "in-person", 0, 1, 4);
}

const insertLead = db.prepare(`
  INSERT INTO leads (
    invited_by, first_name, last_name, mobile_phone, business_email,
    business_name, website, street_address, address2, city, state, country,
    postal_code, consent_transactional, consent_marketing, checkout_status
  ) VALUES (
    @invited_by, @first_name, @last_name, @mobile_phone, @business_email,
    @business_name, @website, @street_address, @address2, @city, @state, @country,
    @postal_code, @consent_transactional, @consent_marketing, @checkout_status
  )
`);

try {
  const { created } = backfillIntakeSubmissionsToCrmLeads(db);
  if (created > 0) console.log(`[crm] Backfilled ${created} strategist intake(s) into CRM leads`);
} catch (e) {
  console.error("[crm] intake backfill failed:", e);
}

try {
  ensureGhlAutomationTables(db);
} catch (e) {
  console.error("[ghl-automation] table init failed:", e);
}

try {
  ensureGhlIntegrationTable(db);
} catch (e) {
  console.error("[ghl-integration] table init failed:", e);
}

// ─── Session store ────────────────────────────────────────────────────────────

const SQLiteStore = connectSqlite3(session);

// ─── Auth middleware ──────────────────────────────────────────────────────────

function requireAuth(req: Request, res: Response, next: NextFunction) {
  if ((req.session as any).adminId) return next();
  res.status(401).json({ ok: false, error: "Unauthorized" });
}

function addHours(iso: string, hours: number) {
  const start = new Date(iso);
  return new Date(start.getTime() + hours * 60 * 60 * 1000).toISOString();
}

function formatAmountDisplay(amountCents: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
  }).format(amountCents / 100);
}

function normalizeReportDate(value: unknown) {
  const text = String(value || "").trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
  return new Date().toISOString().slice(0, 10);
}

function normalizeReportFields(value: any) {
  return {
    outreach: String(value?.outreach || "").trim(),
    contentCreation: String(value?.contentCreation || "").trim(),
    scheduling: String(value?.scheduling || "").trim(),
    automation: String(value?.automation || "").trim(),
    coaching: String(value?.coaching || "").trim(),
    pipeline: String(value?.pipeline || "").trim(),
    revenue: String(value?.revenue || "").trim(),
    research: String(value?.research || "").trim(),
    win: String(value?.win || "").trim(),
  };
}

function normalizeOutcomes(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => String(item || "").trim())
    .filter(Boolean)
    .slice(0, 30);
}

function textOrNoneForReport(value: string) {
  return value.trim() || "(none logged)";
}

function cleanPublicText(value: unknown, max = 4000) {
  return String(value ?? "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}

function normalizePapaAiLead(value: unknown) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  return {
    first_name: cleanPublicText(source.first_name ?? source.firstName, 80),
    email: cleanPublicText(source.email, 160).toLowerCase(),
    phone: cleanPublicText(source.phone, 40),
  };
}

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

type ElevenLabsVoiceConfig = {
  provider: "elevenlabs";
  agent_id: string;
  agent_name: string;
  tts_model_id: string;
  voice_id: string;
  voice_name: string;
  voice_override_allowed: boolean;
};

function elevenLabsApiHeaders() {
  return {
    "xi-api-key": ELEVENLABS_API_KEY,
  };
}

async function fetchElevenLabsJson(pathname: string) {
  if (!ELEVENLABS_API_KEY) {
    throw new Error("ELEVENLABS_API_KEY is missing; Brian Keith Hill voice cannot be verified.");
  }

  const response = await fetch(`https://api.elevenlabs.io${pathname}`, {
    headers: elevenLabsApiHeaders(),
  });
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = data?.detail?.message || data?.detail || response.statusText;
    throw new Error(`ElevenLabs ${response.status}: ${message}`);
  }

  return data;
}

async function getElevenLabsVoiceConfig(): Promise<ElevenLabsVoiceConfig> {
  if (!ELEVENLABS_AGENT_ID) {
    throw new Error("ELEVENLABS_AGENT_ID is missing; Brian Keith Hill voice cannot be verified.");
  }
  if (!ELEVENLABS_EXPECTED_VOICE_ID) {
    throw new Error("ELEVENLABS_VOICE_ID is missing; refusing to use a fallback TTS voice.");
  }

  const agent = await fetchElevenLabsJson(`/v1/convai/agents/${encodeURIComponent(ELEVENLABS_AGENT_ID)}`);
  const voice = await fetchElevenLabsJson(`/v1/voices/${encodeURIComponent(ELEVENLABS_EXPECTED_VOICE_ID)}`);
  const actualVoiceId = String(agent?.conversation_config?.tts?.voice_id || "");
  const actualVoiceName = String(voice?.name || "");
  const voiceOverrideAllowed = Boolean(
    agent?.platform_settings?.overrides?.conversation_config_override?.tts?.voice_id,
  );

  const config: ElevenLabsVoiceConfig = {
    provider: "elevenlabs",
    agent_id: ELEVENLABS_AGENT_ID,
    agent_name: String(agent?.name || ""),
    tts_model_id: String(agent?.conversation_config?.tts?.model_id || ""),
    voice_id: actualVoiceId,
    voice_name: actualVoiceName,
    voice_override_allowed: voiceOverrideAllowed,
  };

  if (config.agent_name !== ELEVENLABS_EXPECTED_AGENT_NAME) {
    throw new Error(
      `ElevenLabs agent mismatch: expected "${ELEVENLABS_EXPECTED_AGENT_NAME}", got "${config.agent_name}".`,
    );
  }
  if (config.voice_id !== ELEVENLABS_EXPECTED_VOICE_ID) {
    throw new Error(
      `ElevenLabs TTS voice mismatch: expected Brian Keith Hill voice ${ELEVENLABS_EXPECTED_VOICE_ID}, got ${config.voice_id || "none"}.`,
    );
  }
  if (config.voice_name !== ELEVENLABS_EXPECTED_VOICE_NAME) {
    throw new Error(
      `ElevenLabs voice name mismatch: expected "${ELEVENLABS_EXPECTED_VOICE_NAME}", got "${config.voice_name}".`,
    );
  }
  if (config.voice_override_allowed) {
    throw new Error("ElevenLabs voice override is enabled; refusing to allow client-side TTS voice swaps.");
  }

  return config;
}

async function assertElevenLabsVoiceConfig(context: string) {
  const config = await getElevenLabsVoiceConfig();
  console.info("[elevenlabs] voice config verified", {
    context,
    provider: config.provider,
    agent_id: config.agent_id,
    agent_name: config.agent_name,
    tts_model_id: config.tts_model_id,
    voice_id: config.voice_id,
    voice_name: config.voice_name,
    voice_override_allowed: config.voice_override_allowed,
  });
  return config;
}

async function getElevenLabsWidgetConfig(conversationSignature: string) {
  const data = await fetchElevenLabsJson(
    `/v1/convai/agents/${encodeURIComponent(ELEVENLABS_AGENT_ID)}/widget?conversation_signature=${encodeURIComponent(
      conversationSignature,
    )}`,
  );
  if (!data?.widget_config || typeof data.widget_config !== "object") {
    throw new Error("ElevenLabs widget config response is missing widget_config.");
  }
  return data.widget_config;
}

async function proxyElevenLabsConvaiRest(req: Request, res: Response) {
  if (!ELEVENLABS_API_KEY) {
    return res.status(503).json({ ok: false, error: "Voice coach is not configured yet." });
  }
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ ok: false, error: "Method not allowed" });
  }

  try {
    const upstreamUrl = new URL(`https://api.elevenlabs.io/v1/convai${req.url || ""}`);
    const response = await fetch(upstreamUrl, {
      headers: elevenLabsApiHeaders(),
    });
    const body = Buffer.from(await response.arrayBuffer());
    const contentType = response.headers.get("content-type");
    const cacheControl = response.headers.get("cache-control");
    if (contentType) res.setHeader("Content-Type", contentType);
    if (cacheControl) res.setHeader("Cache-Control", cacheControl);
    res.status(response.status).send(body);
  } catch (error) {
    console.error("[elevenlabs] REST proxy error", error);
    res.status(502).json({ ok: false, error: "Voice coach proxy failed." });
  }
}

function publicVoiceWebSocketUrl(req: Request, signedUrl: string) {
  const upstream = new URL(signedUrl);
  const forwardedProto = String(req.get("x-forwarded-proto") || req.protocol || "https")
    .split(",")[0]
    .trim();
  const host = req.get("host");
  if (!host) throw new Error("Missing host header");
  const isLocalHost = /^(localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host);
  const protocol = isLocalHost && forwardedProto === "http" ? "ws" : "wss";

  const proxied = new URL(`${protocol}://${host}/api/ai/voice/ws`);
  upstream.searchParams.forEach((value, key) => {
    proxied.searchParams.append(key, value);
  });
  return proxied.toString();
}

function rejectVoiceSocket(socket: Socket, statusCode: number, statusText: string) {
  if (socket.destroyed) return;
  socket.write(
    `HTTP/1.1 ${statusCode} ${statusText}\r\n` +
      "Connection: close\r\n" +
      "Content-Type: text/plain; charset=utf-8\r\n" +
      `Content-Length: ${Buffer.byteLength(statusText)}\r\n` +
      "\r\n" +
      statusText,
  );
  socket.destroy();
}

function proxyElevenLabsVoiceWebSocket(req: IncomingMessage, socket: Socket, head: Buffer) {
  let requestUrl: URL;
  try {
    requestUrl = new URL(req.url || "", "http://localhost");
  } catch {
    rejectVoiceSocket(socket, 400, "Bad Request");
    return;
  }

  if (requestUrl.pathname !== "/api/ai/voice/ws") {
    rejectVoiceSocket(socket, 404, "Not Found");
    return;
  }

  const agentId = requestUrl.searchParams.get("agent_id") || "";
  const signature = requestUrl.searchParams.get("conversation_signature") || "";
  if (agentId !== ELEVENLABS_AGENT_ID || !signature.startsWith("cvtkn_")) {
    rejectVoiceSocket(socket, 403, "Forbidden");
    return;
  }

  const upstreamPath = `/v1/convai/conversation?${requestUrl.searchParams.toString()}`;
  const upstream = tls.connect({
    host: "api.elevenlabs.io",
    port: 443,
    servername: "api.elevenlabs.io",
  });

  const closeBoth = () => {
    if (!socket.destroyed) socket.destroy();
    if (!upstream.destroyed) upstream.destroy();
  };

  upstream.once("secureConnect", () => {
    const headers = [
      `GET ${upstreamPath} HTTP/1.1`,
      "Host: api.elevenlabs.io",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Key: ${req.headers["sec-websocket-key"] || ""}`,
      `Sec-WebSocket-Version: ${req.headers["sec-websocket-version"] || "13"}`,
      "Origin: https://bossmobilelifecoach.com",
    ];

    const protocol = req.headers["sec-websocket-protocol"];
    if (protocol) headers.push(`Sec-WebSocket-Protocol: ${protocol}`);

    upstream.write(`${headers.join("\r\n")}\r\n\r\n`);
    if (head.length > 0) upstream.write(head);
    upstream.pipe(socket);
    socket.pipe(upstream);
  });

  upstream.once("error", () => rejectVoiceSocket(socket, 502, "Bad Gateway"));
  socket.once("error", closeBoth);
  socket.once("close", closeBoth);
  upstream.once("close", closeBoth);
}

function buildConversationSummary(message: string, reply = "") {
  const clean = `${message} ${reply}`.replace(/\s+/g, " ").trim();
  return clean.length > 360 ? `${clean.slice(0, 357)}...` : clean;
}

function ghlTagSlug(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 80);
}

async function syncPapaAiContactToGhl(input: {
  first_name: string;
  email: string;
  phone?: string | null;
  source: string;
  tags: string[];
  customFields?: Record<string, unknown>;
}) {
  if (!input.email || !isValidEmail(input.email)) return null;
  const ghlCredentials = resolveGhlCredentials(db);
  if (!ghlCredentials) {
    console.warn("[ghl] Papa AI sync skipped: no GHL credentials configured");
    return null;
  }

  const [contactFirstName, ...contactLastNameParts] = (input.first_name || "Papa Life Visitor").split(/\s+/);
  const result = await ghlUpsertContactWithTags(
    {
      firstName: contactFirstName || "Papa",
      lastName: contactLastNameParts.join(" ") || undefined,
      email: input.email,
      phone: input.phone || undefined,
      source: input.source,
      tags: Array.from(new Set(input.tags.map(ghlTagSlug).filter(Boolean))),
      customFields: input.customFields,
    },
    ghlCredentials
  );

  if (!result.ok) {
    console.error("[ghl] Papa AI contact sync failed:", result.error);
    return result;
  }
  return result;
}

function savePapaAiInteraction(input: {
  session_id: string;
  mode: string;
  first_name?: string | null;
  email?: string | null;
  phone?: string | null;
  source_page?: string | null;
  user_message?: string | null;
  assistant_reply?: string | null;
  conversation_summary?: string | null;
  provider?: string | null;
  assessment_result?: unknown;
  report?: unknown;
  resources?: unknown;
}) {
  db.prepare(
    `INSERT INTO papa_ai_interactions (
      session_id, mode, first_name, email, phone, source_page, user_message, assistant_reply,
      conversation_summary, provider, assessment_result_json, report_json, recommended_resources_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    input.session_id,
    input.mode,
    input.first_name || null,
    input.email || null,
    input.phone || null,
    input.source_page || null,
    input.user_message || null,
    input.assistant_reply || null,
    input.conversation_summary || null,
    input.provider || "local",
    input.assessment_result ? JSON.stringify(input.assessment_result) : null,
    input.report ? JSON.stringify(input.report) : null,
    input.resources ? JSON.stringify(input.resources) : null
  );
}

function adminNotificationProvider() {
  if (
    process.env.AI_BOSS_GMAIL_CONNECTOR_ENDPOINT?.trim() &&
    process.env.AI_BOSS_GMAIL_CONNECTOR_TOKEN?.trim()
  ) return "gmail";
  if (process.env.RESEND_API_KEY?.trim()) return "resend";
  if (process.env.SENDGRID_API_KEY?.trim()) return "sendgrid";
  return null;
}

function adminNotificationFrom() {
  return process.env.ADMIN_NOTIFICATION_FROM?.trim() || "Papa Life <notifications@bossmobilelifecoach.com>";
}

function extractEmailAddress(value: string) {
  const match = value.match(/<([^>]+)>/);
  return (match?.[1] || value).trim();
}

function adminNotificationStatus() {
  const provider = adminNotificationProvider();
  return {
    admin_notification_email_configured: Boolean(process.env.ADMIN_NOTIFICATION_EMAIL?.trim()),
    sender_configured: Boolean(provider),
    provider,
    from_configured: Boolean(process.env.ADMIN_NOTIFICATION_FROM?.trim()),
  };
}

function recentNotificationEvents(limit = 8) {
  return db
    .prepare(
      `SELECT id, event_type, provider, recipient, subject, status, response_status, error, created_at
       FROM notification_events
       ORDER BY created_at DESC
       LIMIT ?`
    )
    .all(limit);
}

function logNotificationEvent(input: {
  event_type: string;
  provider?: string | null;
  recipient?: string | null;
  subject: string;
  status: "sent" | "skipped" | "error";
  response_status?: number | null;
  error?: string | null;
  payload?: unknown;
}) {
  db.prepare(
    `INSERT INTO notification_events
     (event_type, provider, recipient, subject, status, response_status, error, payload_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    input.event_type,
    input.provider || null,
    input.recipient || null,
    input.subject,
    input.status,
    input.response_status ?? null,
    input.error || null,
    input.payload ? JSON.stringify(input.payload).slice(0, 20000) : null
  );
}

async function sendAdminNotification(input: {
  event_type: string;
  subject: string;
  summary: string;
  payload?: unknown;
}) {
  const recipient = process.env.ADMIN_NOTIFICATION_EMAIL?.trim() || "";
  const provider = adminNotificationProvider();
  if (!recipient || !provider) {
    logNotificationEvent({
      event_type: input.event_type,
      provider,
      recipient: recipient || null,
      subject: input.subject,
      status: "skipped",
      error: !recipient ? "ADMIN_NOTIFICATION_EMAIL is not configured" : "No supported email sender is configured",
      payload: input.payload,
    });
    return { ok: false, skipped: true };
  }

  let timeout: ReturnType<typeof setTimeout> | null = null;
  try {
    const controller = new AbortController();
    timeout = setTimeout(() => controller.abort(), 8000);
    let response: globalThis.Response;
    if (provider === "gmail") {
      response = await fetch(process.env.AI_BOSS_GMAIL_CONNECTOR_ENDPOINT!.trim(), {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${process.env.AI_BOSS_GMAIL_CONNECTOR_TOKEN?.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          operation: "send",
          action_payload: { to: recipient, subject: input.subject, body: input.summary },
        }),
      });
    } else if (provider === "resend") {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: adminNotificationFrom(),
          to: [recipient],
          subject: input.subject,
          text: input.summary,
        }),
      });
    } else {
      response = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY?.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: recipient }] }],
          from: { email: extractEmailAddress(adminNotificationFrom()) },
          subject: input.subject,
          content: [{ type: "text/plain", value: input.summary }],
        }),
      });
    }
    if (timeout) clearTimeout(timeout);

    const responseText = await response.text().catch(() => "");
    logNotificationEvent({
      event_type: input.event_type,
      provider,
      recipient,
      subject: input.subject,
      status: response.ok ? "sent" : "error",
      response_status: response.status,
      error: response.ok ? null : responseText.slice(0, 1000) || `HTTP ${response.status}`,
      payload: input.payload,
    });
    return { ok: response.ok, status: response.status };
  } catch (error: any) {
    if (timeout) clearTimeout(timeout);
    logNotificationEvent({
      event_type: input.event_type,
      provider,
      recipient,
      subject: input.subject,
      status: "error",
      error: error?.message || "Notification send failed",
      payload: input.payload,
    });
    return { ok: false, error: error?.message || "Notification send failed" };
  }
}

async function sendMemberAccountActivationEmail(input: {
  recipient: string;
  firstName: string;
  activationUrl: string;
  expiresAt: string;
  memberId: number;
  transactionId?: string | null;
}) {
  const provider = adminNotificationProvider();
  const subject = "Your Papa Life Membership is active — set your portal password";
  const text = `Hello ${input.firstName || "Papa Life member"},\n\nYour $4.99 Papa Life Membership is active. Set your portal password, then sign in to access Course 11 immediately:\n${input.activationUrl}\n\nThis secure link expires ${input.expiresAt}. If you did not complete this purchase, contact support.\n\nPapa Life`;
  if (!provider || !isValidEmail(input.recipient)) {
    logNotificationEvent({
      event_type: "member_account_activation",
      provider,
      recipient: isValidEmail(input.recipient) ? input.recipient : null,
      subject,
      status: "skipped",
      error: !isValidEmail(input.recipient)
        ? "A valid paid-member email is required"
        : "No supported transactional email sender is configured",
      payload: { member_id: input.memberId, transaction_id: input.transactionId || null },
    });
    return { ok: false, skipped: true };
  }

  let timeout: ReturnType<typeof setTimeout> | null = null;
  try {
    const controller = new AbortController();
    timeout = setTimeout(() => controller.abort(), 8000);
    const from = process.env.MEMBER_NOTIFICATION_FROM?.trim() || adminNotificationFrom();
    let response: globalThis.Response;
    if (provider === "gmail") {
      response = await fetch(process.env.AI_BOSS_GMAIL_CONNECTOR_ENDPOINT!.trim(), {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${process.env.AI_BOSS_GMAIL_CONNECTOR_TOKEN?.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          operation: "send",
          action_payload: { to: input.recipient, subject, body: text },
        }),
      });
    } else if (provider === "resend") {
      response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ from, to: [input.recipient], subject, text }),
      });
    } else {
      response = await fetch("https://api.sendgrid.com/v3/mail/send", {
        method: "POST",
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY?.trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: input.recipient }] }],
          from: { email: extractEmailAddress(from) },
          subject,
          content: [{ type: "text/plain", value: text }],
        }),
      });
    }
    if (timeout) clearTimeout(timeout);
    const responseText = await response.text().catch(() => "");
    logNotificationEvent({
      event_type: "member_account_activation",
      provider,
      recipient: input.recipient,
      subject,
      status: response.ok ? "sent" : "error",
      response_status: response.status,
      error: response.ok ? null : responseText.slice(0, 1000) || `HTTP ${response.status}`,
      payload: { member_id: input.memberId, transaction_id: input.transactionId || null },
    });
    return { ok: response.ok, status: response.status };
  } catch (error: any) {
    if (timeout) clearTimeout(timeout);
    logNotificationEvent({
      event_type: "member_account_activation",
      provider,
      recipient: input.recipient,
      subject,
      status: "error",
      error: error?.message || "Account activation email failed",
      payload: { member_id: input.memberId, transaction_id: input.transactionId || null },
    });
    return { ok: false, error: error?.message || "Account activation email failed" };
  }
}

function buildPapaDailyReportMarkdown(date: string, fields: ReturnType<typeof normalizeReportFields>, outcomes: string[]) {
  return `## Papa Life Daily Work Report - ${date}

### 01. Outreach & Engagement
${textOrNoneForReport(fields.outreach)}

### 02. Content Creation
${textOrNoneForReport(fields.contentCreation)}

### 03. Content Scheduling & Publishing
${textOrNoneForReport(fields.scheduling)}

### 04. Automation & System Work
${textOrNoneForReport(fields.automation)}

### 05. Coaching & Curriculum Work
${textOrNoneForReport(fields.coaching)}

### 06. Pipeline & Revenue Activity
**Leads/Prospects:** ${textOrNoneForReport(fields.pipeline)}
**Revenue/Conversions:** ${textOrNoneForReport(fields.revenue)}

### 07. Research & Strategy
${textOrNoneForReport(fields.research)}

### Outcomes Completed
${outcomes.length > 0 ? outcomes.map((item) => `- ${item}`).join("\n") : "(none checked)"}

### Win of the Day
${textOrNoneForReport(fields.win)}`;
}

function getMemberAccessState(member: any, pricing = getPricingSettings(db)) {
  const paymentStatus = String(member?.payment_status || "paid");
  const trialEndsAt = member?.trial_expires_at || null;
  const nowMs = Date.now();
  const trialEndsMs = trialEndsAt ? new Date(trialEndsAt).getTime() : null;

  if (member?.status !== "active") {
    return {
      hasPortalAccess: false,
      billingRequired: false,
      reason: "inactive",
      payment_status: paymentStatus,
      trial_expires_at: trialEndsAt,
      trial_hours: pricing.member_trial_hours,
      amount_cents: pricing.member_price_usd_cents,
    };
  }

  if (paymentStatus === "paid") {
    return {
      hasPortalAccess: true,
      billingRequired: false,
      reason: "paid",
      payment_status: paymentStatus,
      trial_expires_at: trialEndsAt,
      trial_hours: pricing.member_trial_hours,
      amount_cents: pricing.member_price_usd_cents,
    };
  }

  if (paymentStatus === "trial") {
    const trialActive = trialEndsMs != null && trialEndsMs > nowMs;
    return {
      hasPortalAccess: trialActive,
      billingRequired: !trialActive,
      reason: trialActive ? "trial_active" : "trial_expired",
      payment_status: paymentStatus,
      trial_expires_at: trialEndsAt,
      trial_hours: pricing.member_trial_hours,
      amount_cents: pricing.member_price_usd_cents,
    };
  }

  return {
    hasPortalAccess: false,
    billingRequired: true,
    reason: "payment_required",
    payment_status: paymentStatus,
    trial_expires_at: trialEndsAt,
    trial_hours: pricing.member_trial_hours,
    amount_cents: pricing.member_price_usd_cents,
  };
}

function memberSessionPayload(member: any) {
  return {
    id: member.id,
    email: member.email,
    first_name: member.first_name,
    last_name: member.last_name,
    payment_status: member.payment_status || "paid",
    trial_expires_at: member.trial_expires_at || null,
    trial_started_at: member.trial_started_at || null,
    paid_at: member.paid_at || null,
  };
}

function loadMemberById(memberId: number) {
  return db
    .prepare(
      "SELECT id, first_name, last_name, email, status, payment_status, trial_started_at, trial_expires_at, paid_at, stripe_customer_id, stripe_checkout_session_id FROM members WHERE id = ?"
    )
    .get(memberId) as any;
}

function requireMemberSession(req: Request, res: Response, next: NextFunction) {
  if ((req.session as any).memberId) return next();
  res.status(401).json({ ok: false, error: "Unauthorized" });
}

function memberAccessScopes(member: any) {
  const memberId = Number(member?.id);
  const billing = getMemberAccessState(member);
  const curriculum = memberId > 0 && memberHasAnyCurriculumEntitlement(db, memberId);
  return {
    community: Boolean(billing.hasPortalAccess),
    curriculum,
    portal: Boolean(billing.hasPortalAccess) || curriculum,
  };
}

function requireMemberAuth(req: Request, res: Response, next: NextFunction) {
  const memberId = Number((req.session as any).memberId);
  if (!memberId) return res.status(401).json({ ok: false, error: "Unauthorized" });

  const member = loadMemberById(memberId);
  if (!member || member.status !== "active") {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  (req.session as any).memberUser = memberSessionPayload(member);
  const billing = getMemberAccessState(member);
  if (!billing.hasPortalAccess) {
    return res.status(402).json({
      ok: false,
      error: "An active Papa Life Membership is required for this community feature.",
      billing_required: true,
      billing,
      access: memberAccessScopes(member),
    });
  }

  next();
}

function requireMemberPortalAccess(req: Request, res: Response, next: NextFunction) {
  const memberId = Number((req.session as any).memberId);
  if (!memberId) return res.status(401).json({ ok: false, error: "Unauthorized" });

  const member = loadMemberById(memberId);
  if (!member || member.status !== "active") {
    return res.status(401).json({ ok: false, error: "Unauthorized" });
  }

  (req.session as any).memberUser = memberSessionPayload(member);
  const billing = getMemberAccessState(member);
  const access = memberAccessScopes(member);
  if (!access.portal) {
    return res.status(402).json({
      ok: false,
      error: "An active membership or a purchased Papa Life curriculum product is required.",
      billing_required: true,
      billing,
      access,
    });
  }

  next();
}

function appBaseUrl(req: Request) {
  const explicit =
    process.env.PUBLIC_APP_URL ||
    process.env.APP_BASE_URL ||
    process.env.PUBLIC_SITE_URL;
  if (explicit) return explicit.replace(/\/$/, "");

  const host = req.get("host");
  const forwardedProto = req.get("x-forwarded-proto");
  const proto = forwardedProto ? forwardedProto.split(",")[0].trim() : req.protocol;
  return `${proto}://${host}`;
}

function appendCheckoutTracking(url: string, member: { id?: number; email?: string }) {
  try {
    const target = new URL(url);
    target.searchParams.set("utm_source", "site");
    target.searchParams.set("utm_medium", "member_portal");
    target.searchParams.set("utm_campaign", "papa_life_paid_access");
    if (member.id) target.searchParams.set("member_id", String(member.id));
    if (member.email) target.searchParams.set("email", String(member.email));
    return target.toString();
  } catch {
    return url;
  }
}

function verifyPaymentWebhookAuth(req: Request) {
  const secret = process.env.PAYMENT_WEBHOOK_SECRET?.trim() || "";
  if (!secret) return false;
  const auth = String(req.headers.authorization || "");
  const bearer = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  const headerSecret = String(req.headers["x-payment-webhook-secret"] || "").trim();
  return bearer === secret || headerSecret === secret;
}

function loadMemberByEmail(email: string) {
  return db
    .prepare(
      "SELECT id, first_name, last_name, email, status, payment_status, trial_started_at, trial_expires_at, paid_at, stripe_customer_id, stripe_checkout_session_id FROM members WHERE email = ?"
    )
    .get(email.trim().toLowerCase()) as any;
}

function markMemberPaid(memberId: number, paidAt = new Date().toISOString()) {
  const result = db
    .prepare(
      `UPDATE members
       SET payment_status = 'paid',
           paid_at = COALESCE(paid_at, ?),
           trial_expires_at = NULL,
           status = 'active'
       WHERE id = ?`
    )
    .run(paidAt, memberId);
  return result.changes > 0;
}

function isMembershipCourse(course: { id?: number | string } | null | undefined) {
  return Number(course?.id) === PAPA_LIFE_MEMBERSHIP_COURSE_ID;
}

function splitPaidMemberName(rawName: unknown, firstName: unknown, lastName: unknown) {
  const first = cleanPublicText(firstName, 80);
  const last = cleanPublicText(lastName, 80);
  if (first && last) return { firstName: first, lastName: last };
  const parts = cleanPublicText(rawName, 160).split(/\s+/).filter(Boolean);
  return {
    firstName: first || parts[0] || "Papa",
    lastName: last || parts.slice(1).join(" ") || "Life Member",
  };
}

function findOrCreatePaidMembershipMember(input: {
  memberId?: number | null;
  email: string;
  firstName?: unknown;
  lastName?: unknown;
  displayName?: unknown;
}) {
  let member = Number.isFinite(Number(input.memberId)) ? loadMemberById(Number(input.memberId)) : null;
  if (!member && isValidEmail(input.email)) member = loadMemberByEmail(input.email);
  if (member) return { member, created: false };
  if (!isValidEmail(input.email)) throw new Error("A valid customer email is required to create the Papa Life account.");

  const names = splitPaidMemberName(input.displayName, input.firstName, input.lastName);
  const temporaryPasswordHash = bcrypt.hashSync(nanoid(48), 12);
  const enrolledAt = new Date().toISOString();
  const result = db.prepare(
    `INSERT INTO members
     (first_name, last_name, email, password_hash, status, payment_status, trial_started_at, trial_expires_at, enrolled_at)
     VALUES (?, ?, ?, ?, 'active', 'payment_required', NULL, NULL, ?)`
  ).run(names.firstName, names.lastName, input.email.trim().toLowerCase(), temporaryPasswordHash, enrolledAt);
  member = loadMemberById(Number(result.lastInsertRowid));
  if (!member) throw new Error("Unable to create the paid Papa Life member account.");
  return { member, created: true };
}

function issueMemberAccountActivation(memberId: number) {
  const rawToken = nanoid(48);
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + MEMBER_ACCOUNT_ACTIVATION_HOURS * 60 * 60 * 1000).toISOString();
  db.prepare(
    "UPDATE member_account_activations SET used_at = COALESCE(used_at, datetime('now')) WHERE member_id = ? AND purpose = 'set_password' AND used_at IS NULL"
  ).run(memberId);
  db.prepare(
    "INSERT INTO member_account_activations (member_id, token_hash, purpose, expires_at) VALUES (?, ?, 'set_password', ?)"
  ).run(memberId, tokenHash, expiresAt);
  return { rawToken, expiresAt };
}

function memberActivationByToken(rawToken: string) {
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  return db.prepare(
    `SELECT a.id, a.member_id, a.expires_at, a.used_at, m.email, m.first_name, m.last_name, m.status, m.payment_status
     FROM member_account_activations a
     JOIN members m ON m.id = a.member_id
     WHERE a.token_hash = ? AND a.purpose = 'set_password'
     LIMIT 1`
  ).get(tokenHash) as any;
}

function issueMemberPasswordReset(memberId: number) {
  const rawToken = nanoid(48);
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  db.prepare(
    "UPDATE member_account_activations SET used_at = COALESCE(used_at, datetime('now')) WHERE member_id = ? AND purpose = 'reset_password' AND used_at IS NULL"
  ).run(memberId);
  db.prepare(
    "INSERT INTO member_account_activations (member_id, token_hash, purpose, expires_at) VALUES (?, ?, 'reset_password', ?)"
  ).run(memberId, tokenHash, expiresAt);
  return { rawToken, expiresAt };
}

function memberPasswordResetByToken(rawToken: string) {
  const tokenHash = createHash("sha256").update(rawToken).digest("hex");
  return db.prepare(
    `SELECT a.id, a.member_id, a.expires_at, a.used_at, m.email, m.first_name, m.last_name, m.status
     FROM member_account_activations a
     JOIN members m ON m.id = a.member_id
     WHERE a.token_hash = ? AND a.purpose = 'reset_password'
     LIMIT 1`
  ).get(tokenHash) as any;
}

async function sendMemberPasswordResetEmail(input: {
  recipient: string;
  firstName: string;
  resetUrl: string;
  expiresAt: string;
  memberId: number;
}) {
  const provider = adminNotificationProvider();
  const subject = "Reset your Papa Life password";
  const text = `Hello ${input.firstName || "Papa Life member"},\n\nWe received a request to reset your Papa Life password. Use this secure link within two hours:\n${input.resetUrl}\n\nIf you did not request this, you can ignore this message. Your current password will remain unchanged.\n\nPapa Life`;
  if (!provider || !isValidEmail(input.recipient)) {
    logNotificationEvent({ event_type: "member_password_reset", provider, recipient: isValidEmail(input.recipient) ? input.recipient : null, subject, status: "skipped", error: "No supported transactional email sender is configured", payload: { member_id: input.memberId } });
    return { ok: false, skipped: true };
  }
  const from = process.env.MEMBER_NOTIFICATION_FROM?.trim() || adminNotificationFrom();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = provider === "gmail"
      ? await fetch(process.env.AI_BOSS_GMAIL_CONNECTOR_ENDPOINT!.trim(), {
          method: "POST",
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${process.env.AI_BOSS_GMAIL_CONNECTOR_TOKEN?.trim()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            operation: "send",
            action_payload: { to: input.recipient, subject, body: text },
          }),
        })
      : provider === "resend"
        ? await fetch("https://api.resend.com/emails", { method: "POST", signal: controller.signal, headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY?.trim()}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to: [input.recipient], subject, text }) })
        : await fetch("https://api.sendgrid.com/v3/mail/send", { method: "POST", signal: controller.signal, headers: { Authorization: `Bearer ${process.env.SENDGRID_API_KEY?.trim()}`, "Content-Type": "application/json" }, body: JSON.stringify({ personalizations: [{ to: [{ email: input.recipient }] }], from: { email: extractEmailAddress(from) }, subject, content: [{ type: "text/plain", value: text }] }) });
    const responseText = await response.text().catch(() => "");
    logNotificationEvent({ event_type: "member_password_reset", provider, recipient: input.recipient, subject, status: response.ok ? "sent" : "error", response_status: response.status, error: response.ok ? null : responseText.slice(0, 1000), payload: { member_id: input.memberId } });
    return { ok: response.ok };
  } catch (error: any) {
    logNotificationEvent({ event_type: "member_password_reset", provider, recipient: input.recipient, subject, status: "error", error: error?.message || "Password reset email failed", payload: { member_id: input.memberId } });
    return { ok: false };
  } finally {
    clearTimeout(timeout);
  }
}

function recentMemberPaymentEvents(limit = 25) {
  return db
    .prepare(
      `SELECT e.id, e.member_id, e.provider, e.transaction_id, e.email, e.amount_cents, e.created_at,
              m.first_name, m.last_name, m.payment_status
       FROM member_payment_events e
       LEFT JOIN members m ON m.id = e.member_id
       ORDER BY e.created_at DESC
       LIMIT ?`
    )
    .all(limit);
}

function adminIntegrationStatusPayload() {
  const ai = getPapaAiStatus();
  const automation = automationStatusPayload(db);
  const ghlCredentials = resolveGhlCredentials(db);
  const pricing = getPricingSettings(db);
  const checkoutProvider = STRIPE_SECRET_KEY ? "stripe" : "fastpay";
  const email = adminNotificationStatus();

  return {
    ai,
    payment: {
      stripe_configured: Boolean(STRIPE_SECRET_KEY),
      checkout_provider: checkoutProvider,
      checkout_payment_link_configured: false, // Legacy payment links are explicitly retired for new members.
      payment_webhook_configured: Boolean(process.env.PAYMENT_WEBHOOK_SECRET?.trim()),
      manual_mark_paid_available: true,
    },
    crm: {
      ghl_api_configured: Boolean(ghlCredentials?.token),
      ghl_token_via: ghlCredentials?.source || null,
      cloud_webhook_configured: Boolean(automation.cloud_webhook_configured),
      webhook_auth_configured: String(automation.webhook_auth || "").startsWith("Bearer token required"),
    },
    email,
    recent_notifications: recentNotificationEvents(5),
  };
}

const PAPA_LIFE_MONTHLY_PRICE_ID = (process.env.PAPA_LIFE_MONTHLY_STRIPE_PRICE_ID || "").trim();
const PAPA_LIFE_APPROVED_STRIPE_ACCOUNT = "acct_1AAmQSHTXZZV4XVQ";
const PAPA_LIFE_APPROVED_STRIPE_PRODUCT = "prod_UtmLGTR1BgZODY";
const PAPA_LIFE_APPROVED_GHL_LOCATION = "BYx4g32AidgEkTBg7nLQ";

async function verifyCurrentPapaLifeSubscriptionPrice(): Promise<void> {
  if (!STRIPE_SECRET_KEY || !PAPA_LIFE_MONTHLY_PRICE_ID) {
    throw new Error("Papa Life membership billing is being updated. No charge was made.");
  }
  // Fail closed if a secret for the old Alpha-era Stripe account is configured instead.
  const headers = { Authorization: `Bearer ${STRIPE_SECRET_KEY}` };
  const [accountResponse, priceResponse] = await Promise.all([
    fetch("https://api.stripe.com/v1/account", { headers }),
    fetch(`https://api.stripe.com/v1/prices/${encodeURIComponent(PAPA_LIFE_MONTHLY_PRICE_ID)}`, { headers }),
  ]);
  if (!accountResponse.ok || !priceResponse.ok) {
    throw new Error("Papa Life's approved Stripe billing connection could not be verified.");
  }
  const account = await accountResponse.json() as any;
  const price = await priceResponse.json() as any;
  if (account.id !== PAPA_LIFE_APPROVED_STRIPE_ACCOUNT ||
      price.id !== PAPA_LIFE_MONTHLY_PRICE_ID ||
      price.product !== PAPA_LIFE_APPROVED_STRIPE_PRODUCT ||
      price.metadata?.location_id !== PAPA_LIFE_APPROVED_GHL_LOCATION ||
      price.active !== true || price.currency !== "usd" ||
      price.unit_amount !== 499 || price.type !== "recurring" ||
      price.recurring?.interval !== "month" || price.recurring?.interval_count !== 1) {
    throw new Error("Legacy monthly membership checkout is retired and not authorized.");
  }
}

async function stripeCreateCheckoutSession(payload: URLSearchParams) {
  if (!STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }

  const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: payload.toString(),
  });

  const json = await response.json() as any;
  if (!response.ok) {
    throw new Error(json?.error?.message || "Stripe checkout session creation failed");
  }
  return json;
}

async function stripeRetrieveCheckoutSession(sessionId: string) {
  if (!STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }
  const url = `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`;
  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
    },
  });
  const json = await response.json() as any;
  if (!response.ok) {
    throw new Error(json?.error?.message || "Stripe session lookup failed");
  }
  return json;
}

function requireResearchLabAccess(req: Request, res: Response, next: NextFunction) {
  const u = (req.session as any).adminUser as { username?: string } | undefined;
  if (!isResearchLabWebUser(u?.username)) {
    return res.status(403).json({ ok: false, error: "Research Lab is restricted" });
  }
  next();
}

const allowedAiOrigins = new Set([
  "https://papalifecoach.com",
  "https://www.papalifecoach.com",
  "https://bossmobilelifecoach.com",
  "https://www.bossmobilelifecoach.com",
  "http://localhost:3000",
  "http://localhost:4173",
]);

const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://unpkg.com https://static.cloudflareinsights.com https://in.heycatch.ai https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://api.elevenlabs.io https://api.us.elevenlabs.io wss://api.elevenlabs.io wss://api.us.elevenlabs.io https://api.liveavatar.com wss://api.liveavatar.com https://*.livekit.cloud wss://*.livekit.cloud https://cloudflareinsights.com https://in.heycatch.ai https://www.google-analytics.com https://region1.google-analytics.com",
  `media-src 'self' blob: data: https://ai.bossmobilelifecoach.com ${alwaysRightThere.stream}`,
  "frame-src 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

function securityHeaders(_req: Request, res: Response, next: NextFunction) {
  res.setHeader("Content-Security-Policy", contentSecurityPolicy);
  // HTTPS is enforced at the public edge; instruct browsers to retain HTTPS.
  if (_req.secure || _req.headers["x-forwarded-proto"] === "https") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  next();
}

const aiRateBuckets = new Map<string, { count: number; resetAt: number }>();

function aiClientId(req: Request) {
  const forwarded = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  return forwarded || req.socket.remoteAddress || req.ip || "unknown";
}

function papaAiCors(req: Request, res: Response, next: NextFunction) {
  const origin = req.get("origin");
  if (origin && allowedAiOrigins.has(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
  res.setHeader("Access-Control-Max-Age", "86400");
  if (req.method === "OPTIONS") return res.status(204).end();
  next();
}

function papaAiRateLimit(maxRequests = 30, windowMs = 10 * 60 * 1000) {
  return (req: Request, res: Response, next: NextFunction) => {
    const now = Date.now();
    const key = `${aiClientId(req)}:${req.path}`;
    const bucket = aiRateBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      aiRateBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    bucket.count += 1;
    if (bucket.count > maxRequests) {
      return res.status(429).json({
        ok: false,
        error: "Too many requests. Please pause for a few minutes and try again.",
      });
    }
    next();
  };
}

type ServerRenderedPage = {
  status: number;
  title: string;
  description: string;
  keywords?: string;
  bodyHtml: string;
  noindex?: boolean;
  courseSchema?: { name: string; description: string };
};

type StaticServerPage = {
  title: string;
  description: string;
  keywords?: string;
  eyebrow: string;
  headline: string;
  intro: string;
  sections: Array<{ heading: string; body: string }>;
  cta?: { label: string; href: string };
  noindex?: boolean;
};

const STATIC_SERVER_PAGES: Record<string, StaticServerPage> = {
  "/": {
    title: "Papa Life - A Practical Path for Fathers of Adult Children",
    description:
      "Papa Life helps fathers understand distance, tension, and changing roles with adult children and begin rebuilding connection with humility, faith, and practical next steps.",
    keywords: "fathers of adult children, fatherhood assessment, reconnect with adult child, PAPA Framework, Papa Life",
    eyebrow: "Papa Life Coach",
    headline: "Papa Life gives fathers a practical path back to connection.",
    intro:
      "For fathers whose adult sons or daughters feel distant, guarded, or silent, Papa Life offers assessment, guided lessons, AI coaching, and the PAPA Framework: Presence, Authority, Purpose, and Alignment.",
    sections: [
      {
        heading: "Start with clarity",
        body:
          "Take the 2-minute fatherhood check-in to name where things stand and identify the first honest step toward closing the gap.",
      },
      {
        heading: "Learn the new role",
        body:
          "Use the free workshop and course library to move from pressure and control into listening, humility, consistency, and trust.",
      },
      {
        heading: "Practice the path",
        body:
          "Papa Life combines practical coaching, reflection tools, digital coaching resources, and support for fathers rebuilding adult-child relationships.",
      },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/assessment" },
  },
  "/ai-coach": {
    title: "Papa Life AI Coach | Biblical Fatherhood Coaching",
    description:
      "Ask the Papa Life AI Coach for practical guidance for fathers of adult children, including assessment, resources, prayer, Bible study, Tuesday Live support, and course guidance.",
    eyebrow: "AI Coach",
    headline: "Ask for guidance when you need words, next steps, or perspective.",
    intro:
      "The Papa Life AI Coach helps fathers think through distance, tension, faith, repair, and practical next steps with adult children.",
    sections: [
      { heading: "Assessment help", body: "Use the coach to understand your PAPA scores and what they suggest about Presence, Authority, Purpose, and Alignment." },
      { heading: "Resource guidance", body: "Get pointed toward lessons, guided course resources, Tuesday Live support, and practical exercises." },
    ],
    cta: { label: "Start the AI Coach", href: "/ai-coach" },
  },
  "/tuesday": {
    title: "Papa Life Tuesday Live | August 25, 2026 Replay",
    description:
      "Watch the Papa Life Tuesday Live replay for August 25, 2026: Consistency After the Conversation.",
    keywords: "Papa Life Tuesday Live, fathers of adult children, Consistency After the Conversation, Brian Keith Hill",
    eyebrow: "Papa Life Tuesday Live Replay",
    headline: "Consistency After the Conversation",
    intro:
      "The conversation is only the beginning. Stay present, keep your word, and rebuild trust through small, consistent deposits over time.",
    sections: [
      {
        heading: "For Fathers of Adult Children",
        body:
          "The goal is not one perfect conversation. Stay humble. Stay present. Keep showing up. As long as you are both alive, it is not too late.",
      },
    ],
    cta: { label: "Join Tuesday Live on Google Meet", href: "https://meet.google.com/ohx-nvaf-stt" },
  },
  "/tuesday-live": {
    title: "Papa Life Tuesday Live | August 25, 2026 Replay",
    description:
      "Watch the Papa Life Tuesday Live replay for August 25, 2026: Consistency After the Conversation.",
    keywords: "Papa Life Tuesday Live, fathers of adult children, Consistency After the Conversation, Brian Keith Hill",
    eyebrow: "Papa Life Tuesday Live Replay",
    headline: "Consistency After the Conversation",
    intro:
      "The conversation is only the beginning. Stay present, keep your word, and rebuild trust through small, consistent deposits over time.",
    sections: [
      {
        heading: "For Fathers of Adult Children",
        body:
          "The goal is not one perfect conversation. Stay humble. Stay present. Keep showing up. As long as you are both alive, it is not too late.",
      },
    ],
    cta: { label: "Join Tuesday Live on Google Meet", href: "https://meet.google.com/ohx-nvaf-stt" },
  },
  "/resources": {
    title: "Papa Life Resources | Papa Life Coach",
    description: "Free and learning resources for fathers rebuilding connection with adult children through Papa Life.",
    eyebrow: "Resources",
    headline: "Find tools for reflection, repair, and relationship growth.",
    intro:
      "Papa Life resources include the free relationship assessment, the first workshop lesson, AI coaching, course previews, books, podcast material, and Tuesday Live support.",
    sections: [
      { heading: "Free starting points", body: "Begin with the assessment, Papa Life AI Coach, and the free workshop for fathers of adult children." },
      { heading: "Member path", body: "Members continue into guided lessons, reflection tools, and support organized around the PAPA Framework." },
    ],
    cta: { label: "View Courses", href: "/courses" },
  },
  "/books": {
    title: "Papa Life Books | Papa Life Coach",
    description: "Books and written resources from Brian Keith Hill for fathers navigating distance with adult children.",
    eyebrow: "Books",
    headline: "Written guidance for the fatherhood season no one prepared you for.",
    intro:
      "Brian Keith Hill's work speaks to fathers carrying silence, shame, hope, and the desire to rebuild trust with adult children.",
    sections: [
      { heading: "Core message", body: "As long as both of you are alive, repair is still possible one honest step at a time." },
      { heading: "What to do next", body: "Pair the written material with the free assessment and Papa Life course path for steady action." },
    ],
    cta: { label: "Start the Free Workshop", href: "/papa-first-lesson" },
  },
  "/podcast": {
    title: "Papa Life Podcast | Papa Life Coach",
    description: "Podcast resources for fathers learning to reconnect with adult children through humility, presence, and practical action.",
    eyebrow: "Podcast",
    headline: "Listen for language, perspective, and next steps.",
    intro:
      "Papa Life podcast material supports fathers who want a calmer, wiser way to handle distance, silence, and difficult conversations.",
    sections: [
      { heading: "For strained relationships", body: "Episodes focus on adult-child distance, fatherhood identity, repair, faith, and emotional maturity." },
      { heading: "Keep moving", body: "Use the podcast alongside the assessment, workshop, and guided lessons." },
    ],
    cta: { label: "Explore Papa Life", href: "/courses" },
  },
  "/membership": {
    title: "Papa Life Courses | Papa Life Coach",
    description: "Papa Life courses give fathers structure, lessons, reflection tools, and support for rebuilding adult-child relationships.",
    eyebrow: "Courses",
    headline: "Build consistency instead of relying on one emotional moment.",
    intro:
      "Self-guided courses help fathers keep practicing Presence, Authority, Purpose, and Alignment through guided lessons and reflection tools.",
    sections: [
      { heading: "Course structure", body: "Work through practical lessons built for fathers navigating relationships with adult children." },
      { heading: "Ongoing support", body: "Use AI coaching, resources, and community-oriented support to stay steady." },
    ],
    cta: { label: "Explore Papa Life Courses", href: "/courses" },
  },
  "/contact": {
    title: "Contact Papa Life Coach",
    description: "Contact Brian Keith Hill and Papa Life Coach about Papa Life, fatherhood coaching, and support.",
    eyebrow: "Contact",
    headline: "Reach out when you are ready for support.",
    intro:
      "Papa Life Coach supports fathers, families, and leaders who want clearer next steps and stronger relationships.",
    sections: [
      { heading: "Start here", body: "If you are a father trying to reconnect with an adult child, the free assessment is the best first step." },
      { heading: "For broader support", body: "Use the AI Coach or course catalog to get oriented around resources and next actions." },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/assessment" },
  },
  "/papa-first-lesson": {
    title: "Free Papa Life Workshop | First Lesson",
    description: "A free first lesson for fathers learning the new role with adult children.",
    eyebrow: "Free Workshop",
    headline: "Learn why the old fatherhood role stops working with adult children.",
    intro:
      "This first lesson helps fathers understand distance, tension, and the shift from control to presence.",
    sections: [
      { heading: "What you will learn", body: "Why well-meaning fathers get stuck, how authority changes, and what one steady next step can look like." },
      { heading: "Continue the path", body: "After the workshop, members can continue through guided Papa Life courses and reflection tools." },
    ],
    cta: { label: "Watch the Free Lesson", href: "/papa-first-lesson" },
  },
  "/assessment": {
    title: "2-Minute Fatherhood Check-In | Papa Life",
    description:
      "A short fatherhood check-in to help you see where things stand with your adult child and choose a practical next step.",
    keywords: "father adult child relationship assessment, PAPA framework, fatherhood coaching",
    eyebrow: "Fatherhood Check-In",
    headline: "Your grown child stopped talking to you. It does not have to stay that way.",
    intro:
      "Take the 2-minute check-in to see where things stand with your adult son or daughter and identify a first step toward closing the gap.",
    sections: [
      { heading: "Purpose", body: "Know who you are now that fatherhood is no longer centered on daily provision and control." },
      { heading: "Authority", body: "Lead through character, humility, and consistency instead of pressure or position." },
      { heading: "Presence", body: "Listen before fixing and become safe enough for honest conversation." },
      { heading: "Alignment", body: "Close the gap between your values, words, and daily actions." },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/assessment" },
  },
  "/my-journey": {
    title: "My Fatherhood Journey | Papa Life",
    description:
      "A private, interactive Papa Life journey that helps fathers reflect, practice healthier relationship patterns, and track meaningful growth.",
    eyebrow: "Your Private Journey",
    headline: "Turn the wheel and take the next honest step.",
    intro:
      "Move through awareness, engagement, understanding, action, and reconnection with guided reflection focused on your relationship with your child.",
    sections: [
      { heading: "See where you are", body: "Choose your season of fatherhood and your child's life stage so the journey meets you where the relationship is today." },
      { heading: "Do the work", body: "Use PIES and FOES reflection, relationship practices, and private prompts to turn insight into one practical action." },
      { heading: "Return and continue", body: "Save your progress privately, revisit completed steps, and keep building presence, safety, and trust over time." },
    ],
    cta: { label: "Start My Fatherhood Journey", href: "/my-journey" },
    noindex: true,
  },
  "/relationship-assessment": {
    title: "2-Minute Fatherhood Check-In | Papa Life",
    description:
      "Where Are You With Your Adult Child? Take the 2-Minute Check-In and identify a practical place to begin rebuilding connection.",
    eyebrow: "2-Minute Fatherhood Check-In",
    headline: "Where Are You With Your Adult Child?",
    intro:
      "Take the 2-Minute Check-In to notice where things stand today and choose an honest, practical next step.",
    sections: [
      { heading: "A place to begin", body: "Notice how communication feels, where trust may need rebuilding, and what you can begin changing first." },
      { heading: "A practical next step", body: "Use what you notice as a starting point for reflection, a Papa Life conversation, or one small action." },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/relationship-assessment" },
  },
  "/adult-son-relationship": {
    title: "Adult Son Relationship Help for Fathers | Papa Life Coach",
    description:
      "Guidance for fathers rebuilding connection with an adult son without control, lectures, or walking on eggshells.",
    keywords: "adult son relationship, father son estrangement, reconnect with adult son",
    eyebrow: "Adult Son Relationship",
    headline: "Your adult son does not need a boss. He needs a father who shows up differently.",
    intro:
      "When the relationship feels strained, distant, or silent, you can change how you lead without losing yourself.",
    sections: [
      { heading: "What fathers get wrong", body: "Fixing instead of listening, lecturing when he needed space, and treating conversations like performance reviews." },
      { heading: "A better path forward", body: "The PAPA Framework gives language and steps when emotions run high and words fail." },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/assessment" },
  },
  "/adult-daughter-relationship": {
    title: "Adult Daughter Relationship Help for Fathers | Papa Life Coach",
    description:
      "Support for fathers who want a deeper, safer connection with an adult daughter after years of tension, silence, or misunderstanding.",
    keywords: "adult daughter relationship, father daughter estrangement, reconnect with adult daughter",
    eyebrow: "Adult Daughter Relationship",
    headline: "She is not little anymore, but she still needs to know she is seen.",
    intro:
      "Fathers of adult daughters often feel dismissed, shut out, or unsure what to say. Trust can be rebuilt without forcing it.",
    sections: [
      { heading: "Why daughters pull away", body: "Old hurts, unspoken expectations, and a lack of emotional safety can create distance." },
      { heading: "What changes", body: "Presence over performance, curiosity over control, and small steady contact over dramatic speeches." },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/assessment" },
  },
  "/why-adult-children-pull-away": {
    title: "Why Adult Children Pull Away From Their Fathers | Papa Life Coach",
    description:
      "Understand why grown sons and daughters create distance and what fathers can do that actually helps.",
    keywords: "why adult children pull away, adult child distance, fatherhood transition",
    eyebrow: "Adult Child Distance",
    headline: "When they pull away, it is rarely because they stopped caring.",
    intro:
      "Distance is often a signal, not a verdict on your worth as a father.",
    sections: [
      { heading: "Common patterns", body: "Control disguised as care, criticism disguised as wisdom, and absence disguised as providing." },
      { heading: "What helps", body: "Stop demanding closeness on your timeline and start building safety in small moments." },
    ],
    cta: { label: "Start with the Assessment", href: "/assessment" },
  },
  "/father-child-estrangement": {
    title: "Father-Child Estrangement Help | Papa Life Coach",
    description:
      "Hope and practical steps for fathers in estrangement with an adult son or daughter from a coach who lived it.",
    keywords: "father child estrangement, estranged adult child, reconcile with adult child",
    eyebrow: "Estrangement Help",
    headline: "Estrangement hurts. It does not have to be the last chapter.",
    intro:
      "As long as you are both alive, repair is still possible one honest step at a time.",
    sections: [
      { heading: "What estrangement asks", body: "Not a performance of change, but real change. Not one letter that fixes years, but a new way of showing up." },
      { heading: "Start where you are", body: "Name the truth without drowning in blame and get support so you are not navigating this alone." },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/assessment" },
  },
  "/welcome-to-papa-life": {
    title: "Papa Life | Help for Fathers of Adult Children",
    description:
      "Papa Life helps fathers of adult children move from distance, silence, and regret toward humility, safer communication, renewed hope, and the possibility of reconnection.",
    keywords: "help for fathers of adult children, family estrangement, reconnect with adult child, Papa Life",
    eyebrow: "From Distance to Reconnection",
    headline: "Your Adult Child May Be Grown, but Your Fatherhood Is Not Finished.",
    intro:
      "If silence, distance, regret, or unresolved hurt has come between you and your adult child, Papa Life was created with fathers like you in mind.",
    sections: [
      { heading: "A safer way forward", body: "Papa Life helps fathers listen, accept healthy responsibility, communicate with humility, and rebuild trust through consistent actions." },
      { heading: "No false promises", body: "We cannot control another person's response. We can change how we show up." },
    ],
    cta: { label: "Explore Papa Life Courses", href: "/courses" },
  },
  "/papa-framework": {
    title: "The PAPA Framework for Fathers | Presence, Authority, Purpose, Alignment",
    description:
      "Learn the PAPA framework, four pillars that help fathers lead with clarity, character, presence, and integrity with adult children.",
    keywords: "PAPA framework, fatherhood framework, Presence Authority Purpose Alignment",
    eyebrow: "PAPA Framework",
    headline: "Four pillars. One mission: become the father your adult child can trust again.",
    intro:
      "Presence, Authority, Purpose, and Alignment give fathers a map when adult-child relationships feel harder than they should.",
    sections: [
      { heading: "Purpose", body: "Know why you were built for this role beyond paychecks and provider identity." },
      { heading: "Authority", body: "Lead without control and trade force for grounded character." },
      { heading: "Presence", body: "Show up without fixing everything and let your child feel seen, not managed." },
      { heading: "Alignment", body: "Close the gap between who you say you are and how you live." },
    ],
    cta: { label: "Take the 2-Minute Check-In", href: "/assessment" },
  },
  "/father-friendly-practice": {
    title: "Our Father-Friendly Practice | Papa Life Coach",
    description:
      "How Papa Life applies the Alameda County Fathers Corps Father-Friendly Principles to serving fathers of adult children.",
    keywords: "father-friendly principles, Alameda County Fathers Corps, fathers of adult children, fatherhood services, Papa Life",
    eyebrow: "Father-Friendly Practice",
    headline: "Fathers should be seen, welcomed, supported, and expected to participate.",
    intro:
      "Papa Life uses the Alameda County Fathers Corps Father-Friendly Principles as a practical local benchmark for father-centered service, especially for fathers whose children are adults.",
    sections: [
      { heading: "Father-centered design", body: "Papa Life is built around fathers of adult children and the realities of distance, silence, regret, role transition, and reconnection." },
      { heading: "Father-specific support", body: "The 2-Minute Fatherhood Check-In, PAPA Framework, courses, AI coaching, guided course resources, and live teaching are designed specifically for fathers." },
      { heading: "Father participation", body: "Papa Life works with the father's responsibility and choices. The work begins with listening, self-examination, growth, and consistent action rather than controlling an adult child." },
      { heading: "Partner development", body: "Papa Life is developing provider training, peer-father pathways, referral relationships, and father-feedback practices for stronger father-friendly service." },
    ],
    cta: { label: "Explore Papa Life", href: "/" },
  },
  "/about-brian-keith-hill": {
    title: "Brian Keith Hill | Founder of Boss Mobility and Papa Life",
    description:
      "Meet Brian Keith Hill, founder of Boss Mobility and Papa Life, a Scripture-centered coaching movement serving fathers of adult children.",
    keywords: "Brian Keith Hill, Boss Mobility, Papa Life Coach, Papa Life founder, fatherhood coach",
    eyebrow: "Founder of Boss Mobility and Papa Life",
    headline: "Brian Keith Hill",
    intro:
      "Brian Keith Hill is the founder of Boss Mobility and Papa Life, a Scripture-centered fatherhood coaching movement helping fathers of adult children become safer, more present, and better prepared for healthy reconnection.",
    sections: [
      { heading: "More than a decade of service", body: "For more than ten years, Brian has worked through Boss Mobility as a coach, teacher, mentor, and community builder. Papa Life is the focused expression of that work for fathers facing distance, silence, tension, or unresolved hurt with adult children." },
      { heading: "One clear family of brands", body: "Brian Keith Hill is the founder and public voice. Boss Mobility is the established company and organizational home. Papa Life is its specialized fatherhood movement and community." },
      { heading: "Why the work is personal", body: "Brian's own fatherhood story and reconciliation journey shape the practical, honest way Papa Life supports fathers." },
      { heading: "What he brings", body: "Scripture-centered coaching, clear language, responsible technology, and frameworks that turn good intentions into daily practice." },
    ],
    cta: { label: "Explore Papa Life", href: "/" },
  },
  "/privacy": {
    title: "Privacy Policy | Papa Life Coach",
    description: "How Papa Life Coach and Papa Life handle visitor, lead, AI coach, and member information.",
    eyebrow: "Privacy",
    headline: "Privacy Policy",
    intro:
      "Papa Life Coach and Papa Life collect information needed to provide coaching resources, assessments, AI coach interactions, membership features, and follow-up support.",
    sections: [
      { heading: "Information use", body: "Information may be used to respond to requests, personalize resources, operate the site, and improve services." },
      { heading: "Your choices", body: "Visitors and members may contact Papa Life Coach about their information and communication preferences." },
    ],
  },
  "/terms": {
    title: "Terms of Use | Papa Life Coach",
    description: "Terms for using Papa Life Coach, Papa Life resources, AI coaching, assessments, and member features.",
    eyebrow: "Terms",
    headline: "Terms of Use",
    intro:
      "By using Papa Life Coach and Papa Life resources, visitors agree to use the site responsibly and understand that coaching resources do not replace professional medical, mental health, legal, or financial advice.",
    sections: [
      { heading: "Site use", body: "Resources, assessments, and AI coaching are provided for education, reflection, and coaching support." },
      { heading: "Courses", body: "Member features and paid access are governed by the purchase and access terms shown during signup." },
    ],
  },
  "/member-login": {
    title: "Member Login | Papa Life",
    description: "Sign in to the Papa Life member portal.",
    eyebrow: "Members",
    headline: "Sign in to continue your Papa Life path.",
    intro:
      "Members can access course lessons, progress tracking, journal prompts, and the Papa Life resource library.",
    sections: [{ heading: "Member portal", body: "Use your Papa Life account to continue lessons and track your progress." }],
    cta: { label: "Sign In", href: "/member-login" },
    noindex: true,
  },
  "/member-forgot-password": {
    title: "Reset Papa Life Password",
    description: "Request a secure password-reset link for your Papa Life member account.",
    eyebrow: "Member Access",
    headline: "Get back into your Papa Life account.",
    intro: "Enter your member email address to request a secure, time-limited password-reset link.",
    sections: [{ heading: "Secure recovery", body: "For privacy, the response does not reveal whether an email address is registered." }],
    noindex: true,
  },
  "/member-reset-password": {
    title: "Choose a New Papa Life Password",
    description: "Use a secure reset link to choose a new Papa Life member password.",
    eyebrow: "Member Access",
    headline: "Choose a new password.",
    intro: "Valid reset links are time-limited and can be used only once.",
    sections: [{ heading: "Secure reset", body: "If your link has expired or was already used, request a new one from the forgot-password page." }],
    noindex: true,
  },
  "/member-register": {
    title: "Create Member Account | Papa Life",
    description: "Create a Papa Life member account.",
    eyebrow: "Members",
    headline: "Create your Papa Life member account.",
    intro:
      "Registration gives members access to the course portal, progress tools, and learning resources.",
    sections: [{ heading: "Continue after signup", body: "After creating an account, members can sign in and continue the Papa Life course path." }],
    cta: { label: "Create Account", href: "/member-register" },
    noindex: true,
  },
  "/member-billing": {
    title: "Papa Life Billing",
    description: "New monthly enrollment is closed.",
    eyebrow: "Billing",
    headline: "Explore available Papa Life courses.",
    intro: "Previously enrolled members can use their existing portal. New visitors should explore the course catalog.",
    sections: [{ heading: "Secure checkout", body: "Use the published course catalog and verified payment instructions." }],
    noindex: true,
  },
  "/join": {
    title: "Explore Papa Life Courses",
    description: "New monthly enrollment is closed. Explore currently offered self-paced courses.",
    eyebrow: "Papa Life Courses",
    headline: "Explore Papa Life courses and guided learning.",
    intro: "New monthly enrollment is closed; current offerings appear in the course catalog.",
    sections: [{ heading: "No free trial", body: "New recurring enrollment is not available." }],
    noindex: true,
  },
  "/member-activate": {
    title: "Activate Papa Life Membership",
    description: "Set your Papa Life member password and activate access to Course 11.",
    eyebrow: "Member activation",
    headline: "Activate your Papa Life membership.",
    intro: "Use the secure activation link sent after successful payment to set your password and enter Course 11.",
    sections: [{ heading: "Secure activation", body: "Activation links are tied to the paid member account and expire for security." }],
    noindex: true,
  },
  "/portal": {
    title: "Papa Life Member Portal",
    description: "Member portal for Papa Life courses, progress, journal prompts, events, and resources.",
    eyebrow: "Member Portal",
    headline: "Continue your Papa Life lessons and reflection work.",
    intro: "The portal contains member course lessons, progress tracking, daily reflection, events, and resource library access.",
    sections: [{ heading: "Members only", body: "Sign in to view your lessons and track your progress." }],
    noindex: true,
  },
  "/login": {
    title: "Admin Login | Papa Life Coach",
    description: "Admin login for Papa Life Coach.",
    eyebrow: "Admin",
    headline: "Admin login",
    intro: "This page is for authorized Papa Life Coach administrators.",
    sections: [{ heading: "Restricted access", body: "Sign in with an authorized account to manage site content and operations." }],
    noindex: true,
  },
  "/crm": {
    title: "CRM Intake | Papa Life Coach",
    description: "CRM intake form for Papa Life Coach.",
    eyebrow: "CRM",
    headline: "CRM intake",
    intro: "This intake page collects lead and relationship context for follow-up.",
    sections: [{ heading: "Intake", body: "Submit the requested details so the team can route follow-up appropriately." }],
    noindex: true,
  },
  "/crm-console": {
    title: "CRM Console | Papa Life Coach",
    description: "Admin CRM console for Papa Life Coach.",
    eyebrow: "Admin",
    headline: "CRM console",
    intro: "Authorized administrators can manage leads, courses, media, and site operations.",
    sections: [{ heading: "Restricted access", body: "Sign in with an authorized account to use the CRM console." }],
    noindex: true,
  },
  "/dashboard": {
    title: "CRM Console | Papa Life Coach",
    description: "Dashboard route for Papa Life Coach administrators.",
    eyebrow: "Admin",
    headline: "Dashboard",
    intro: "This route redirects administrators to the CRM console in the browser app.",
    sections: [{ heading: "Restricted access", body: "Authorized users can continue to the CRM console." }],
    cta: { label: "Open CRM Console", href: "/crm-console" },
    noindex: true,
  },
  "/papa-journey": {
    title: "Papa Journey | Papa Life Coach",
    description: "A guided Papa Life journey for fathers rebuilding connection with adult children.",
    eyebrow: "Papa Journey",
    headline: "Move from awareness into a guided fatherhood path.",
    intro:
      "The Papa Journey helps fathers work through relationship distance with structure, reflection, coaching, and next steps.",
    sections: [
      { heading: "PAPA pillars", body: "Presence, Authority, Purpose, and Alignment organize the path." },
      { heading: "Continue steadily", body: "Use the journey to build consistency and repair-oriented habits over time." },
    ],
    cta: { label: "Explore Papa Life Courses", href: "/courses" },
  },
  "/papa-intro": {
    title: "Papa Life Intro Video",
    description: "Introductory video for the Papa Life fatherhood path.",
    eyebrow: "Intro Video",
    headline: "Start with the heart of Papa Life.",
    intro: "The intro video explains the Papa Life path for fathers of adult children.",
    sections: [{ heading: "Watch first", body: "Begin here to understand the mission, message, and next step." }],
    cta: { label: "Start the Free Workshop", href: "/papa-first-lesson" },
  },
  "/papa-daily-work-report": {
    title: "Papa Life Daily Work Report",
    description: "Daily work report for Papa Life operations.",
    eyebrow: "Daily Report",
    headline: "Papa Life daily work report",
    intro: "This page supports internal tracking of outreach, content, scheduling, automation, coaching, and outcomes.",
    sections: [{ heading: "Internal operations", body: "Authorized users can record and review daily Papa Life work." }],
    noindex: true,
  },
  "/strategist": {
    title: "Strategist | Papa Life Coach",
    description: "Strategic planning tools for Papa Life Coach.",
    eyebrow: "Strategist",
    headline: "Strategy tools for focused action.",
    intro: "This page supports strategy work and planning for Papa Life Coach operations.",
    sections: [{ heading: "Planning", body: "Use the strategist tools to clarify priorities and next moves." }],
    noindex: true,
  },
  "/theme-matrix": {
    title: "Theme Matrix | Papa Life Coach",
    description: "Theme matrix planning page for Papa Life Coach.",
    eyebrow: "Theme Matrix",
    headline: "Organize themes and messages.",
    intro: "This page supports internal planning and content structure.",
    sections: [{ heading: "Planning", body: "Use the matrix to organize themes, messages, and content direction." }],
    noindex: true,
  },
  "/operators": {
    title: "Operators | Papa Life Coach",
    description: "Operations page for Papa Life Coach.",
    eyebrow: "Operators",
    headline: "Operations workspace",
    intro: "This page supports operational planning and workflows.",
    sections: [{ heading: "Internal tools", body: "Authorized users can use this workspace to coordinate operational work." }],
    noindex: true,
  },
  "/governance": {
    title: "Governance | Papa Life Coach",
    description: "Governance page for Papa Life Coach.",
    eyebrow: "Governance",
    headline: "Governance workspace",
    intro: "This page supports internal governance and operating principles.",
    sections: [{ heading: "Internal guidance", body: "Use this page to review structure, accountability, and decision guidance." }],
    noindex: true,
  },
  "/booking": {
    title: "Booking | Papa Life Coach",
    description: "Booking page for Papa Life Coach.",
    eyebrow: "Booking",
    headline: "Explore Papa Life courses and digital coaching.",
    intro: "Choose a self-guided course or digital resource to start online.",
    sections: [{ heading: "Next step", body: "Explore current learning options without scheduling a meeting." }],
  },
  "/research-lab": {
    title: "Research Lab | Papa Life Coach",
    description: "Research lab workspace for Papa Life Coach.",
    eyebrow: "Research Lab",
    headline: "Research workspace",
    intro: "This page supports research collection, analysis, and content planning.",
    sections: [{ heading: "Restricted access", body: "Authorized users can use research tools after signing in." }],
    noindex: true,
  },
};

function escapeHtml(value: unknown) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      case "'":
        return "&#39;";
      default:
        return ch;
    }
  });
}

function normalizeAppPath(rawUrl: string) {
  let pathname = "/";
  try {
    pathname = new URL(rawUrl, "https://papalifecoach.com").pathname;
  } catch {
    pathname = rawUrl.split("?")[0] || "/";
  }
  if (pathname.length > 1) pathname = pathname.replace(/\/+$/, "");
  return pathname || "/";
}

function serverPageShell(page: StaticServerPage, extraHtml = "") {
  const sections = page.sections
    .map(
      (section) => `
        <section>
          <h2>${escapeHtml(section.heading)}</h2>
          <p>${escapeHtml(section.body)}</p>
        </section>`
    )
    .join("");
  const cta = page.cta
    ? `<p><a href="${escapeHtml(page.cta.href)}">${escapeHtml(page.cta.label)}</a></p>`
    : "";

  return `
    <main id="server-prerender" style="font-family: Inter, Arial, sans-serif; background: #050505; color: #f8fafc; min-height: 100vh; padding: 64px 20px;">
      <article style="max-width: 920px; margin: 0 auto;">
        <p style="color: #f6c74a; font-weight: 700; letter-spacing: .08em; text-transform: uppercase;">${escapeHtml(page.eyebrow)}</p>
        <h1 style="font-size: clamp(2.25rem, 6vw, 4.75rem); line-height: 1.02; margin: 18px 0;">${escapeHtml(page.headline)}</h1>
        <p style="font-size: 1.2rem; line-height: 1.7; color: #d4d4d8; max-width: 760px;">${escapeHtml(page.intro)}</p>
        ${cta}
        <nav aria-label="Papa Life resources"><a href="/">Home</a> · <a href="/relationship-assessment">2-Minute Check-In</a> · <a href="/papa-framework">PAPA Framework</a> · <a href="/courses">Courses</a> · <a href="/site-directory">Site directory</a></nav>
        <div style="display: grid; gap: 24px; margin-top: 42px;">
          ${sections}
          ${extraHtml}
        </div>
      </article>
    </main>`;
}

function notFoundServerPage(): ServerRenderedPage {
  return {
    status: 404,
    title: "404 Page Not Found | Papa Life Coach",
    description: "The requested Papa Life Coach page could not be found.",
    noindex: true,
    bodyHtml: serverPageShell({
      title: "404 Page Not Found | Papa Life Coach",
      description: "The requested Papa Life Coach page could not be found.",
      eyebrow: "404",
      headline: "Page not found.",
      intro: "Sorry, the page you are looking for does not exist. It may have been moved or deleted.",
      sections: [{ heading: "Return home", body: "Use the home page to find Papa Life resources, courses, assessments, and support." }],
      cta: { label: "Go Home", href: "/" },
      noindex: true,
    }),
  };
}

function staticServerPage(pathname: string): ServerRenderedPage | null {
  const original = STATIC_SERVER_PAGES[pathname];
  if (!original) return null;
  const page = {
    ...original,
    title: (auditSEO.titles as Record<string, string>)[pathname] ?? original.title,
    description: (auditSEO.descriptions as Record<string, string>)[pathname] ?? original.description,
    headline: (auditSEO.headlines as Record<string, string>)[pathname] ?? original.headline,
    intro: (auditSEO.definitions as Record<string, string>)[pathname] ?? original.intro,
  };
  return {
    status: 200,
    title: page.title,
    description: page.description,
    keywords: page.keywords,
    bodyHtml: serverPageShell(page, renderPapaTopicLinks(pathname, escapeHtml)),
    noindex: page.noindex,
  };
}

function coursesServerPage(): ServerRenderedPage {
  const courses = db
    .prepare(
      `SELECT c.id, c.title, c.description, c.pillar, COUNT(l.id) AS lesson_count
       FROM courses c
       LEFT JOIN lessons l ON l.course_id = c.id
       WHERE c.show_in_catalog = 1
       GROUP BY c.id
       ORDER BY c.sort_order ASC, c.created_at DESC`
    )
    .all() as Array<{ id: number; title: string; description: string | null; pillar: string; lesson_count: number }>;

  const courseHtml =
    courses.length > 0
      ? `<section><h2>Course catalog</h2><ul>${courses
          .map(
            (course) =>
              `<li><a href="/courses/${course.id}">${escapeHtml(course.title)}</a> - ${escapeHtml(course.pillar)} - ${Number(course.lesson_count)} lesson${Number(course.lesson_count) === 1 ? "" : "s"}${course.description ? `<br><span>${escapeHtml(course.description)}</span>` : ""}</li>`
          )
          .join("")}</ul></section>`
      : `<section><h2>Course catalog</h2><p>No courses are listed yet. Check back soon, or contact your coach.</p></section>`;

  const page: StaticServerPage = {
    title: "Papa Life Courses | Papa Life Coach",
    description:
      "Programs built for fathers navigating relationships with adult children. Preview Papa Life courses and sign in to watch lessons.",
    eyebrow: "Courses",
    headline: "Papa Life course catalog",
    intro:
      "Programs built for fathers navigating relationships with adult children. Members can sign in to watch lessons and track progress.",
    sections: [],
    cta: { label: "Member Portal", href: "/member-login" },
  };

  return {
    status: 200,
    title: page.title,
    description: page.description,
    bodyHtml: serverPageShell(page, courseHtml),
  };
}

function courseDetailServerPage(courseId: number): ServerRenderedPage {
  const course = db
    .prepare(
      `SELECT c.id, c.title, c.description, c.pillar
       FROM courses c
       WHERE c.id = ? AND c.show_in_catalog = 1`
    )
    .get(courseId) as { id: number; title: string; description: string | null; pillar: string } | undefined;
  if (!course) return notFoundServerPage();

  const lessons = db
    .prepare(
      `SELECT id, title, description, duration_minutes, content_type
       FROM lessons
       WHERE course_id = ?
       ORDER BY sort_order ASC, created_at ASC`
    )
    .all(courseId) as Array<{ id: number; title: string; description: string | null; duration_minutes: number | null; content_type: string | null }>;

  const relatedLinks = courseId === 11 ? auditSEO.relatedLinks["/courses/11"] : [];
  const relatedHtml = relatedLinks.length ? '<section><h2>Related fatherhood resources</h2><ul>' +
    relatedLinks.map(([label, href]) => '<li><a href="' + escapeHtml(href) + '">' + escapeHtml(label) + '</a></li>').join("") +
    '</ul></section>' : "";
  const breadcrumbs = '<nav aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/courses">Courses</a> / ' +
    escapeHtml(course.title) + '</nav>';
  const lessonHtml = `<section><h2>Lessons (${lessons.length})</h2>${
    lessons.length > 0
      ? `<ol>${lessons
          .map(
            (lesson) => {
              const summary = lesson.description;
              return `<li><strong>${escapeHtml(lesson.title)}</strong>${lesson.duration_minutes ? ` (${Number(lesson.duration_minutes)} min)` : ""}${summary ? `<p>${escapeHtml(summary)}</p>` : ""}</li>`;
            }
          )
          .join("")}</ol>`
      : "<p>No lessons are listed for this course yet.</p>"
  }</section>`;

  const page: StaticServerPage = {
    title: `${course.title} | Papa Life Courses`,
    description:
      course.description ||
      `Preview the ${course.title} Papa Life course and its lesson plan for fathers of adult children.`,
    eyebrow: course.pillar || "Course",
    headline: course.title,
    intro:
      (courseId === 11 && course.title === "From Distance to Reconnection" ? readingCopy.course : course.description) ||
      "Lesson videos and materials are available after you sign in to the member portal. This page is a preview of the curriculum.",
    sections: [{ heading: "Member access", body: "Sign in to the member portal to watch lesson videos and track progress." }],
    cta: { label: "Sign in to watch", href: "/member-login" },
  };

  return {
    status: 200,
    title: page.title,
    description: page.description,
    bodyHtml: serverPageShell(page, breadcrumbs + lessonHtml + relatedHtml),
    courseSchema: {
      name: course.title,
      description: course.description || `Preview the ${course.title} Papa Life course and its lesson plan for fathers of adult children.`,
    },
  };
}

function aiBossServerPage(): ServerRenderedPage {
  const page: StaticServerPage = {
    title: "Papa Life OS | Papa Life Coach",
    description: "Private Papa Life OS workspace for Papa Life operations.",
    eyebrow: "Papa Life OS",
    headline: "Private operations workspace",
    intro: "Please sign in to continue to Papa Life OS.",
    sections: [],
    noindex: true,
  };
  return {
    status: 200,
    title: page.title,
    description: page.description,
    bodyHtml: serverPageShell(page),
    noindex: true,
  };
}

function renderServerPage(rawUrl: string): ServerRenderedPage {
  const pathname = normalizeAppPath(rawUrl);
  if (pathname.startsWith("/papa-life-os") || pathname.startsWith("/ai-boss")) return aiBossServerPage();
  if (pathname === "/executive-memory") {
    const page: StaticServerPage = {
      title: "Executive Memory | Papa Life OS",
      description: "Private executive memory workspace for Papa Life operations.",
      eyebrow: "Papa Life OS",
      headline: "Executive Memory",
      intro: "Please sign in to continue to the private executive memory workspace.",
      sections: [],
      noindex: true,
    };
    return {
      status: 200,
      title: page.title,
      description: page.description,
      bodyHtml: serverPageShell(page),
      noindex: true,
    };
  }
  if (pathname === "/digital-twin") {
    const page: StaticServerPage = {
      title: "Meet Brian’s Digital Twin | Papa Life",
      description: auditSEO.descriptions["/digital-twin"],
      eyebrow: "Papa Life",
      headline: "Talk with Brian’s Papa Life Digital Twin",
      intro: auditSEO.definitions["/digital-twin"],
      sections: [],
      cta: { label: "Explore Papa Life Courses", href: "/courses" },
    };
    return { status: 200, title: page.title, description: page.description, bodyHtml: serverPageShell(page) };
  }
  // The Music Room is a first-class public React page. Give direct links a
  // successful, indexable server response instead of the generic 404 shell.
  if (pathname === "/music-room") {
    const page: StaticServerPage = {
      title: "Brian Keith Hill’s AI Album of 2026 | Papa Life Music Room",
      description: "Listen to Brian Keith Hill’s original music and selected AI-assisted recordings in the Papa Life Music Room.",
      eyebrow: "Papa Life Music Room",
      headline: "Brian Keith Hill’s AI Album of 2026",
      intro: "To my family, whom I love deeply.",
      sections: [],
      cta: { label: "Start listening free", href: "/music-room#listen" },
    };
    return { status: 200, title: page.title, description: page.description, bodyHtml: serverPageShell(page) };
  }

  // Public research page must resolve on direct visits, before React hydrates.
  if (pathname === "/research-foundation") {
    const page: StaticServerPage = {
      title: "Research Foundation & Statement of Need | Papa Life",
      description: "The independent research on adult fatherhood, human connection and parent-adult child estrangement that informs Papa Life's educational mission.",
      keywords: "fatherhood research, fathers of adult children, adult child estrangement, Papa Life research, Brian Keith Hill",
      eyebrow: "Papa Life · Read & Reflect",
      headline: "Research Foundation & Statement of Need",
      intro: "Fatherhood continues after children become adults. Research helps us understand how relationships change across the adult life course, and why education and reflection matter.",
      sections: [
        { heading: "1. Fatherhood in later life", body: "Majeske and colleagues (2026) review scholarship on fathers and adult children, highlighting the continued relevance of these relationships and research gaps in adult fatherhood." },
        { heading: "2. Human connection and belonging", body: "The Crisis of Connection (2018), co-edited by Pedro Noguera and colleagues, examines empathy, isolation and meaningful relationships across communities." },
        { heading: "3. Parent–adult child estrangement", body: "Reczek, Stacey and Thomeer (2023) document experiences of estrangement; the estimate that 26% of adult children had experienced father estrangement is not a current prevalence estimate for fathers." },
        { heading: "Independent research, original education", body: "Papa Life is an original nonclinical educational approach by Brian Keith Hill. These studies were not conducted for Papa Life and do not validate, evaluate, partner with or endorse its PAPA framework or guarantee reconciliation." },
        { heading: "The PAPA framework", body: "Presence, Authority, Purpose and Alignment guide reflection on listening, personal accountability, family values and consistent action." },
      ],
      cta: { label: "Request the institutional research and learning package", href: "mailto:brian@papalifecoach.com?subject=Papa%20Life%20Institutional%20Partnership" },
    };
    const citations = '<section aria-label="Independent research references"><h2>View the research</h2><p><a href="https://doi.org/10.1111/jftr.70068">Majeske et al. (2026)</a> · <a href="https://nyupress.org/9781479802784/the-crisis-of-connection/">The Crisis of Connection (2018)</a> · <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10254574/">Reczek et al. (2023)</a></p><p><a href="/house/library">Return to the Reading Nook</a></p></section>';
    return { status: 200, title: page.title, description: page.description, keywords: page.keywords, bodyHtml: serverPageShell(page, citations) };
  }

  // Direct room links must return a usable public 200 response, not a 404.
  if (pathname === "/house" || pathname.startsWith("/house/")) {
    const roomPages: Record<string, {name: string; description: string; destination: string}> = {
      "living-room": { name: "The Living Room", description: "Welcome to Papa Life. Begin with the Awareness Wheel and explore fatherhood resources.", destination: "/#fatherhood-wheel" },
      library: { name: "The Reading Nook", description: "Explore written resources by Brian Keith Hill, including Run Your Own Race.", destination: "/shop" },
      "listening-room": { name: "The Listening Room", description: "Find Papa Life songs, original music, audio lessons and reflections for fathers of adult children.", destination: "/music-room" },
      theater: { name: "The Theater", description: "Discover self-guided Papa Life videos and lessons in the resource shop.", destination: "/shop" },
      "dad-cave": { name: "The Dad Cave", description: "Reflect on Presence, Authority, Purpose, and Alignment. Explore your fatherhood journey.", destination: "/my-journey" },
      resources: { name: "The Resource Room", description: "Explore useful tools, written resources, audio lessons, and digital products.", destination: "/shop" },
      "sky-room": { name: "The Sky Room", description: "Discover a brighter horizon with Run Your Own Race and Papa Life resources.", destination: "/shop" },
    };
    const slug = pathname === "/house" ? "" : pathname.slice("/house/".length);
    const room = slug ? roomPages[slug] : null;
    if (slug && !room) return notFoundServerPage();
    const title = (auditSEO.titles as Record<string, string>)[pathname]
      ?? (room ? room.name + " | Papa Life House" : "Welcome Inside | Explore the Papa Life House");
    const description = (auditSEO.descriptions as Record<string, string>)[pathname]
      ?? "Step into Papa Life's welcoming home, with rooms for books, audio, video, fatherhood conversations, and resources.";
    const roomLinks = Object.entries(roomPages).map(([key, value]) =>
      '<li><a href="/house/' + key + '">' + escapeHtml(value.name) + '</a></li>'
    ).join("");
    const navigation = '<nav aria-label="Explore Papa Life rooms"><h2>Explore the rooms</h2><ul>' + roomLinks + '</ul></nav>';
    const page: StaticServerPage = {
      title,
      description,
      eyebrow: room ? "Papa Life · Make yourself at home" : "Papa Life · Come Inside",
      headline: (auditSEO.headlines as Record<string, string>)[pathname] ?? room?.name ?? "Explore the Papa Life House",
      intro: (auditSEO.definitions as Record<string, string>)[pathname] ?? description,
      sections: [{ heading: "Wander at your own pace", body: (readingCopy.rooms as Record<string, string>)[slug || "house"] }],
      cta: room ? { label: "Explore resources in this room", href: room.destination } : { label: "Browse Resources", href: "/shop" },
    };
    const libraryResearch = slug === "library" ? '<section aria-label="Papa Life Research Foundation"><h2>Research Foundation & Statement of Need</h2><p>Read independent scholarship on fathers of adult children, human connection and estrangement and reflect on the need for Papa Life education.</p><p><a href="/research-foundation">Read Papa Life Research Foundation</a></p></section>' : "";
    return {status: 200, title, description, bodyHtml: serverPageShell(page, navigation + libraryResearch + renderPapaTopicLinks(pathname, escapeHtml))};
  }
  if (pathname === "/404") return notFoundServerPage();
  if (pathname === "/courses" || pathname === "/media-library") return coursesServerPage();
  if (pathname === "/shop") {
    const page: StaticServerPage = {
      title: "Papa Life Products & Prices | Audio Lessons, Manuscripts & Video",
      description: "Shop Papa Life audio lessons from $14.99, a $19.99 video collection, downloadable manuscripts and complete digital bundles.",
      eyebrow: "Papa Life original digital resources",
      headline: "Available Papa Life Lessons, Videos and Manuscripts",
      intro: "Self-paced digital lessons for fathers of adult children. One-time prices, no subscription. Individual streaming audio lessons cost $14.99, the video collection costs $19.99, the complete audio program costs $79, and the audio-and-manuscript bundle costs $129.",
      sections: [
        {heading: "Clear prices, no membership", body: "Use the existing verified secure checkout for the product you want. Each offer has its own approved terms and delivery."},
        {heading: "Honest outcomes and refunds", body: "Reconciliation cannot be guaranteed. Papa Life digital purchases have a seven-calendar-day refund request window subject to the published terms and applicable law."}
      ],
      cta: { label: "Browse Available Lessons and Prices", href: "/courses" },
    };
    return {status: 200, title: page.title, description: page.description, bodyHtml: serverPageShell(page)};
  }

  // AI Boss routes are authenticated client views. Serve the SPA shell with a
  // noindex placeholder so the client can redirect unauthenticated visitors to
  // /login. Returning the public 404 page here prevents the Android companion
  // and Tuesday Live fallback from ever reaching the client router.
  if (/^\/(?:papa-life-os|ai-boss)(?:\/|$)/.test(pathname)) {
    return {
      status: 200,
      title: "Papa Life OS | Papa Life",
      description: "Authenticated Papa Life OS operations for Papa Life.",
      noindex: true,
      bodyHtml: serverPageShell({
        title: "Papa Life OS | Papa Life",
        description: "Authenticated Papa Life OS operations for Papa Life.",
        eyebrow: "Papa Life",
        headline: "Papa Life OS",
        intro: "Sign in to access the protected AI Boss companion and operations console.",
        sections: [],
        cta: { label: "Sign In", href: "/login" },
        noindex: true,
      }),
    };
  }

  const courseMatch = pathname.match(/^\/courses\/(\d+)$/);
  if (courseMatch) return courseDetailServerPage(Number(courseMatch[1]));

  return staticServerPage(pathname) || notFoundServerPage();
}

function canonicalPublicPath(pathname: string) {
  const aliases: Record<string, string> = {
    "/privacy": "/privacy-policy",
    "/terms": "/terms-of-service",
    "/media-library": "/courses",
  };
  return aliases[pathname] || pathname;
}

function renderHtmlDocument(template: string, page: ServerRenderedPage, canonicalPath: string) {
  let html = template
    .replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeHtml(page.title)}</title>`)
    .replace(
      /<meta name="description" content="[^"]*"\s*\/?>/i,
      `<meta name="description" content="${escapeHtml(page.description)}" />`
    );

  if (page.keywords) {
    if (/<meta name="keywords" content="[^"]*"\s*\/?>/i.test(html)) {
      html = html.replace(
        /<meta name="keywords" content="[^"]*"\s*\/?>/i,
        `<meta name="keywords" content="${escapeHtml(page.keywords)}" />`
      );
    } else {
      html = html.replace("</head>", `    <meta name="keywords" content="${escapeHtml(page.keywords)}" />\n  </head>`);
    }
  }

  const canonicalUrl = `https://papalifecoach.com${canonicalPath === "/" ? "/" : canonicalPath}`;
  const robots = page.noindex
    ? `<meta name="robots" content="noindex, follow" />`
    : `<meta name="robots" content="index, follow, max-image-preview:large" />`;
  if (/<meta name="robots"/i.test(html)) {
    html = html.replace(/<meta name="robots" content="[^"]*"\s*\/?>/i, robots);
  } else {
    html = html.replace("</head>", `    ${robots}\n  </head>`);
  }

  html = html.replace(/<link rel="canonical"[^>]*>/i, "");
  // The generated homepage template already contains generic social metadata.
  // Remove those tags before adding the route-specific tags below; otherwise
  // link scrapers can display the homepage title (e.g. "Audio Lessons")
  // instead of the Research Foundation title.
  html = html
    .replace(/<meta\b[^>]*\bproperty=["']og:[^"']+["'][^>]*\/?>\s*/gi, "")
    .replace(/<meta\b[^>]*\bname=["']twitter:[^"']+["'][^>]*\/?>\s*/gi, "");
  const socialMeta = `    <link rel="canonical" href="${canonicalUrl}" />\n` +
    `    <meta property="og:title" content="${escapeHtml(page.title)}" />\n` +
    `    <meta property="og:description" content="${escapeHtml(page.description)}" />\n` +
    `    <meta property="og:type" content="website" />\n` +
    `    <meta property="og:url" content="${canonicalUrl}" />\n` +
    `    <meta property="og:site_name" content="Papa Life Coach" />\n` +
    `    <meta property="og:image" content="https://papalifecoach.com/images/papa-life-approved-20261016.webp" />\n` +
    `    <meta name="twitter:card" content="summary_large_image" />\n` +
    `    <meta name="twitter:title" content="${escapeHtml(page.title)}" />\n` +
    `    <meta name="twitter:description" content="${escapeHtml(page.description)}" />\n` +
    `    <meta name="twitter:image" content="https://papalifecoach.com/images/papa-life-approved-20261016.webp" />`;
  html = html.replace("</head>", `${socialMeta}\n  </head>`);

  // The SEO generator writes a prerendered homepage into dist/public/index.html.
  // Replace that complete root payload so every server-rendered route exposes
  // its own meaningful content before the client application hydrates.
  const rendered = html.replace(
    /<div id="root">[\s\S]*?<\/body>/i,
    `<div id="root">${page.bodyHtml}</div>\n  </body>`
  );
  return withPapaPageSchema(rendered, {
    pathname: canonicalPath,
    canonicalPath,
    title: page.title,
    description: page.description,
    indexable: page.status === 200 && !page.noindex,
    course: page.courseSchema,
  });
}

function sendServerRenderedApp(req: Request, res: Response, staticPath: string) {
  const page = renderServerPage(req.originalUrl || req.url);
  const templatePath = path.join(staticPath, "index.html");
  let template = "";
  try {
    template = fs.readFileSync(templatePath, "utf8");
  } catch {
    res.status(500).type("text/plain").send("Site template missing");
    return;
  }

  const pathname = canonicalPublicPath(normalizeAppPath(req.originalUrl || req.url));
  if (page.noindex) res.set("X-Robots-Tag", "noindex, follow");
  res.status(page.status).type("html").send(renderHtmlDocument(template, page, pathname));
}

// ─── Server ───────────────────────────────────────────────────────────────────

async function startServer() {
  const app = express();
  const server = createServer(app);

  server.on("upgrade", proxyElevenLabsVoiceWebSocket);

  app.use(securityHeaders);
  app.get("/api/music-catalog", (_req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "no-cache");
    res.json({ version: 1, tracks: tracksByTitle, shareUrls: masterTrackShareUrls, audioBase: "https://papalifecoach.com/music-room/album-2026/", musicRoom: "https://papalifecoach.com/music-room", covers: { [alwaysRightThere.file]: alwaysRightThere.cover }, sources: { [alwaysRightThere.file]: alwaysRightThere.source, "in-more-ways-than-one.mp3": "https://suno.com/song/d55fc1aa-cb5c-4e98-95e4-d0217330f3df", "whats-god-calling-you-to-risk.mp3": "https://suno.com/song/aa381697-5bfd-432f-addc-46ee557fb88c" }, lyrics: Object.fromEntries(tracksByTitle.map(([, file]) => [file, (musicRoomLyrics as Record<string, string>)[file] || ""])) });
  });
  app.use(express.json({ limit: "12mb" }));
  registerPapaLiveAvatarRoutes(app);
  app.use("/api/ai", papaAiCors, papaAiRateLimit());
  app.use("/api/health", papaAiCors);

  const configuredAdminSessionSecret = process.env.PAPA_ADMIN_SESSION_SECRET?.trim();
  const secureAdminSession = Boolean(configuredAdminSessionSecret && configuredAdminSessionSecret.length >= 32);
  app.use(
    session({
      store: new (SQLiteStore as any)({ db: "sessions.db", dir: dbDirectory }),
      secret: "papalife-secret-2026",
      ...(secureAdminSession ? { secret: configuredAdminSessionSecret! } : {}),
      resave: false,
      saveUninitialized: false,
      cookie: { maxAge: 7 * 24 * 60 * 60 * 1000, httpOnly: true },
    })
  );

  app.get("/api/health", (_req, res) => {
    const ai = getPapaAiStatus();
    res.json({
      ok: true,
      service: "papa-life-website",
      timestamp: new Date().toISOString(),
      ai: {
        live_ai_enabled: ai.live_ai_enabled,
        provider: ai.provider,
        supported_providers: ai.supported_providers,
      },
      database: "sqlite",
    });
  });

  installPapaConversationRoutes(app, db, requireAuth);
  installPapaOutreachDailyRoutes(app, db, requireAuth);
  installPapaListeningRoutes(app, db, requireAuth, secureAdminSession);
  installPapaAiBossOwnerSso(app, {
    directory: dbDirectory,
    getAdminById: (id: number) => db.prepare("SELECT id, username, email FROM admin_users WHERE id = ?").get(id) as
      { id: number; username: string; email: string } | undefined,
  });

  // ── Auth routes ────────────────────────────────────────────────────────────

  app.post("/api/auth/login", (req, res) => {
    const { username, password } = req.body;
    const login = (username || "").trim();
    const user = login.includes("@")
      ? db.prepare("SELECT * FROM admin_users WHERE email = ?").get(login) as any
      : db.prepare("SELECT * FROM admin_users WHERE username = ?").get(login) as any;
    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      return res.status(401).json({ ok: false, error: "Invalid credentials" });
    }
    (req.session as any).adminId = user.id;
    (req.session as any).adminUser = {
      id: user.id,
      username: user.username,
      display_name: user.display_name,
      email: user.email,
    };
    res.json({ ok: true, user: { id: user.id, username: user.username, display_name: user.display_name, email: user.email } });
  });

  app.post("/api/auth/logout", (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get("/api/auth/me", (req, res) => {
    const user = (req.session as any).adminUser;
    if (!user) return res.status(401).json({ ok: false });
    res.json({
      ok: true,
      user: {
        ...user,
        researchLabAccess: isResearchLabWebUser(user.username),
      },
    });
  });

  // ── Admin: Go High Level integration (PIT in dashboard Settings) ─────────

  app.get("/api/admin/ghl-integration", requireAuth, (req, res) => {
    const adminId = (req.session as any).adminId as number;
    if (!adminId) return res.status(401).json({ ok: false, error: "Unauthorized" });
    try {
      res.json({ ok: true, integration: getGhlIntegrationPublic(db, adminId) });
    } catch (e: any) {
      res.status(500).json({ ok: false, error: e?.message || "Failed to load GHL settings" });
    }
  });

  app.put("/api/admin/ghl-integration", requireAuth, (req, res) => {
    const adminId = (req.session as any).adminId as number;
    if (!adminId) return res.status(401).json({ ok: false, error: "Unauthorized" });
    const token = String(req.body?.api_token ?? req.body?.ghl_api_token ?? "").trim();
    if (!token) {
      return res.status(400).json({ ok: false, error: "api_token is required" });
    }
    try {
      const integration = saveGhlIntegration(
        db,
        adminId,
        token,
        req.body?.location_id ?? req.body?.ghl_location_id ?? null
      );
      res.json({ ok: true, integration, message: "Go High Level token saved securely." });
    } catch (e: any) {
      res.status(400).json({ ok: false, error: e?.message || "Failed to save GHL token" });
    }
  });

  app.delete("/api/admin/ghl-integration", requireAuth, (req, res) => {
    const adminId = (req.session as any).adminId as number;
    if (!adminId) return res.status(401).json({ ok: false, error: "Unauthorized" });
    try {
      const integration = clearGhlIntegration(db, adminId);
      res.json({ ok: true, integration, message: "Go High Level token removed from dashboard storage." });
    } catch (e: any) {
      res.status(500).json({ ok: false, error: e?.message || "Failed to clear GHL token" });
    }
  });

  app.get("/api/admin/integrations/status", requireAuth, (_req, res) => {
    try {
      res.json({ ok: true, status: adminIntegrationStatusPayload() });
    } catch (e: any) {
      res.status(500).json({ ok: false, error: e?.message || "Failed to load integration status" });
    }
  });

  app.get("/api/admin/notification-events", requireAuth, (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit || 50), 1), 200);
    try {
      res.json({ ok: true, events: recentNotificationEvents(limit) });
    } catch (e: any) {
      res.status(500).json({ ok: false, error: e?.message || "Failed to load notification events" });
    }
  });

  app.post("/api/admin/notifications/test", requireAuth, async (req, res) => {
    const user = (req.session as any).adminUser;
    const result = await sendAdminNotification({
      event_type: "admin_test",
      subject: "Papa Life notification test",
      summary: [
        "This is a test notification from Papa Life Coach.",
        "",
        `Requested by: ${user?.display_name || user?.username || "admin"}`,
        `Time: ${new Date().toISOString()}`,
      ].join("\n"),
      payload: { source: "crm_console_settings" },
    });
    res.json({ ok: true, result });
  });

  app.get("/api/admin/payment-events", requireAuth, (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit || 25), 1), 100);
    try {
      res.json({ ok: true, events: recentMemberPaymentEvents(limit) });
    } catch (e: any) {
      res.status(500).json({ ok: false, error: e?.message || "Failed to load payment events" });
    }
  });

  // ── Public: save lead ─────────────────────────────────────────────────────

  app.post("/api/leads", async (req, res) => {
    try {
      const body = req.body;
      const isAiLead =
        body?.source === "papa_ai" ||
        body?.source_page ||
        body?.conversation_summary ||
        body?.assessment_result ||
        (body?.first_name && body?.email && !body?.business_email);

      if (isAiLead) {
        const lead = normalizePapaAiLead(body);
        const sourcePage = cleanPublicText(body?.source_page || body?.sourcePage || req.get("referer"), 500);
        const conversationSummary = cleanPublicText(body?.conversation_summary || body?.conversationSummary, 1000);
        const assessmentResult = body?.assessment_result || body?.assessmentResult || null;
        const offer = cleanPublicText(body?.offer, 160) || "Papa Life AI Coach";

        if (!lead.first_name || !lead.email || !isValidEmail(lead.email)) {
          return res.status(400).json({ ok: false, error: "Valid first name and email are required" });
        }

        const result = db
          .prepare(
            `INSERT INTO intake_submissions (first_name, email, phone, situation, routed_pillar, disconnected_pillar, vision, answers_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            lead.first_name,
            lead.email,
            lead.phone || null,
            `AI lead requested: ${offer}`,
            "AI Coach",
            null,
            conversationSummary || "Visitor requested follow-up from the Papa Life AI experience.",
            JSON.stringify({
              source: "papa_ai",
              source_page: sourcePage,
              offer,
              assessment_result: assessmentResult,
              conversation_summary: conversationSummary,
              submitted_at: new Date().toISOString(),
            })
          );

        db.prepare(
          `INSERT INTO conversion_pipeline (email, first_name, stage, intake_completed)
           VALUES (?, ?, 'engagement', 1)
           ON CONFLICT(email) DO UPDATE SET
             first_name = COALESCE(excluded.first_name, conversion_pipeline.first_name),
             intake_completed = 1,
             updated_at = datetime('now')`
        ).run(lead.email, lead.first_name);

        savePapaAiInteraction({
          session_id: req.sessionID || "public",
          mode: "lead",
          first_name: lead.first_name,
          email: lead.email,
          phone: lead.phone,
          source_page: sourcePage,
          user_message: `Lead requested: ${offer}`,
          conversation_summary: conversationSummary,
          provider: "local",
          assessment_result: assessmentResult,
        });

        await syncPapaAiContactToGhl({
          first_name: lead.first_name,
          email: lead.email,
          phone: lead.phone || null,
          source: "papalifecoach.com Papa Life AI lead",
          tags: [
            "papa_ai_lead",
            "papa_life_ai",
            offer ? `offer_${offer}` : "",
          ],
        });

        await sendAdminNotification({
          event_type: "papa_ai_lead",
          subject: `Papa Life AI lead: ${lead.first_name}`,
          summary: [
            "A visitor requested a Papa Life AI follow-up.",
            "",
            `Name: ${lead.first_name}`,
            `Email: ${lead.email}`,
            lead.phone ? `Phone: ${lead.phone}` : null,
            `Offer: ${offer}`,
            sourcePage ? `Source page: ${sourcePage}` : null,
            conversationSummary ? `Conversation: ${conversationSummary}` : null,
          ]
            .filter(Boolean)
            .join("\n"),
          payload: {
            lead,
            offer,
            source_page: sourcePage,
            conversation_summary: conversationSummary,
            intake_id: Number(result.lastInsertRowid),
          },
        });

        return res.json({ ok: true, id: result.lastInsertRowid });
      }

      const result = insertLead.run({
        invited_by: body.invited_by || null,
        first_name: body.first_name,
        last_name: body.last_name,
        mobile_phone: body.mobile_phone,
        business_email: body.business_email,
        business_name: body.business_name || null,
        website: body.website || null,
        street_address: body.street_address || null,
        address2: body.address2 || null,
        city: body.city || null,
        state: body.state || null,
        country: body.country || null,
        postal_code: body.postal_code || null,
        consent_transactional: body.consent_transactional ? 1 : 0,
        consent_marketing: body.consent_marketing ? 1 : 0,
        checkout_status: "redirected_to_checkout",
      });
      res.json({ ok: true, id: result.lastInsertRowid });
    } catch (err) {
      console.error("Lead insert error:", err);
      res.status(500).json({ ok: false, error: "Failed to save lead" });
    }
  });

  // ── Protected: CRM ────────────────────────────────────────────────────────

  app.get("/api/leads", requireAuth, (_req, res) => {
    const leads = db.prepare("SELECT * FROM leads ORDER BY created_at DESC").all();
    res.json(leads);
  });

  app.delete("/api/leads/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM leads WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/leads/:id/notes", requireAuth, (req, res) => {
    const notes = db
      .prepare("SELECT * FROM lead_notes WHERE lead_id = ? ORDER BY created_at DESC")
      .all(req.params.id);
    res.json(notes);
  });

  app.post("/api/leads/:id/notes", requireAuth, (req, res) => {
    const { body } = req.body;
    if (!body?.trim()) return res.status(400).json({ ok: false, error: "Note body required" });
    const result = db
      .prepare("INSERT INTO lead_notes (lead_id, body) VALUES (?, ?)")
      .run(req.params.id, body.trim());
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.delete("/api/notes/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM lead_notes WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // ── Protected: Stats ──────────────────────────────────────────────────────

  app.get("/api/dashboard/stats", requireAuth, (_req, res) => {
    const total = (db.prepare("SELECT COUNT(*) as c FROM leads").get() as { c: number }).c;
    const checkedOut = (db.prepare("SELECT COUNT(*) as c FROM leads WHERE checkout_status = 'redirected_to_checkout'").get() as { c: number }).c;
    const deliveryRate = total > 0 ? Math.round((checkedOut / total) * 100) : 0;
    const byDay = db.prepare(`SELECT date(created_at) as day, COUNT(*) as count FROM leads GROUP BY date(created_at) ORDER BY day DESC LIMIT 30`).all();
    const byConsent = db.prepare(`SELECT SUM(consent_transactional) as transactional, SUM(consent_marketing) as marketing FROM leads`).get() as { transactional: number; marketing: number };
    const trafficTotal = (db.prepare("SELECT COUNT(*) as c FROM traffic_clicks").get() as { c: number }).c;
    const trafficByDoorway = db.prepare(
      `SELECT doorway, COUNT(*) as count
       FROM traffic_clicks
       GROUP BY doorway
       ORDER BY count DESC`
    ).all();
    const trafficBySource = db.prepare(
      `SELECT COALESCE(source, 'unknown') as source, COUNT(*) as count
       FROM traffic_clicks
       GROUP BY COALESCE(source, 'unknown')
       ORDER BY count DESC
       LIMIT 12`
    ).all();
    const recentTraffic = db.prepare(
      `SELECT doorway, destination, source, campaign, referrer, created_at
       FROM traffic_clicks
       ORDER BY created_at DESC
       LIMIT 25`
    ).all();
    res.json({
      total,
      checkedOut,
      deliveryRate,
      byDay,
      byConsent,
      traffic: { total: trafficTotal, byDoorway: trafficByDoorway, bySource: trafficBySource, recent: recentTraffic },
    });
  });

  registerSmsCampaignRoutes(app, db, requireAuth);
  registerYouTubeIntegrationRoutes(app, db, requireAuth, requireResearchLabAccess);

  // ── Protected: Papa Life daily work reports ───────────────────────────────

  app.get("/api/admin/papa-daily-work-reports", requireAuth, (req, res) => {
    const { start, end } = req.query;
    if (start !== undefined || end !== undefined) {
      const validDate = (day: unknown): day is string => {
        if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
        const date = new Date(day + "T00:00:00Z");
        return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
      };
      if (!validDate(start) || !validDate(end) || start > end ||
          Date.parse(end) - Date.parse(start) > 30 * 86400000) {
        return res.status(400).json({ ok: false, error: "Invalid report date range." });
      }
      const reports = db.prepare(
        `SELECT id, report_date, title, outcomes, win, markdown, ventures_saved, created_at
         FROM papa_daily_work_reports
         WHERE report_date BETWEEN ? AND ?
         ORDER BY report_date DESC, created_at DESC, id DESC`
      ).all(start, end);
      res.set("Cache-Control", "private, no-store");
      return res.json({ ok: true, reports });
    }
    const reports = db
      .prepare(
        `SELECT id, report_date, title, outcomes, win, ventures_saved, created_at
         FROM papa_daily_work_reports
         ORDER BY report_date DESC, created_at DESC
         LIMIT 30`
      )
      .all();
    res.json({ ok: true, reports });
  });

  app.post("/api/admin/papa-daily-work-reports", requireAuth, async (req, res) => {
    try {
      const date = normalizeReportDate(req.body?.reportDate);
      const fields = normalizeReportFields(req.body?.fields);
      const outcomes = normalizeOutcomes(req.body?.outcomes);
      const markdown = String(req.body?.markdown || "").trim() || buildPapaDailyReportMarkdown(date, fields, outcomes);
      const title = `Papa Life Daily Work Report - ${date}`;
      const user = (req.session as any).adminUser as { username?: string; email?: string } | undefined;

      const result = db
        .prepare(
          `INSERT INTO papa_daily_work_reports (
            report_date, title, outreach, content_creation, scheduling, automation,
            coaching, pipeline, revenue, research, outcomes, win, markdown,
            ventures_saved, ventures_error, created_by
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          date,
          title,
          fields.outreach || null,
          fields.contentCreation || null,
          fields.scheduling || null,
          fields.automation || null,
          fields.coaching || null,
          fields.pipeline || null,
          fields.revenue || null,
          fields.research || null,
          JSON.stringify(outcomes),
          fields.win || null,
          markdown,
          0,
          null,
          user?.email || user?.username || null
        );

      res.json({
        ok: true,
        id: result.lastInsertRowid,
        venturesSaved: false,
        venturesError: null,
        storage: "papa-life-os",
      });
    } catch (e: any) {
      console.error("[papa-daily-work-report] save failed:", e);
      res.status(500).json({ ok: false, error: e?.message || "Failed to save report" });
    }
  });

  // ── Resources (teaching docs) ─────────────────────────────────────────────

  app.get("/api/resources", requireAuth, (_req, res) => {
    const resources = db.prepare("SELECT * FROM resources ORDER BY sort_order ASC, created_at DESC").all();
    res.json(resources);
  });

  app.post("/api/resources", requireAuth, (req, res) => {
    const { title, description, url, category } = req.body;
    if (!title?.trim() || !url?.trim()) return res.status(400).json({ ok: false, error: "Title and URL required" });
    const result = db.prepare(
      "INSERT INTO resources (title, description, url, category) VALUES (?, ?, ?, ?)"
    ).run(title.trim(), description?.trim() || null, url.trim(), category?.trim() || "General");
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.put("/api/resources/:id", requireAuth, (req, res) => {
    const { title, description, url, category } = req.body;
    db.prepare("UPDATE resources SET title=?, description=?, url=?, category=? WHERE id=?")
      .run(title, description || null, url, category || "General", req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/resources/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM resources WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // ── Lead pipeline status ──────────────────────────────────────────────────

  app.put("/api/leads/:id/status", requireAuth, (req, res) => {
    const { status } = req.body;
    const valid = ["New", "Contacted", "Qualified", "Enrolled", "Active", "Alumni"];
    if (!valid.includes(status)) return res.status(400).json({ ok: false, error: "Invalid status" });
    db.prepare("UPDATE leads SET status = ? WHERE id = ?").run(status, req.params.id);
    res.json({ ok: true });
  });

  // ── Tasks ─────────────────────────────────────────────────────────────────

  app.get("/api/leads/:id/tasks", requireAuth, (req, res) => {
    const tasks = db.prepare("SELECT * FROM tasks WHERE lead_id = ? ORDER BY created_at ASC").all(req.params.id);
    res.json(tasks);
  });

  app.post("/api/leads/:id/tasks", requireAuth, (req, res) => {
    const { title, due_date } = req.body;
    if (!title?.trim()) return res.status(400).json({ ok: false, error: "Title required" });
    const result = db.prepare("INSERT INTO tasks (lead_id, title, due_date) VALUES (?, ?, ?)").run(req.params.id, title.trim(), due_date || null);
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.put("/api/tasks/:id", requireAuth, (req, res) => {
    const { title, due_date, completed } = req.body;
    db.prepare("UPDATE tasks SET title = COALESCE(?, title), due_date = COALESCE(?, due_date), completed = COALESCE(?, completed) WHERE id = ?")
      .run(title ?? null, due_date ?? null, completed !== undefined ? (completed ? 1 : 0) : null, req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/tasks/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM tasks WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // ── Member auth ───────────────────────────────────────────────────────────

  app.post("/api/member/auth/login", async (req, res) => {
    const { email, password } = req.body;
    const member = db.prepare("SELECT * FROM members WHERE email = ? AND status = 'active'").get(email) as any;
    if (!member) return res.status(401).json({ ok: false, error: "Invalid email or password" });
    const valid = await bcrypt.compare(password, member.password_hash);
    if (!valid) return res.status(401).json({ ok: false, error: "Invalid email or password" });
    (req.session as any).memberId = member.id;
    (req.session as any).memberUser = memberSessionPayload(member);
    const billing = getMemberAccessState(member);
    const access = memberAccessScopes(member);
    res.json({
      ok: true,
      user: memberSessionPayload(member),
      billing,
      access,
      billing_required: !access.portal,
    });
  });

  // Legacy membership registration is retired. Existing records and authenticated
  // access are preserved for historical obligations; new sales use digital services.
  app.post("/api/member/auth/register", (_req, res) => {
    return res.status(410).json({
      ok: false,
      error: "Papa Life memberships are closed. Browse current digital courses and services instead.",
    });
  });

  app.post("/api/member/auth/forgot-password", async (req, res) => {
    const email = String(req.body?.email || "").trim().toLowerCase();
    const generic = { ok: true, message: "If that email belongs to an active Papa Life account, a secure reset link has been sent." };
    if (!isValidEmail(email)) return res.json(generic);
    const member = loadMemberByEmail(email);
    if (!member || member.status !== "active") return res.json(generic);
    const reset = issueMemberPasswordReset(member.id);
    const resetUrl = `${appBaseUrl(req)}/member-reset-password?token=${encodeURIComponent(reset.rawToken)}`;
    await sendMemberPasswordResetEmail({ recipient: member.email, firstName: member.first_name, resetUrl, expiresAt: reset.expiresAt, memberId: member.id });
    return res.json(generic);
  });

  app.get("/api/member/auth/reset-password", (req, res) => {
    const token = cleanPublicText(req.query?.token, 200);
    const reset = token ? memberPasswordResetByToken(token) : null;
    const expiresAt = reset?.expires_at ? new Date(reset.expires_at).getTime() : 0;
    if (!reset || reset.used_at || !Number.isFinite(expiresAt) || expiresAt <= Date.now() || reset.status !== "active") {
      return res.status(400).json({ ok: false, error: "This password-reset link is invalid or has expired" });
    }
    return res.json({ ok: true, first_name: reset.first_name, email: reset.email });
  });

  app.post("/api/member/auth/reset-password", async (req, res) => {
    const token = cleanPublicText(req.body?.token, 200);
    const password = String(req.body?.password || "");
    const confirmPassword = String(req.body?.confirm_password || "");
    if (!token || password.length < 8) return res.status(400).json({ ok: false, error: "A valid link and password of at least 8 characters are required" });
    if (password !== confirmPassword) return res.status(400).json({ ok: false, error: "Passwords do not match" });
    const reset = memberPasswordResetByToken(token);
    const expiresAt = reset?.expires_at ? new Date(reset.expires_at).getTime() : 0;
    if (!reset || reset.used_at || !Number.isFinite(expiresAt) || expiresAt <= Date.now() || reset.status !== "active") {
      return res.status(400).json({ ok: false, error: "This password-reset link is invalid or has expired" });
    }
    const consumed = db.prepare("UPDATE member_account_activations SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL").run(reset.id);
    if (!consumed.changes) return res.status(400).json({ ok: false, error: "This password-reset link has already been used" });
    db.prepare("UPDATE members SET password_hash = ? WHERE id = ?").run(await bcrypt.hash(password, 12), reset.member_id);
    const member = loadMemberById(Number(reset.member_id));
    (req.session as any).memberId = member.id;
    (req.session as any).memberUser = memberSessionPayload(member);
    return res.json({ ok: true, redirect: "/portal" });
  });

  app.get("/api/member/auth/activate", (req, res) => {
    const token = cleanPublicText(req.query?.token, 200);
    if (!token) return res.status(400).json({ ok: false, error: "Activation token is required" });
    const activation = memberActivationByToken(token);
    const expiresAt = activation?.expires_at ? new Date(activation.expires_at).getTime() : 0;
    if (!activation || activation.used_at || !Number.isFinite(expiresAt) || expiresAt <= Date.now() || activation.status !== "active" || (activation.payment_status !== "paid" && !memberHasAnyCurriculumEntitlement(db, Number(activation.member_id)))) {
      return res.status(400).json({ ok: false, error: "This activation link is invalid or has expired" });
    }
    return res.json({
      ok: true,
      first_name: activation.first_name,
      email: activation.email,
      expires_at: activation.expires_at,
    });
  });

  app.post("/api/member/auth/activate", async (req, res) => {
    const token = cleanPublicText(req.body?.token, 200);
    const password = String(req.body?.password || "");
    const confirmPassword = String(req.body?.confirm_password || "");
    if (!token || !password) return res.status(400).json({ ok: false, error: "Activation token and password are required" });
    if (password.length < 8) return res.status(400).json({ ok: false, error: "Password must be at least 8 characters" });
    if (password !== confirmPassword) return res.status(400).json({ ok: false, error: "Passwords do not match" });

    const activation = memberActivationByToken(token);
    const expiresAt = activation?.expires_at ? new Date(activation.expires_at).getTime() : 0;
    if (!activation || activation.used_at || !Number.isFinite(expiresAt) || expiresAt <= Date.now() || activation.status !== "active" || (activation.payment_status !== "paid" && !memberHasAnyCurriculumEntitlement(db, Number(activation.member_id)))) {
      return res.status(400).json({ ok: false, error: "This activation link is invalid or has expired" });
    }

    const hash = await bcrypt.hash(password, 12);
    const update = db.prepare(
      "UPDATE member_account_activations SET used_at = datetime('now') WHERE id = ? AND used_at IS NULL"
    ).run(activation.id);
    if (!update.changes) return res.status(400).json({ ok: false, error: "This activation link has already been used" });
    db.prepare("UPDATE members SET password_hash = ? WHERE id = ?").run(hash, activation.member_id);
    const member = loadMemberById(Number(activation.member_id));
    (req.session as any).memberId = member.id;
    (req.session as any).memberUser = memberSessionPayload(member);
    return res.json({
      ok: true,
      user: memberSessionPayload(member),
      billing: getMemberAccessState(member),
      access: memberAccessScopes(member),
      redirect: "/portal",
    });
  });

  app.post("/api/member/auth/logout", (req, res) => {
    req.session.destroy(() => res.json({ ok: true }));
  });

  app.get("/api/member/auth/me", (req, res) => {
    const memberId = Number((req.session as any).memberId);
    if (!memberId) return res.status(401).json({ ok: false });
    const member = loadMemberById(memberId);
    if (!member || member.status !== "active") return res.status(401).json({ ok: false });

    const user = memberSessionPayload(member);
    (req.session as any).memberUser = user;
    const billing = getMemberAccessState(member);
    const access = memberAccessScopes(member);
    if (!access.portal) {
      return res.status(402).json({ ok: false, user, billing_required: true, billing, access });
    }
    res.json({ ok: true, user, billing, access });
  });

  app.get("/api/member/billing/status", requireMemberSession, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const member = loadMemberById(memberId);
    if (!member) return res.status(401).json({ ok: false, error: "Unauthorized" });

    const pricing = getPricingSettings(db);
    const billing = getMemberAccessState(member, pricing);
    return res.json({
      ok: true,
      user: memberSessionPayload(member),
      billing,
      amount_cents: pricing.member_price_usd_cents,
      amount_display: formatAmountDisplay(pricing.member_price_usd_cents, pricing.member_currency),
      currency: pricing.member_currency,
      product_name: pricing.member_product_name,
      checkout_provider: STRIPE_SECRET_KEY && PAPA_LIFE_MONTHLY_PRICE_ID ? "stripe" : "pending",
      checkout_available: Boolean(STRIPE_SECRET_KEY && PAPA_LIFE_MONTHLY_PRICE_ID),
      checkout_payment_link: null,
    });
  });

  app.post("/api/member/billing/create-checkout-session", requireMemberSession, (_req, res) => {
    // Retired new-member checkout. Existing paid members retain their records.
    return res.status(410).json({
      ok: false,
      error: "Legacy membership checkout is closed. New sales must use verified GoHighLevel estimates and signatures.",
    });
  });

  app.post("/api/member/billing/confirm", requireMemberSession, async (req, res) => {
    try {
      const memberId = Number((req.session as any).memberId);
      const member = loadMemberById(memberId);
      if (!member) return res.status(401).json({ ok: false, error: "Unauthorized" });

      const { session_id } = req.body || {};
      if (!session_id || typeof session_id !== "string") {
        return res.status(400).json({ ok: false, error: "session_id is required" });
      }

      const sessionData = await stripeRetrieveCheckoutSession(session_id);
      const paid = sessionData?.payment_status === "paid" && sessionData?.mode === "subscription" && Boolean(sessionData?.subscription);
      const matchesMember =
        String(sessionData?.client_reference_id || "") === String(member.id) ||
        String(sessionData?.metadata?.member_id || "") === String(member.id);

      if (!matchesMember) {
        return res.status(403).json({ ok: false, error: "Checkout session does not match this account" });
      }

      if (!paid) {
        return res.status(400).json({ ok: false, error: "Payment not completed yet" });
      }

      db.prepare(
        "UPDATE members SET payment_status = 'paid', paid_at = ?, stripe_checkout_session_id = ?, stripe_customer_id = ?, trial_expires_at = NULL WHERE id = ?"
      ).run(
        new Date().toISOString(),
        sessionData.id || null,
        typeof sessionData.customer === "string" ? sessionData.customer : null,
        member.id
      );

      const updated = loadMemberById(member.id);
      (req.session as any).memberUser = memberSessionPayload(updated);
      return res.json({ ok: true, user: memberSessionPayload(updated), billing: getMemberAccessState(updated) });
    } catch (error: any) {
      return res.status(500).json({ ok: false, error: error?.message || "Unable to confirm payment" });
    }
  });

  app.post("/api/webhooks/member-paid", async (req, res) => {
    if (!process.env.PAYMENT_WEBHOOK_SECRET?.trim()) {
      return res.status(503).json({
        ok: false,
        error: "PAYMENT_WEBHOOK_SECRET is not configured",
      });
    }
    if (!verifyPaymentWebhookAuth(req)) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    try {
      const body = (req.body || {}) as Record<string, any>;
      const memberIdRaw =
        body.member_id ?? body.memberId ?? body.client_reference_id ?? body.metadata?.member_id ??
        body.data?.object?.client_reference_id ?? body.data?.object?.metadata?.member_id;
      const email = cleanPublicText(
        body.email ?? body.customer_email ?? body.customer?.email ??
        body.data?.object?.customer_email ?? body.data?.object?.customer_details?.email,
        160
      ).toLowerCase();
      if (!isValidEmail(email) && !Number.isFinite(Number(memberIdRaw))) {
        return res.status(400).json({ ok: false, error: "A valid paid-customer email or member_id is required" });
      }

      const provider = cleanPublicText(
        body.provider ?? body.source ?? body.type ?? body.data?.object?.object ?? "external", 80
      ) || "external";
      const transactionId = cleanPublicText(
        body.transaction_id ?? body.transactionId ?? body.payment_id ?? body.paymentId ??
        body.session_id ?? body.id ?? body.data?.object?.id, 160
      ) || null;
      if (transactionId) {
        const duplicate = db.prepare(
          "SELECT member_id FROM member_payment_events WHERE provider = ? AND transaction_id = ? LIMIT 1"
        ).get(provider, transactionId) as { member_id?: number } | undefined;
        if (duplicate?.member_id) {
          const existingMember = loadMemberById(Number(duplicate.member_id));
          return res.json({
            ok: true,
            duplicate: true,
            member_id: existingMember?.id || Number(duplicate.member_id),
            payment_status: existingMember?.payment_status || "paid",
          });
        }
      }

      const account = findOrCreatePaidMembershipMember({
        memberId: Number.isFinite(Number(memberIdRaw)) ? Number(memberIdRaw) : null,
        email,
        firstName: body.first_name ?? body.firstName ?? body.customer?.name?.split?.(/\s+/)?.[0] ?? body.data?.object?.customer_details?.name?.split?.(/\s+/)?.[0],
        lastName: body.last_name ?? body.lastName,
        displayName: body.name ?? body.customer_name ?? body.customer?.name ?? body.data?.object?.customer_details?.name,
      });
      const member = account.member;
      const amountCentsRaw = body.amount_cents ?? body.amountCents ?? body.amount_total ?? body.data?.object?.amount_total ?? null;
      const amountCents = Number.isFinite(Number(amountCentsRaw)) ? Number(amountCentsRaw) : null;
      if (amountCents !== null && amountCents < 499) {
        return res.status(400).json({ ok: false, error: "Membership payment amount is below the approved $4.99 base price" });
      }

      const paidAt = new Date().toISOString();
      markMemberPaid(member.id, paidAt);
      db.prepare(
        `INSERT INTO member_payment_events
         (member_id, provider, transaction_id, email, amount_cents, raw_payload_json)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(member.id, provider, transactionId, isValidEmail(email) ? email : member.email, amountCents, JSON.stringify(body).slice(0, 20000));

      let activationDelivery: { requested: boolean; sent?: boolean; skipped?: boolean } = { requested: false };
      if (account.created) {
        const activation = issueMemberAccountActivation(member.id);
        const activationUrl = `${appBaseUrl(req)}/member-activate?token=${encodeURIComponent(activation.rawToken)}`;
        const delivery = await sendMemberAccountActivationEmail({
          recipient: member.email,
          firstName: member.first_name,
          activationUrl,
          expiresAt: activation.expiresAt,
          memberId: Number(member.id),
          transactionId,
        });
        activationDelivery = { requested: true, sent: Boolean(delivery.ok), skipped: Boolean((delivery as any).skipped) };
      }

      const updated = loadMemberById(member.id);
      return res.json({
        ok: true,
        member_id: member.id,
        account_created: account.created,
        email: updated.email,
        payment_status: updated.payment_status,
        paid_at: updated.paid_at,
        course_access: { course_id: PAPA_LIFE_MEMBERSHIP_COURSE_ID, granted: true },
        activation_delivery: activationDelivery,
      });
    } catch (error: any) {
      return res.status(500).json({ ok: false, error: error?.message || "Unable to record paid membership" });
    }
  });

  installAiBossCustomerIntakeRoutes(app, db, fixedServicePrivateDir);
  // Fail closed until the protected signature, verified payment, customer
  // preview and email-link delivery adapters are verified end to end.
  installAiBossAcceptanceRoutes(app, db, process.env.AI_BOSS_ACCEPTANCE_PORTAL_ENABLED === "true");
  // No metered LLM calls, no checkout activation, no webhook subscription fees.
  // Runs only with an explicitly scoped AI Boss credential and all five approved GHL price IDs.
  // Every candidate is reverified directly against its provider transaction and order.
  let aiBossPollInFlight=false;
  const aiBossPollState={lastRunAt:null as string|null,lastResult:null as any,lastError:null as string|null};
  async function aiBossPaymentTick(){
    if(aiBossPollInFlight)return;
    const token=String(process.env.AI_BOSS_GHL_API_TOKEN||"");
    if(!token||process.env.AI_BOSS_GHL_LOCATION_ID!=="qJ83IIaK5y2ZPHzLfGG1")return;
    let prices;
    try{prices=await getApprovedAiBossPrices(token,String(process.env.AI_BOSS_GHL_PRICE_MAP_JSON||""));}
    catch{return;}
    aiBossPollInFlight=true;
    try{
      aiBossPollState.lastRunAt=new Date().toISOString();
      aiBossPollState.lastResult=await pollAiBossPaidOrders({db,apiToken:token,
        approvedPrices:prices,privateDir:fixedServicePrivateDir(),maxItems:25});
      aiBossPollState.lastError=null;
    }catch(err:any){
      aiBossPollState.lastError="Provider polling unavailable; retry scheduled";
      console.warn("[ai-boss-payment-monitor]",String(err?.message||"Error").slice(0,130));
    }finally{aiBossPollInFlight=false;}
  }
  if(process.env.AI_BOSS_GHL_API_TOKEN && process.env.AI_BOSS_GHL_LOCATION_ID==="qJ83IIaK5y2ZPHzLfGG1"){
    setTimeout(()=>void aiBossPaymentTick(),15000);
    setInterval(()=>void aiBossPaymentTick(),300000);
  }


  installGhlDigitalSales(app, db, appRoot, {
    account: (email, name) => findOrCreatePaidMembershipMember({ email, displayName: name }),
    activation: issueMemberAccountActivation,
  });

  app.post("/api/webhooks/commerce-paid", (_req, res) => {
    // No new entitlement may be granted from an unverified legacy payment system.
    // A new, separately authenticated HighLevel fulfillment handler will replace
    // this route only after signature, location, product, price and payment checks.
    return res.status(503).json({
      ok: false,
      error: "New product-sales provisioning is paused pending verified GoHighLevel integration.",
    });
  });

  // Dedicated AI Boss GHL verification: completely separate from Papa Life credentials.
  // Owner-only while the AI Boss-specific payment feed is being configured.
  app.get("/api/public/ai-boss/payment-verification-status",(_req,res)=>{
    const mapReady=Boolean(aiBossPollState.lastResult?.enabled&&!aiBossPollState.lastError);
    const credentialsReady=Boolean(process.env.AI_BOSS_GHL_API_TOKEN&&String(process.env.AI_BOSS_GHL_LOCATION_ID||"")==="qJ83IIaK5y2ZPHzLfGG1");
    res.set("Cache-Control","no-store").json({ok:true,brand:"ai-boss-mobility",
      credentialsReady,priceMappingsReady:mapReady,
      customerPurchasingReady:false,automaticDispatchEnabled:Boolean(credentialsReady&&mapReady&&aiBossPollState.lastResult?.enabled&&!aiBossPollState.lastError),
      lastMonitorCheckAt:aiBossPollState.lastRunAt,monitorError:aiBossPollState.lastError,
      liveVerificationReady:Boolean(credentialsReady&&mapReady&&aiBossPollState.lastResult?.enabled&&!aiBossPollState.lastError)});
  });
  app.post("/api/admin/ai-boss/verify-and-dispatch",requireAuth,async(req,res)=>{
    if(req.get("origin")!=="https://papalifecoach.com")return res.status(403).json({ok:false,error:"Origin denied"});
    const token=String(process.env.AI_BOSS_GHL_API_TOKEN||"");
    if(String(process.env.AI_BOSS_GHL_LOCATION_ID||"")!=="qJ83IIaK5y2ZPHzLfGG1"||!token)
      return res.status(503).json({ok:false,error:"AI Boss location-specific GoHighLevel authorization is not configured"});
    try{
      const prices=await getApprovedAiBossPrices(token,String(process.env.AI_BOSS_GHL_PRICE_MAP_JSON||""));
      const result=await verifyAndPrepareAiBossPurchase({db,
        intakeId:String(req.body?.intakeId||""),
        transactionId:String(req.body?.transactionId||""),
        apiToken:token,approvedPrices:prices,privateDir:fixedServicePrivateDir()});
      res.set("Cache-Control","no-store").json({ok:true,...result});
    }catch(error:any){res.status(422).json({ok:false,error:String(error?.message||"Payment verification not completed").slice(0,200)});}
  });

  installReviewedDeliveryRoutes(app,db,requireAuth);

  // Safe local-only AI Boss draft worker. A GoHighLevel-verified paid job must already exist.
  // This never invokes AI services, activates checkout, sends email or marks an order delivered.
  // Restrict to authenticated owner until a separately reviewed worker service identity is installed.
  function fixedServicePrivateDir() {
    const mount=String(process.env.RAILWAY_VOLUME_MOUNT_PATH||"");
    if(process.env.NODE_ENV==="production"&&!mount)throw new Error("Persistent private storage not configured");
    const dir=path.join(mount||path.join(appRoot,"data"),"private-fulfillment");
    fs.mkdirSync(dir,{recursive:true,mode:0o700});
    return dir;
  }
  app.post("/api/admin/ai-boss/production/working-draft",requireAuth,(req,res)=>{
    if(req.get("origin")!=="https://papalifecoach.com")return res.status(403).json({ok:false,error:"Request origin rejected"});
    try{
      const jobId=String(req.body?.jobId||"");
      if(!/^[0-9a-f-]{36}$/i.test(jobId))return res.status(400).json({ok:false,error:"Invalid job reference"});
      const result=saveFixedServiceWorkingDraft(db,jobId,req.body?.brief,fixedServicePrivateDir());
      res.status(201).json({ok:true,jobId:result.jobId,state:"production_ready",quality:"not_verified",delivery:"not_sent",new_cost_usd:0});
    }catch(error:any){res.status(422).json({ok:false,error:String(error?.message||"Cannot prepare draft").slice(0,220)});}
  });
  app.get("/api/admin/ai-boss/production/working-draft/:id/quality",requireAuth,(req,res)=>{
    try{
      const jobId=String(req.params.id||"");
      if(!/^[0-9a-f-]{36}$/i.test(jobId))return res.status(400).json({ok:false});
      const review=inspectCustomerDraft(db,jobId,path.join(fixedServicePrivateDir(),jobId+".md"));
      res.set("Cache-Control","no-store").json({ok:true,...review,new_cost_usd:0});
    }catch(error:any){res.status(422).json({ok:false,error:String(error?.message||"Not available").slice(0,220)});}
  });

  // ── Admin: member management ──────────────────────────────────────────────

  app.get("/api/members", requireAuth, (_req, res) => {
    const members = db.prepare(
      `SELECT id, lead_id, first_name, last_name, email, status, payment_status,
              trial_started_at, trial_expires_at, paid_at, enrolled_at, created_at
       FROM members ORDER BY created_at DESC`
    ).all();
    res.json(members);
  });

  app.post("/api/members", requireAuth, async (req, res) => {
    const { first_name, last_name, email, password, lead_id, enrolled_at } = req.body;
    if (!first_name?.trim() || !last_name?.trim() || !email?.trim() || !password?.trim()) {
      return res.status(400).json({ ok: false, error: "Name, email, and password required" });
    }
    const hash = await bcrypt.hash(password, 10);
    try {
      const result = db.prepare(
        "INSERT INTO members (lead_id, first_name, last_name, email, password_hash, payment_status, paid_at, enrolled_at) VALUES (?, ?, ?, ?, ?, 'paid', ?, ?)"
      ).run(
        lead_id || null,
        first_name.trim(),
        last_name.trim(),
        email.trim().toLowerCase(),
        hash,
        new Date().toISOString(),
        enrolled_at || null
      );
      res.json({ ok: true, id: result.lastInsertRowid });
    } catch {
      res.status(409).json({ ok: false, error: "Email already exists" });
    }
  });

  app.put("/api/members/:id", requireAuth, (req, res) => {
    const { first_name, last_name, email, status } = req.body;
    db.prepare("UPDATE members SET first_name = ?, last_name = ?, email = ?, status = ? WHERE id = ?")
      .run(first_name, last_name, email, status, req.params.id);
    res.json({ ok: true });
  });

  app.put("/api/members/:id/password", requireAuth, async (req, res) => {
    const { password } = req.body;
    if (!password?.trim()) return res.status(400).json({ ok: false, error: "Password required" });
    const hash = await bcrypt.hash(password, 10);
    db.prepare("UPDATE members SET password_hash = ? WHERE id = ?").run(hash, req.params.id);
    res.json({ ok: true });
  });

  app.put("/api/members/:id/mark-paid", requireAuth, (req, res) => {
    const now = new Date().toISOString();
    const updated = markMemberPaid(Number(req.params.id), now);
    if (!updated) return res.status(404).json({ ok: false, error: "Member not found" });
    db.prepare(
      `INSERT INTO member_payment_events
       (member_id, provider, transaction_id, email, amount_cents, raw_payload_json)
       VALUES (?, 'admin', NULL, NULL, NULL, ?)`
    ).run(Number(req.params.id), JSON.stringify({ source: "admin_mark_paid" }));
    res.json({ ok: true, paid_at: now });
  });

  app.get("/api/commerce/products", requireAuth, (_req, res) => {
    res.json({ products: listCommerceProducts(db) });
  });

  app.get("/api/members/:id/commerce-entitlements", requireAuth, (req, res) => {
    const memberId = Number(req.params.id);
    const member = loadMemberById(memberId);
    if (!member) return res.status(404).json({ ok: false, error: "Member not found" });
    res.json({
      member_id: memberId,
      access: memberAccessScopes(member),
      products: getMemberEntitledProducts(db, memberId),
    });
  });

  app.post("/api/members/:id/commerce-entitlements", requireAuth, (req, res) => {
    const memberId = Number(req.params.id);
    const member = loadMemberById(memberId);
    if (!member) return res.status(404).json({ ok: false, error: "Member not found" });
    const productCode = cleanPublicText(req.body?.product_code, 120);
    const product = getCommerceProductByCode(db, productCode);
    if (!product || !product.active) {
      return res.status(400).json({ ok: false, error: "A valid active product_code is required" });
    }
    grantMemberProductEntitlement(db, {
      memberId,
      productCode,
      source: cleanPublicText(req.body?.source ?? "admin", 80) || "admin",
      externalOrderId: cleanPublicText(req.body?.source_event_id, 180) || undefined,
      metadata: {
        granted_by: cleanPublicText((req.session as any)?.user?.email ?? "admin", 160) || "admin",
      },
    });
    res.status(201).json({
      ok: true,
      member_id: memberId,
      product_code: productCode,
      access: memberAccessScopes(loadMemberById(memberId)),
      products: getMemberEntitledProducts(db, memberId),
    });
  });

  app.delete("/api/members/:id/commerce-entitlements/:productCode", requireAuth, (req, res) => {
    const memberId = Number(req.params.id);
    const member = loadMemberById(memberId);
    if (!member) return res.status(404).json({ ok: false, error: "Member not found" });
    const productCode = String(req.params.productCode || "");
    if (!getCommerceProductByCode(db, productCode)) {
      return res.status(404).json({ ok: false, error: "Product not found" });
    }
    revokeMemberProductEntitlement(db, memberId, productCode);
    res.json({
      ok: true,
      member_id: memberId,
      product_code: productCode,
      access: memberAccessScopes(loadMemberById(memberId)),
      products: getMemberEntitledProducts(db, memberId),
    });
  });

  app.delete("/api/members/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM members WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // Institutions need a one-step way to request information on Papa Life itself.
  // Email is sent once to consenting requesters, never to people who merely view the page.
  app.post("/api/papa/institutional-inquiry", papaAiRateLimit(4, 15 * 60 * 1000), async (req, res) => {
    const origin = req.get("origin") || "";
    if (origin && !["https://papalifecoach.com", "http://localhost:5173", "http://localhost:3000"].includes(origin)) {
      return res.status(403).json({ ok: false, error: "Use the Papa Life request form." });
    }
    if (String(req.body?.website || "").trim()) return res.json({ ok: true, email_status: "not_requested" });
    const name = String(req.body?.name || "").trim().slice(0, 120);
    const organization = String(req.body?.organization || "").trim().slice(0, 160);
    const email = String(req.body?.email || "").trim().toLowerCase().slice(0, 250);
    const source = String(req.body?.source || "research-foundation").trim().slice(0, 100);
    const interest = String(req.body?.interest || "resources");
    const allowedInterests = ["resources", "curriculum", "partnership", "conversation"];
    if (!name || !organization || !isValidEmail(email) || !allowedInterests.includes(interest) || req.body?.consent_email !== true) {
      return res.status(400).json({ ok: false, error: "Please enter your name, organization, work email and consent to the requested reply." });
    }
    const previous = db.prepare("SELECT id, response_at, response_status FROM papa_institutional_inquiries WHERE email = ?")
      .get(email) as { id: number; response_at: string | null; response_status: string } | undefined;
    const recentlySent = previous?.response_at && previous.response_status === "queued" && (Date.now() - Date.parse(previous.response_at) < 24 * 60 * 60 * 1000);
    db.prepare(`INSERT INTO papa_institutional_inquiries (name, organization, email, interest, source, consent_email)
      VALUES (?, ?, ?, ?, ?, 1)
      ON CONFLICT(email) DO UPDATE SET name=excluded.name, organization=excluded.organization,
        interest=excluded.interest, source=excluded.source, consent_email=1, updated_at=datetime('now')`)
      .run(name, organization, email, interest, source);
    if (recentlySent) return res.json({ ok: true, email_status: "already_queued" });
    // Only the Papa Life sub-account is eligible: never send from an AI Boss agency location.
    const ghlLocation = process.env.GHL_LOCATION_ID?.trim();
    const ghlToken = process.env.GHL_API_TOKEN?.trim();
    let emailStatus = "not_configured";
    let ghlContactId: string | null = null;
    if (ghlLocation === "BYx4g32AidgEkTBg7nLQ" && ghlToken) {
      const base = (process.env.GHL_API_BASE_URL || "https://services.leadconnectorhq.com").replace(/\/$/, "");
      const postGhl = async (endpoint: string, body: Record<string, unknown>, version = "2021-07-28") => {
        const response = await fetch(`${base}${endpoint}`, {
          method: "POST", signal: AbortSignal.timeout(10000),
          headers: { Authorization: `Bearer ${ghlToken}`, Version: version, Accept: "application/json", "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = await response.json().catch(() => ({})) as Record<string, unknown>;
        if (!response.ok) {
          const details = String(data.message || data.error || JSON.stringify(data.errors || {}))
            .replace(/[^\s]+@[^\s]+/g, "[email]")
            .replace(/\b\+?\d[\d\s().-]{7,}\d\b/g, "[number]");
          throw new Error(`GoHighLevel returned HTTP ${response.status} for ${endpoint}: ${details.slice(0, 280)}`);
        }
        return data;
      };
      try {
        const contact = await postGhl("/contacts/upsert", {
          locationId: ghlLocation, firstName: name.split(/\s+/)[0],
          ...(name.includes(" ") ? { lastName: name.split(/\s+/).slice(1).join(" ") } : {}),
          email, companyName: organization, source: "PapaLifeCoach.com Institutional Research",
        });
        ghlContactId = String((contact.contact as Record<string, unknown> | undefined)?.id || contact.id || contact.contactId || "");
        if (!ghlContactId) throw new Error("GHL returned no institutional contact ID");
        try {
                  await postGhl(`/contacts/${encodeURIComponent(ghlContactId)}/tags`, { tags: ["Papa Life—Institutional Inquiry"] });
                } catch (tagError) {
                  console.warn("[papa institutional] tag sync unavailable:", tagError instanceof Error ? tagError.message : "unknown");
                }
                try {
                  await postGhl(`/contacts/${encodeURIComponent(ghlContactId)}/tasks`, {
                    title: "Papa Life institutional inquiry — review",
                    body: "An organization requested Papa Life institutional information. Review the contact and coordinate the two-part package if requested.",
                    dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                    completed: false,
                  });
                } catch (taskError) {
                  console.warn("[papa institutional] task sync unavailable:", taskError instanceof Error ? taskError.message : "unknown");
                }
        const personalized = `Hello ${name.split(/\s+/)[0]},\n\nThank you for your interest in Papa Life's resources for fathers of adult children. Here is the research foundation and statement of need you requested:\nhttps://papalifecoach.com/research-foundation\n\nYou can also review existing self-paced lessons and pricing at:\nhttps://papalifecoach.com/shop\n\nIf you'd like the separate two-part institutional review package or to discuss how these resources fit ${organization}, simply reply to this email with what would help your organization. We will coordinate the next step personally.\n\nPapa Life — Fatherhood Transformation Services\nBrian Keith Hill, Founder\n\nYou requested this one-time email through the Papa Life website. No subscription has been created.`;
        const message = await postGhl("/conversations/messages", {
          type: "Email", contactId: ghlContactId, emailTo: email,
          emailFrom: "brian@papalifecoach.com", subject: "Your Papa Life institutional information",
          message: personalized,
          // HighLevel Email channel rejected the text-only payload as empty (HTTP 422).
          html: `<p>${personalized.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>")}</p>`,
          status: "pending",
        }, "v3");
        emailStatus = message.messageId || message.emailMessageId ? "queued" : "unconfirmed";
      } catch (error) {
        console.warn("[papa institutional] CRM or receipt delivery failed:", error instanceof Error ? error.message : "unknown error");
        emailStatus = "delivery_unavailable";
      }
    }
    db.prepare("UPDATE papa_institutional_inquiries SET ghl_contact_id=?, response_status=?, response_at=? WHERE email=?")
      .run(ghlContactId, emailStatus, emailStatus === "queued" ? new Date().toISOString() : null, email);
    void sendAdminNotification({ event_type: "papa_institutional_inquiry", subject: "Papa Life institutional information requested", summary: `A representative of ${organization} requested Papa Life institutional information. Interest: ${interest}. Review the institutional inquiry in Papa Life CRM before discussing terms.`, payload: { interest, email_status: emailStatus } });
    return res.json({ ok: true, email_status: emailStatus });
  });

  // ── Public marketing: course catalog + form schema (no auth) ──────────────

  app.get("/api/public/courses", (_req, res) => {
    const courses = db
      .prepare(
        `SELECT c.id, c.title, c.description, c.pillar, c.sort_order, COUNT(l.id) AS lesson_count
         FROM courses c
         LEFT JOIN lessons l ON l.course_id = c.id
         WHERE c.show_in_catalog = 1
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.created_at DESC`
      )
      .all();
    res.json(courses);
  });

  app.get("/api/public/courses/:id", (req, res) => {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) return res.status(400).json({ ok: false, error: "Invalid id" });
    const course = db
      .prepare(
        `SELECT c.id, c.title, c.description, c.pillar, c.sort_order
         FROM courses c
         WHERE c.id = ? AND c.show_in_catalog = 1`
      )
      .get(id) as Record<string, unknown> | undefined;
    if (!course) return res.status(404).json({ ok: false, error: "Not found" });
    const lessons = db
      .prepare(
        `SELECT id, title, description, duration_minutes, sort_order, content_type
         FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC`
      )
      .all(id);
    res.json({ ...course, lessons });
  });

  /** First catalog lesson (by course order, then lesson order) for Papa Life funnel */
  app.get("/api/public/first-lesson", (_req, res) => {
    const row = db
      .prepare(
        `SELECT
           c.id AS course_id,
           c.title AS course_title,
           c.pillar AS course_pillar,
           l.id AS lesson_id,
           l.title AS lesson_title,
           l.description AS lesson_description,
           l.content_url AS content_url,
           l.content_type AS content_type,
           l.duration_minutes AS duration_minutes,
           l.sort_order AS lesson_sort_order
         FROM courses c
         INNER JOIN lessons l ON l.course_id = c.id
         WHERE c.show_in_catalog = 1
         ORDER BY c.sort_order ASC, c.id ASC, l.sort_order ASC, l.id ASC
         LIMIT 1`
      )
      .get() as
      | {
          course_id: number;
          course_title: string;
          course_pillar: string;
          lesson_id: number;
          lesson_title: string;
          lesson_description: string | null;
          content_url: string | null;
          content_type: string;
          duration_minutes: number | null;
          lesson_sort_order: number;
        }
      | undefined;
    if (!row) {
      return res.json({ course: null, lesson: null });
    }
    res.json({
      course: {
        id: row.course_id,
        title: row.course_title,
        pillar: row.course_pillar,
      },
      lesson: {
        id: row.lesson_id,
        title: row.lesson_title,
        description: row.lesson_description,
        content_url: row.content_url,
        content_type: row.content_type,
        duration_minutes: row.duration_minutes,
      },
    });
  });

  app.get("/api/public/forms/:formKey", (req, res) => {
    const raw = String(req.params.formKey ?? "");
    if (!/^[a-z0-9_]+$/i.test(raw)) {
      return res.status(400).json({ ok: false, error: "Invalid form key" });
    }
    const rows = db
      .prepare(
        `SELECT question_key, label, help_text, input_type, required, sort_order, placeholder, options_json
         FROM form_questions
         WHERE form_key = ? AND active = 1
         ORDER BY sort_order ASC, question_key ASC`
      )
      .all(raw) as Array<Record<string, unknown>>;
    const questions = rows.map((row) => ({
      question_key: row.question_key,
      label: row.label,
      help_text: row.help_text,
      input_type: row.input_type,
      required: Number(row.required) === 1,
      sort_order: row.sort_order,
      placeholder: row.placeholder,
      options: row.options_json ? (JSON.parse(String(row.options_json)) as string[]) : [],
    }));
    res.json({ form_key: raw, questions });
  });

  // ── Courses (admin) ───────────────────────────────────────────────────────

  app.get("/api/courses", requireAuth, (_req, res) => {
    const courses = db.prepare("SELECT c.*, COUNT(l.id) as lesson_count FROM courses c LEFT JOIN lessons l ON l.course_id = c.id GROUP BY c.id ORDER BY c.sort_order ASC, c.created_at DESC").all();
    res.json(courses);
  });

  app.post("/api/courses", requireAuth, (req, res) => {
    const { title, description, pillar, show_in_catalog } = req.body;
    if (!title?.trim()) return res.status(400).json({ ok: false, error: "Title required" });
    const catalog = show_in_catalog === false || show_in_catalog === 0 ? 0 : 1;
    const result = db
      .prepare("INSERT INTO courses (title, description, pillar, show_in_catalog) VALUES (?, ?, ?, ?)")
      .run(title.trim(), description?.trim() || null, pillar || "General", catalog);
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.put("/api/courses/:id", requireAuth, (req, res) => {
    const { title, description, pillar, sort_order, show_in_catalog } = req.body;
    const catalog =
      show_in_catalog === undefined
        ? ((db.prepare("SELECT show_in_catalog FROM courses WHERE id = ?").get(req.params.id) as { show_in_catalog?: number })?.show_in_catalog ?? 1)
        : show_in_catalog === false || show_in_catalog === 0
          ? 0
          : 1;
    db.prepare("UPDATE courses SET title = ?, description = ?, pillar = ?, sort_order = ?, show_in_catalog = ? WHERE id = ?")
      .run(title, description || null, pillar || "General", sort_order ?? 0, catalog, req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/courses/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM courses WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/courses/:id/lessons", requireAuth, (req, res) => {
    const lessons = db.prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC").all(req.params.id);
    res.json(lessons);
  });

  app.post("/api/courses/:id/lessons", requireAuth, (req, res) => {
    const { title, description, content_url, content_type, duration_minutes } = req.body;
    if (!title?.trim()) return res.status(400).json({ ok: false, error: "Title required" });
    const result = db.prepare(
      "INSERT INTO lessons (course_id, title, description, content_url, content_type, duration_minutes) VALUES (?, ?, ?, ?, ?, ?)"
    ).run(req.params.id, title.trim(), description?.trim() || null, content_url?.trim() || null, content_type || "video", duration_minutes || null);
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.put("/api/lessons/:id", requireAuth, (req, res) => {
    const { title, description, content_url, content_type, duration_minutes, sort_order } = req.body;
    db.prepare("UPDATE lessons SET title = ?, description = ?, content_url = ?, content_type = ?, duration_minutes = ?, sort_order = ? WHERE id = ?")
      .run(title, description || null, content_url || null, content_type || "video", duration_minutes || null, sort_order ?? 0, req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/lessons/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM lessons WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  app.post(
    "/api/admin/upload",
    requireAuth,
    (req, res, next) => {
      mediaUpload.single("file")(req, res, (err: unknown) => {
        if (err) {
          const msg = err instanceof Error ? err.message : "Upload failed";
          return res.status(400).json({ ok: false, error: msg });
        }
        next();
      });
    },
    (req, res) => {
      const f = (req as Request & { file?: Express.Multer.File }).file;
      if (!f) return res.status(400).json({ ok: false, error: "No file" });
      const url = `/media/${f.filename}`;
      res.json({
        ok: true,
        url,
        content_type: trainingContentTypeFromMime(f.mimetype),
        mimetype: f.mimetype,
        size: f.size,
      });
    }
  );

  app.get("/api/admin/content/versions/:course_id", requireAuth, (req, res) => {
    const rows = db.prepare(
      "SELECT id, course_id, summary, published_at, created_at FROM content_versions WHERE course_id = ? ORDER BY id DESC"
    ).all(req.params.course_id);
    res.json(rows);
  });

  app.post("/api/admin/content/publish/:course_id", requireAuth, (req, res) => {
    const courseId = Number(req.params.course_id);
    const course = db.prepare("SELECT * FROM courses WHERE id = ?").get(courseId);
    if (!course) return res.status(404).json({ ok: false, error: "Course not found" });
    const lessons = db.prepare("SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC").all(courseId);
    const { summary } = req.body || {};
    const result = db.prepare(
      "INSERT INTO content_versions (course_id, summary, snapshot_json, published_at) VALUES (?, ?, ?, datetime('now'))"
    ).run(courseId, summary?.trim() || null, JSON.stringify({ course, lessons }));
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.put("/api/admin/content/drip-rules/:lesson_id", requireAuth, (req, res) => {
    const lessonId = Number(req.params.lesson_id);
    const releaseDays = Number(req.body?.release_days_after_enroll);
    if (!Number.isInteger(releaseDays) || releaseDays < 0) {
      return res.status(400).json({ ok: false, error: "release_days_after_enroll must be a non-negative integer" });
    }
    db.prepare(
      `INSERT INTO content_drip_rules (lesson_id, release_days_after_enroll, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(lesson_id) DO UPDATE SET
         release_days_after_enroll = excluded.release_days_after_enroll,
         updated_at = datetime('now')`
    ).run(lessonId, releaseDays);
    res.json({ ok: true });
  });

  // ── Member portal: courses ────────────────────────────────────────────────

  app.get("/api/member/courses", requireMemberPortalAccess, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const member = loadMemberById(memberId);
    const communityAccess = memberAccessScopes(member).community;
    const entitledDigitalLessonIds = new Set(
      getMemberEntitledProducts(db, memberId)
        .filter((product) => product.format === "digital" && product.lesson_id)
        .map((product) => Number(product.lesson_id))
    );
    const legacyCourseIds = new Set(
      (db.prepare(
        "SELECT course_id FROM member_course_access WHERE member_id = ? AND granted = 1"
      ).all(memberId) as Array<{ course_id: number }>).map((row) => Number(row.course_id))
    );
    const courses = db.prepare(`
      SELECT c.*, COUNT(l.id) as lesson_count
      FROM courses c
      LEFT JOIN lessons l ON l.course_id = c.id
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.created_at DESC
    `).all() as any[];

    const visible = courses.filter((course) => {
      const membershipCourse = isMembershipCourse(course);
      const isAudioCurriculum = membershipCourse || course.title === "Papa Life Audio Curriculum";
      if (isAudioCurriculum) {
        if (membershipCourse && communityAccess) return true;
        if (legacyCourseIds.has(Number(course.id))) return true;
        const lessonIds = db.prepare("SELECT id FROM lessons WHERE course_id = ?")
          .all(course.id) as Array<{ id: number }>;
        return lessonIds.some((lesson) => entitledDigitalLessonIds.has(Number(lesson.id)));
      }
      return (membershipCourse && communityAccess) || legacyCourseIds.has(Number(course.id));
    });
    res.json(visible);
  });

  app.get("/api/member/courses/:id", requireMemberPortalAccess, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const member = loadMemberById(memberId);
    const communityAccess = memberAccessScopes(member).community;
    const course = db.prepare("SELECT * FROM courses WHERE id = ?").get(req.params.id) as any;
    if (!course) return res.status(404).json({ ok: false, error: "Not found" });

    const legacyGrant = Boolean(db.prepare(`
      SELECT 1 AS ok FROM member_course_access
      WHERE member_id = ? AND course_id = ? AND granted = 1
      LIMIT 1
    `).get(memberId, course.id));
    const membershipCourse = isMembershipCourse(course);
    const isAudioCurriculum = membershipCourse || course.title === "Papa Life Audio Curriculum";
    const rawLessons = db.prepare(
      "SELECT * FROM lessons WHERE course_id = ? ORDER BY sort_order ASC, created_at ASC"
    ).all(course.id) as any[];

    if (!isAudioCurriculum && !(membershipCourse && communityAccess) && !legacyGrant) {
      return res.status(403).json({ ok: false, error: "An active Papa Life Membership is required for this course." });
    }

    if (isAudioCurriculum) {
      const hasAnyDigitalModule = (membershipCourse && communityAccess) || legacyGrant || rawLessons.some((lesson) =>
        memberCanAccessLesson(db, memberId, Number(lesson.id))
      );
      if (!hasAnyDigitalModule) {
        return res.status(403).json({ ok: false, error: "An active Papa Life Membership or a purchased digital module is required for this curriculum." });
      }
      const lessons = rawLessons.map((lesson) => {
        const entitled = (membershipCourse && communityAccess) || legacyGrant || memberCanAccessLesson(db, memberId, Number(lesson.id));
        const repairedAudioUrl = protectedPapaAudioUrl(Number(lesson.id), Number(lesson.sort_order));
        return {
          ...lesson,
          content_url: entitled ? (repairedAudioUrl || lesson.content_url) : null,
          entitled,
          locked: !entitled,
        };
      });
      return res.json({ ...course, lessons });
    }

    res.json({ ...course, lessons: rawLessons.map((lesson) => ({ ...lesson, entitled: true, locked: false })) });
  });

  // ── Member portal: protected curriculum audio ─────────────────────────────

  app.get("/api/member/audio/:lessonId", requireMemberPortalAccess, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const lessonId = Number(req.params.lessonId);
    if (!Number.isInteger(lessonId) || lessonId <= 0) {
      return res.status(400).json({ ok: false, error: "Invalid lesson ID" });
    }

    const lesson = db.prepare(`
      SELECT l.id, l.course_id, l.sort_order, c.title AS course_title
      FROM lessons l
      JOIN courses c ON c.id = l.course_id
      WHERE l.id = ?
    `).get(lessonId) as {
      id: number;
      course_id: number;
      sort_order: number;
      course_title: string;
    } | undefined;

    if (!lesson) {
      return res.status(404).json({ ok: false, error: "Audio delivery copy not found" });
    }
    const isMembershipAudioCourse = isMembershipCourse({ id: lesson.course_id })
      || lesson.course_title === "Papa Life Audio Curriculum";
    if (!isMembershipAudioCourse) {
      return res.status(404).json({ ok: false, error: "Audio delivery copy not found" });
    }

    const member = loadMemberById(memberId);
    const allowed = (isMembershipCourse({ id: lesson.course_id }) && memberAccessScopes(member).community)
      || memberCanAccessLesson(db, memberId, lesson.id)
      || memberHasLegacyCourseGrant(db, memberId, lesson.course_id);
    if (!allowed) {
      return res.status(403).json({ ok: false, error: "You do not have access to this audio module." });
    }

    const audioPath = protectedPapaAudioPath(Number(lesson.sort_order));
    if (!audioPath || !fs.existsSync(audioPath)) {
      return res.status(404).json({ ok: false, error: "Audio delivery copy unavailable" });
    }

    res.setHeader("Content-Type", "audio/mpeg");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    return res.sendFile(audioPath);
  });

  // ── Member portal: progress ───────────────────────────────────────────────

  app.get("/api/member/progress", requireMemberPortalAccess, (req, res) => {
    const memberId = (req.session as any).memberId;
    const progress = db.prepare("SELECT lesson_id, completed_at FROM member_progress WHERE member_id = ?").all(memberId);
    res.json(progress);
  });

  app.post("/api/member/progress", requireMemberPortalAccess, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const lessonId = Number(req.body?.lesson_id);
    const lesson = db.prepare(`
      SELECT l.id, l.course_id, c.title AS course_title
      FROM lessons l JOIN courses c ON c.id = l.course_id
      WHERE l.id = ?
    `).get(lessonId) as { id: number; course_id: number; course_title: string } | undefined;
    if (!lesson) return res.status(404).json({ ok: false, error: "Lesson not found" });
    const member = loadMemberById(memberId);
    const isMembershipAudioCourse = isMembershipCourse({ id: lesson.course_id })
      || lesson.course_title === "Papa Life Audio Curriculum";
    const allowed = isMembershipAudioCourse
      ? (isMembershipCourse({ id: lesson.course_id }) && memberAccessScopes(member).community)
        || memberCanAccessLesson(db, memberId, lessonId) || Boolean(db.prepare(`
          SELECT 1 FROM member_course_access mca
          JOIN lessons l ON l.course_id = mca.course_id
          WHERE mca.member_id = ? AND mca.granted = 1 AND l.id = ? LIMIT 1
        `).get(memberId, lessonId))
      : isMembershipCourse({ id: lesson.course_id }) && memberAccessScopes(member).community;
    if (!allowed) return res.status(403).json({ ok: false, error: "You do not have access to this lesson." });
    db.prepare("INSERT OR IGNORE INTO member_progress (member_id, lesson_id) VALUES (?, ?)").run(memberId, lessonId);
    res.json({ ok: true });
  });

  app.delete("/api/member/progress/:lesson_id", requireMemberPortalAccess, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("DELETE FROM member_progress WHERE member_id = ? AND lesson_id = ?").run(memberId, req.params.lesson_id);
    res.json({ ok: true });
  });

  app.get("/api/member/journey", requireMemberAuth, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const steps = db.prepare(
      `SELECT step_key, response, status, started_at, completed_at, updated_at
       FROM member_journey_steps WHERE member_id = ? ORDER BY id`
    ).all(memberId);
    res.json({ ok: true, steps });
  });

  app.put("/api/member/journey/:stepKey", requireMemberAuth, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const stepKey = String(req.params.stepKey || "").trim();
    const allowedSteps = ["awareness", "engage", "understand", "take_action", "reconnection"];
    if (!allowedSteps.includes(stepKey)) {
      return res.status(400).json({ ok: false, error: "Unknown journey destination" });
    }
    const response = cleanPublicText(String(req.body?.response || ""), 4000);
    const status = req.body?.status === "completed" ? "completed" : "in_progress";
    db.prepare(
      `INSERT INTO member_journey_steps (member_id, step_key, response, status, completed_at, updated_at)
       VALUES (?, ?, ?, ?, CASE WHEN ? = 'completed' THEN datetime('now') ELSE NULL END, datetime('now'))
       ON CONFLICT(member_id, step_key) DO UPDATE SET
         response = excluded.response,
         status = excluded.status,
         completed_at = CASE
           WHEN excluded.status = 'completed' THEN COALESCE(member_journey_steps.completed_at, datetime('now'))
           ELSE member_journey_steps.completed_at
         END,
         updated_at = datetime('now')`
    ).run(memberId, stepKey, response, status, status);
    db.prepare("UPDATE members SET last_active_date = date('now') WHERE id = ?").run(memberId);
    res.json({ ok: true, step_key: stepKey, status });
  });

  app.get("/api/admin/father-journeys", requireAuth, requireResearchLabAccess, (_req, res) => {
    const journeys = db.prepare(
      `SELECT m.id AS member_id, m.first_name, m.last_name, m.email, m.status, m.enrolled_at,
              COALESCE(j.started_steps, 0) AS started_steps,
              COALESCE(j.completed_steps, 0) AS completed_steps,
              COALESCE(p.completed_lessons, 0) AS completed_lessons,
              CASE
                WHEN COALESCE(j.last_journey_activity, '') >= COALESCE(p.last_lesson_activity, '') THEN j.last_journey_activity
                ELSE p.last_lesson_activity
              END AS last_activity
       FROM members m
       LEFT JOIN (
         SELECT member_id, COUNT(*) AS started_steps,
                SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed_steps,
                MAX(updated_at) AS last_journey_activity
         FROM member_journey_steps
         GROUP BY member_id
       ) j ON j.member_id = m.id
       LEFT JOIN (
         SELECT member_id, COUNT(*) AS completed_lessons, MAX(completed_at) AS last_lesson_activity
         FROM member_progress
         GROUP BY member_id
       ) p ON p.member_id = m.id
       WHERE COALESCE(j.started_steps, 0) > 0 OR COALESCE(p.completed_lessons, 0) > 0
       ORDER BY last_activity DESC`
    ).all();
    res.json({ ok: true, journeys });
  });

  // ── Journal prompts (public read) ─────────────────────────────────────────

  app.get("/api/journal-prompts", requireMemberAuth, (_req, res) => {
    const prompts = db.prepare("SELECT * FROM journal_prompts ORDER BY pillar ASC, sort_order ASC").all();
    res.json(prompts);
  });

  // ── Admin: journal prompts management ────────────────────────────────────

  app.get("/api/admin/journal-prompts", requireAuth, (_req, res) => {
    const prompts = db.prepare("SELECT * FROM journal_prompts ORDER BY pillar ASC, sort_order ASC").all();
    res.json(prompts);
  });

  // Prevent new entries and edits to the old member journaling program.
  // Preserve existing prompts and member records for reference or export.
  app.post("/api/admin/journal-prompts", requireAuth, (_req, res) => {
    return res.status(410).json({ ok: false, error: "Legacy journal prompts are retired." });
  });

  app.put("/api/admin/journal-prompts/:id", requireAuth, (_req, res) => {
    return res.status(410).json({ ok: false, error: "Legacy journal prompts are retired." });
  });

  app.delete("/api/admin/journal-prompts/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM journal_prompts WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // ── Member portal: journal ────────────────────────────────────────────────

  app.get("/api/member/journal", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const { pillar } = req.query;
    const entries = pillar
      ? db.prepare("SELECT * FROM journal_entries WHERE member_id = ? AND pillar = ? ORDER BY created_at DESC").all(memberId, pillar)
      : db.prepare("SELECT * FROM journal_entries WHERE member_id = ? ORDER BY created_at DESC").all(memberId);
    res.json(entries);
  });

  // Legacy journal collection is retired. Historic entries remain available
  // through the member-authenticated read endpoint and are not deleted.
  app.post("/api/member/journal", requireMemberAuth, (_req, res) => {
    return res.status(410).json({
      ok: false,
      error: "Legacy Papa Life journaling is closed. Explore current digital courses instead.",
    });
  });

  app.delete("/api/member/journal/:id", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("DELETE FROM journal_entries WHERE id = ? AND member_id = ?").run(req.params.id, memberId);
    res.json({ ok: true });
  });

  // ── Member portal: self profile + onboarding ─────────────────────────────

  app.get("/api/member/me", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const member = db.prepare("SELECT id, first_name, last_name, email, status, enrolled_at, created_at, adult_children_count, emotional_state, primary_pillar, faith_tradition, onboarding_completed, daily_reminder, brotherhood_notifications, streak_days, last_active_date FROM members WHERE id = ?").get(memberId);
    res.json(member);
  });

  app.put("/api/member/onboarding", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const { adult_children_count, emotional_state, primary_pillar, faith_tradition, daily_reminder, brotherhood_notifications } = req.body;
    db.prepare(`UPDATE members SET adult_children_count = ?, emotional_state = ?, primary_pillar = ?, faith_tradition = ?, daily_reminder = ?, brotherhood_notifications = ?, onboarding_completed = 1 WHERE id = ?`)
      .run(adult_children_count ?? 0, emotional_state || null, primary_pillar || "Purpose", faith_tradition || null, daily_reminder ? 1 : 0, brotherhood_notifications !== false ? 1 : 0, memberId);
    res.json({ ok: true });
  });

  app.put("/api/member/preferences", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const { daily_reminder, brotherhood_notifications, primary_pillar } = req.body;
    db.prepare("UPDATE members SET daily_reminder = ?, brotherhood_notifications = ?, primary_pillar = ? WHERE id = ?")
      .run(daily_reminder ? 1 : 0, brotherhood_notifications ? 1 : 0, primary_pillar || "Purpose", memberId);
    res.json({ ok: true });
  });

  // ── Member stats ──────────────────────────────────────────────────────────

  app.get("/api/member/stats", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const completedLessons = (db.prepare("SELECT COUNT(*) as c FROM member_progress WHERE member_id = ?").get(memberId) as { c: number }).c;
    const journalEntries = (db.prepare("SELECT COUNT(*) as c FROM journal_entries WHERE member_id = ?").get(memberId) as { c: number }).c;
    const circlesJoined = (db.prepare("SELECT COUNT(*) as c FROM member_circle_memberships WHERE member_id = ?").get(memberId) as { c: number }).c;
    const eventsAttending = (db.prepare("SELECT COUNT(*) as c FROM event_rsvps WHERE member_id = ?").get(memberId) as { c: number }).c;
    const member = db.prepare("SELECT streak_days, last_active_date, primary_pillar FROM members WHERE id = ?").get(memberId) as any;
    // Update streak
    const today = new Date().toISOString().split("T")[0];
    if (member.last_active_date !== today) {
      const yesterday = new Date(Date.now() - 86400000).toISOString().split("T")[0];
      const newStreak = member.last_active_date === yesterday ? (member.streak_days || 0) + 1 : 1;
      db.prepare("UPDATE members SET streak_days = ?, last_active_date = ? WHERE id = ?").run(newStreak, today, memberId);
      member.streak_days = newStreak;
    }
    res.json({ completedLessons, journalEntries, circlesJoined, eventsAttending, streak_days: member.streak_days, primary_pillar: member.primary_pillar });
  });

  // ── Community circles ─────────────────────────────────────────────────────

  app.get("/api/member/circles", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const circles = db.prepare(`
      SELECT c.*,
        CASE WHEN m.member_id IS NOT NULL THEN 1 ELSE 0 END as is_member,
        (SELECT COUNT(*) FROM member_circle_memberships WHERE circle_id = c.id) as member_count
      FROM community_circles c
      LEFT JOIN member_circle_memberships m ON m.circle_id = c.id AND m.member_id = ?
      ORDER BY c.sort_order ASC
    `).all(memberId);
    res.json(circles);
  });

  app.post("/api/member/circles/:id/join", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("INSERT OR IGNORE INTO member_circle_memberships (member_id, circle_id) VALUES (?, ?)").run(memberId, req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/member/circles/:id/leave", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("DELETE FROM member_circle_memberships WHERE member_id = ? AND circle_id = ?").run(memberId, req.params.id);
    res.json({ ok: true });
  });

  app.get("/api/member/circles/:id/posts", requireMemberAuth, (req, res) => {
    const posts = db.prepare(`
      SELECT p.*, m.first_name, m.last_name
      FROM community_posts p
      JOIN members m ON m.id = p.member_id
      WHERE p.circle_id = ?
      ORDER BY p.created_at DESC
      LIMIT 50
    `).all(req.params.id);
    res.json(posts);
  });

  app.post("/api/member/circles/:id/posts", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const { body } = req.body;
    if (!body?.trim()) return res.status(400).json({ ok: false, error: "Post body required" });
    const result = db.prepare("INSERT INTO community_posts (member_id, circle_id, body) VALUES (?, ?, ?)").run(memberId, req.params.id, body.trim());
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.delete("/api/member/posts/:id", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("DELETE FROM community_posts WHERE id = ? AND member_id = ?").run(req.params.id, memberId);
    res.json({ ok: true });
  });

  // ── Events ────────────────────────────────────────────────────────────────

  app.get("/api/member/events", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const events = db.prepare(`
      SELECT e.*,
        CASE WHEN r.member_id IS NOT NULL THEN 1 ELSE 0 END as is_rsvped,
        (SELECT COUNT(*) FROM event_rsvps WHERE event_id = e.id) as rsvp_count
      FROM platform_events e
      LEFT JOIN event_rsvps r ON r.event_id = e.id AND r.member_id = ?
      ORDER BY e.event_date ASC
    `).all(memberId);
    res.json(events);
  });

  app.post("/api/member/events/:id/rsvp", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("INSERT OR IGNORE INTO event_rsvps (member_id, event_id) VALUES (?, ?)").run(memberId, req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/member/events/:id/rsvp", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("DELETE FROM event_rsvps WHERE member_id = ? AND event_id = ?").run(memberId, req.params.id);
    res.json({ ok: true });
  });

  // ── Resource library ──────────────────────────────────────────────────────

  app.get("/api/member/library", requireMemberAuth, (_req, res) => {
    const resources = db.prepare("SELECT * FROM resource_library ORDER BY sort_order ASC, created_at DESC").all();
    res.json(resources);
  });

  app.get("/api/member/library/:id/download", requireMemberAuth, (req, res) => {
    const resource = db.prepare("SELECT * FROM resource_library WHERE id = ?").get(req.params.id) as any;
    if (!resource) return res.status(404).json({ ok: false, error: "Resource not found" });

    const memberId = Number((req.session as any).memberId);
    const member = loadMemberById(memberId);
    const isPaidMember = member?.payment_status === "paid";
    if (!resource.is_free && !isPaidMember) {
      return res.status(402).json({ ok: false, error: "Upgrade required" });
    }

    const resourceFile = resourceLibraryFileUrls.find((item) => item.title === resource.title);
    if (!resourceFile) return res.status(404).json({ ok: false, error: "Resource file not configured" });

    const folder = resource.is_free
      ? path.join(appRoot, "dist", "public", "resources", "library")
      : path.join(appRoot, "server", "private-resources", "library");
    const filePath = path.join(folder, resourceFile.filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ ok: false, error: "Resource file missing" });
    }

    res.sendFile(filePath, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="${resourceFile.filename}"`,
      },
    });
  });

  // ── Purchased Papa Life manuscripts ───────────────────────────────────────

  app.get("/api/member/manuscripts", requireMemberPortalAccess, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const manuscripts = getMemberManuscripts(db, memberId).map((product) => ({
      code: product.code,
      title: product.canonical_name,
      module_number: product.module_number,
      download_url: `/api/member/manuscripts/${encodeURIComponent(product.code)}/download`,
    }));
    res.json(manuscripts);
  });

  app.get("/api/member/manuscripts/:code/download", requireMemberPortalAccess, (req, res) => {
    const memberId = Number((req.session as any).memberId);
    const productCode = String(req.params.code || "");
    if (!memberCanAccessManuscript(db, memberId, productCode)) {
      return res.status(403).json({ ok: false, error: "Purchase of this manuscript is required." });
    }

    const product = getCommerceProductByCode(db, productCode);
    const filename = product?.document_filename ? path.basename(product.document_filename) : "";
    if (!filename) return res.status(404).json({ ok: false, error: "Manuscript file is not configured." });

    const folder = path.join(appRoot, "server", "private-resources", "papa-life-manuscripts");
    const filePath = path.join(folder, filename);
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ ok: false, error: "Manuscript delivery copy is missing." });
    }

    res.sendFile(filePath, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  });

  // ── Daily reflections ─────────────────────────────────────────────────────

  app.get("/api/member/daily-reflection", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const today = new Date().toISOString().split("T")[0];
    // Try to find one scheduled for today first
    let reflection = db.prepare("SELECT * FROM daily_reflections WHERE scheduled_date = ?").get(today) as any;
    if (!reflection) {
      // Pick one by day of year rotation
      const dayOfYear = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0).getTime()) / 86400000);
      const all = db.prepare("SELECT * FROM daily_reflections ORDER BY id ASC").all() as any[];
      reflection = all.length ? all[dayOfYear % all.length] : null;
    }
    if (!reflection) return res.json(null);
    const completed = !!db.prepare("SELECT id FROM member_daily_reflections WHERE member_id = ? AND reflection_id = ?").get(memberId, reflection.id);
    res.json({ ...reflection, completed });
  });

  app.post("/api/member/daily-reflection/:id/complete", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    db.prepare("INSERT OR IGNORE INTO member_daily_reflections (member_id, reflection_id) VALUES (?, ?)").run(memberId, req.params.id);
    res.json({ ok: true });
  });

  // ── Strategy scan (AI-driven insights) ───────────────────────────────────

  app.get("/api/member/strategy-scan", requireMemberAuth, (req, res) => {
    const memberId = (req.session as any).memberId;
    const member = db.prepare("SELECT * FROM members WHERE id = ?").get(memberId) as any;
    const journalCount = (db.prepare("SELECT COUNT(*) as c FROM journal_entries WHERE member_id = ?").get(memberId) as { c: number }).c;
    const lessonCount = (db.prepare("SELECT COUNT(*) as c FROM member_progress WHERE member_id = ?").get(memberId) as { c: number }).c;
    const recentJournals = db.prepare("SELECT pillar, body, created_at FROM journal_entries WHERE member_id = ? ORDER BY created_at DESC LIMIT 5").all(memberId) as any[];

    const pillarCounts: Record<string, number> = { Purpose: 0, Authority: 0, Presence: 0, Alignment: 0 };
    recentJournals.forEach((j) => { if (pillarCounts[j.pillar] !== undefined) pillarCounts[j.pillar]++; });
    const weakestPillar = Object.entries(pillarCounts).sort((a, b) => a[1] - b[1])[0][0];
    const strongestPillar = Object.entries(pillarCounts).sort((a, b) => b[1] - a[1])[0][0];

    const insights = [
      { type: "strength", title: `${strongestPillar} Is Your Power Zone`, body: `Your recent journal entries show strong engagement in the ${strongestPillar} pillar. Keep building here — this is where your fatherhood confidence lives.` },
      { type: "growth", title: `${weakestPillar} Needs Your Attention`, body: `You haven't journaled much on ${weakestPillar} lately. This pillar often holds the key to your next breakthrough as a father.` },
      { type: "streak", title: journalCount >= 5 ? "Consistent Journaler" : "Build Your Journal Habit", body: journalCount >= 5 ? `With ${journalCount} journal entries, you're building serious self-awareness. Fathers who journal consistently see 3x faster growth.` : `You've written ${journalCount} journal entries so far. Aim for 3 entries per week — small steps create massive transformation.` },
      { type: "action", title: "Your Next Power Move", body: lessonCount === 0 ? "Start your first course lesson today. Knowledge + reflection = transformation." : `You've completed ${lessonCount} lessons. Your next step: apply what you've learned in a real conversation with your child this week.` },
    ];

    res.json({ insights, pillarCounts, streak_days: member.streak_days || 0, primary_pillar: member.primary_pillar || "Purpose" });
  });

  // ── Admin: events management ──────────────────────────────────────────────

  app.get("/api/admin/events", requireAuth, (_req, res) => {
    const events = db.prepare("SELECT e.*, (SELECT COUNT(*) FROM event_rsvps WHERE event_id = e.id) as rsvp_count FROM platform_events e ORDER BY e.event_date ASC").all();
    res.json(events);
  });

  app.post("/api/admin/events", requireAuth, (req, res) => {
    const { title, description, event_date, event_time, format, location, zoom_link, is_free, is_members_only, max_attendees } = req.body;
    if (!title?.trim() || !event_date?.trim()) return res.status(400).json({ ok: false, error: "Title and date required" });
    const result = db.prepare(
      "INSERT INTO platform_events (title, description, event_date, event_time, format, location, zoom_link, is_free, is_members_only, max_attendees) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    ).run(title.trim(), description?.trim() || null, event_date.trim(), event_time?.trim() || null, format || "zoom", location?.trim() || null, zoom_link?.trim() || null, is_free ? 1 : 0, is_members_only ? 1 : 0, max_attendees || null);
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.put("/api/admin/events/:id", requireAuth, (req, res) => {
    const { title, description, event_date, event_time, format, location, zoom_link, is_free, is_members_only, max_attendees } = req.body;
    db.prepare("UPDATE platform_events SET title=?, description=?, event_date=?, event_time=?, format=?, location=?, zoom_link=?, is_free=?, is_members_only=?, max_attendees=? WHERE id=?")
      .run(title, description || null, event_date, event_time || null, format || "zoom", location || null, zoom_link || null, is_free ? 1 : 0, is_members_only ? 1 : 0, max_attendees || null, req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/admin/events/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM platform_events WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // ── Admin: resource library management ───────────────────────────────────

  app.get("/api/admin/library", requireAuth, (_req, res) => {
    const items = db.prepare("SELECT * FROM resource_library ORDER BY sort_order ASC, created_at DESC").all();
    res.json(items);
  });

  app.post("/api/admin/library", requireAuth, (req, res) => {
    const { title, description, pillar, file_url, type, is_free } = req.body;
    if (!title?.trim()) return res.status(400).json({ ok: false, error: "Title required" });
    const result = db.prepare("INSERT INTO resource_library (title, description, pillar, file_url, type, is_free) VALUES (?, ?, ?, ?, ?, ?)")
      .run(title.trim(), description?.trim() || null, pillar || "General", file_url?.trim() || null, type || "pdf", is_free ? 1 : 0);
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.put("/api/admin/library/:id", requireAuth, (req, res) => {
    const { title, description, pillar, file_url, type, is_free } = req.body;
    db.prepare("UPDATE resource_library SET title=?, description=?, pillar=?, file_url=?, type=?, is_free=? WHERE id=?")
      .run(title, description || null, pillar || "General", file_url || null, type || "pdf", is_free ? 1 : 0, req.params.id);
    res.json({ ok: true });
  });

  app.delete("/api/admin/library/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM resource_library WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // ── Admin: circles management ─────────────────────────────────────────────

  app.get("/api/admin/circles", requireAuth, (_req, res) => {
    const circles = db.prepare("SELECT c.*, (SELECT COUNT(*) FROM member_circle_memberships WHERE circle_id = c.id) as member_count FROM community_circles c ORDER BY c.sort_order ASC").all();
    res.json(circles);
  });

  app.post("/api/admin/circles", requireAuth, (req, res) => {
    const { name, description, category } = req.body;
    if (!name?.trim()) return res.status(400).json({ ok: false, error: "Name required" });
    const result = db.prepare("INSERT INTO community_circles (name, description, category) VALUES (?, ?, ?)").run(name.trim(), description?.trim() || null, category || "General");
    res.json({ ok: true, id: result.lastInsertRowid });
  });

  app.delete("/api/admin/circles/:id", requireAuth, (req, res) => {
    db.prepare("DELETE FROM community_circles WHERE id = ?").run(req.params.id);
    res.json({ ok: true });
  });

  // ── GHL / Make automation (webhooks) ─────────────────────────────────────

  app.get("/api/automation/status", (_req, res) => {
    res.json(automationStatusPayload(db));
  });

  app.get("/api/automation/contract.json", (_req, res) => {
    const contractPath = path.resolve(__dirname, "..", "automation-webhook-contract.json");
    if (fs.existsSync(contractPath)) {
      res.type("application/json").send(fs.readFileSync(contractPath, "utf8"));
      return;
    }
    res.status(404).json({ error: "contract file missing" });
  });

  app.post("/api/webhooks/ghl-new-contact", async (req, res) => {
    if (!verifyAutomationAuth(req.headers.authorization)) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const input = parseGhlContactPayload(body);
      if (!input.first_name && !input.email && !input.phone) {
        return res.status(400).json({ ok: false, error: "contact name or email/phone required" });
      }
      const result = await processGhlNewContact(db, input);
      console.log(`[ghl-automation] alert ${result.alert_id} lead ${result.lead_id}`);
      res.json({ ok: true, ...result });
    } catch (err) {
      console.error("[ghl-automation] webhook error:", err);
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  /** Cloud → server: POST {"prompt":"..."} → Claude Papa Life voice in JSON response */
  app.post("/api/automation/claude-prompt", async (req, res) => {
    if (!verifyAutomationAuth(req.headers.authorization)) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
    try {
      const { prompt, context } = parseClaudePromptBody((req.body || {}) as Record<string, unknown>);
      res.json(await claudePapaComplete(prompt, context));
    } catch (err) {
      console.error("[ghl-automation] claude-prompt error:", err);
      res.status(err instanceof Error && err.message.includes("prompt") ? 400 : 500).json({
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  });

  app.post("/api/automation/forward-alert/:id", async (req, res) => {
    if (!verifyAutomationAuth(req.headers.authorization)) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
    const alertId = parseInt(String(req.params.id), 10);
    if (!Number.isInteger(alertId) || alertId <= 0) {
      return res.status(400).json({ ok: false, error: "invalid alert id" });
    }
    try {
      res.json({ ok: true, ...(await forwardAlertToCloud(db, alertId)) });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  // ── AI Boss Mobility website intake → GHL workflow ────────────────────────
  app.post("/api/integrations/ai-boss-intake", async (req, res) => {
    const expectedSecret = String(process.env.AI_BOSS_INTAKE_SECRET || "").trim();
    const suppliedSecret = String(req.headers["x-ai-boss-intake-secret"] || "").trim();
    if (!expectedSecret) {
      return res.status(503).json({ ok: false, error: "AI Boss intake bridge is not configured" });
    }
    if (suppliedSecret !== expectedSecret) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }

    try {
      const body = (req.body || {}) as Record<string, unknown>;
      const name = String(body.name || "").trim().slice(0, 160);
      const email = String(body.email || "").trim().toLowerCase().slice(0, 254);
      const organization = String(body.organization || "").trim().slice(0, 240);
      const need = String(body.need || "").trim().slice(0, 3000);
      const pathKey = String(body.path || "")
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_-]+/g, "")
        .slice(0, 60);

      if (!name || !email || !email.includes("@")) {
        return res.status(400).json({ ok: false, error: "Name and valid email are required" });
      }

      // This AI Boss-only bridge must never fall back to Papa Life's generic CRM
      // credentials. A successful intake acknowledgment must target AI Boss.
      const aiBossToken = String(process.env.AI_BOSS_GHL_INTAKE_TOKEN || "").trim();
      const aiBossLocationId = String(process.env.AI_BOSS_GHL_LOCATION_ID || "").trim();
      if (!aiBossToken || aiBossLocationId !== "qJ83IIaK5y2ZPHzLfGG1") {
        console.error("[ai-boss-intake] dedicated AI Boss CRM credentials missing or location mismatch");
        return res.status(503).json({ ok: false, error: "AI Boss CRM routing is not configured" });
      }
      const ghlCredentials = { token: aiBossToken, locationId: aiBossLocationId, source: "env" as const };

      // AI Boss-only scope classification. Customer input is untrusted; the
      // website's conservative preflight is never upgraded by the model.
      // This classification has no authorization to invoice, charge or build.
      const estimate = (body.estimate && typeof body.estimate === "object" ? body.estimate : {}) as Record<string, unknown>;
      const websiteScope = (body.qualification && typeof body.qualification === "object" ? body.qualification : {}) as Record<string, unknown>;
      const aiScope = String(estimate.offerId || "") === "service-13"
        ? await evaluateAiBossScope({
            preflightStatus: String(websiteScope.status || "clarification_required"),
            need,
            apiKey: process.env.OPENAI_API_KEY,
            model: String(process.env.AI_BOSS_SCOPE_MODEL || "gpt-4o-mini"),
          })
        : null;

      const [firstName, ...lastNameParts] = name.split(/\s+/).filter(Boolean);
      const tags = [
        "aiboss-website-inquiry",
        "aiboss-inquiry-demo",
        aiScope ? `aiboss-scope-${aiScope.status.replace(/_/g,"-")}` : "",
        pathKey ? `aiboss-path-${pathKey}` : "",
      ].filter(Boolean);

      const sourceParts = [
        "AI Boss Mobility Website",
        pathKey ? `Path: ${pathKey}` : "",
        aiScope ? `Scope: ${aiScope.status} (${aiScope.origin})` : "",
        organization ? `Org: ${organization}` : "",
        need ? `Need: ${need.slice(0, 180)}` : "",
      ].filter(Boolean);

      const upsert = await ghlUpsertContactWithTags(
        {
          firstName: firstName || name,
          lastName: lastNameParts.join(" ") || undefined,
          email,
          source: sourceParts.join(" | "),
          tags,
        },
        ghlCredentials
      );
      if (!upsert.ok) {
        return res.status(502).json({ ok: false, error: upsert.error });
      }

      const contactId = String((upsert.data as Record<string, unknown>).contact_id || "").trim();
      if (!contactId) {
        return res.status(502).json({ ok: false, error: "GoHighLevel returned no contact id" });
      }

      // The tag-based workflow remains intact. For written estimates, also ensure a
      // visible pipeline opportunity exists; never send a document or request payment here.
      const isEstimateRequest = pathKey === "written_estimate_request";
      const estimateNote = isEstimateRequest
        ? await recordAiBossEstimateIntakeNote({
            contactId, name, email, organization, need,
            submittedAt: String(body.submitted_at || "").trim().slice(0, 36),
          }, ghlCredentials)
        : null;
      const estimateOpportunity = isEstimateRequest
        ? await ghlEnsureAiBossEstimateOpportunity({ contactId, contactName: name }, ghlCredentials)
        : null;
      if (isEstimateRequest && (!estimateNote?.ok || !estimateOpportunity?.ok)) {
        console.error("[ai-boss-intake] complete estimate intake not confirmed", {
          noteSaved: estimateNote?.ok === true,
          opportunityCreated: estimateOpportunity?.ok === true,
          noteError: estimateNote && !estimateNote.ok ? estimateNote.error : undefined,
          opportunityError: estimateOpportunity && !estimateOpportunity.ok ? estimateOpportunity.error : undefined,
        });
        return res.status(502).json({ ok: false, error: "CRM estimate preparation not confirmed" });
      }
      console.info(`[ai-boss-intake] tagged contact ${contactId} for the AI Boss Inquiry workflow`);
      return res.json({
        ok: true,
        contact_id: contactId,
        trigger_tag: "aiboss-inquiry-demo",
        scope_classification: aiScope ? { status: aiScope.status, origin: aiScope.origin, reason: aiScope.reason, questions: aiScope.questions } : null,
        queued: true,
        estimate_pipeline_confirmed: estimateOpportunity?.ok === true,
        estimate_note_saved: estimateNote?.ok === true,
      });
    } catch (err) {
      console.error("[ai-boss-intake] bridge error:", err);
      return res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : "Unable to route AI Boss inquiry",
      });
    }
  });

  // ── Papa Life homepage funnel intake (public) ─────────────────────────────

  app.post("/api/papa-intake", (req, res) => {
    try {
      const { first_name, email, issue_key } = req.body as {
        first_name?: string;
        email?: string;
        issue_key?: string;
      };
      const fn = typeof first_name === "string" ? first_name.trim() : "";
      const em = typeof email === "string" ? email.trim().toLowerCase() : "";
      const key = typeof issue_key === "string" ? issue_key.trim() : "";
      if (!fn || !em) {
        return res.status(400).json({ ok: false, error: "First name and email are required" });
      }
      if (!isPapaFunnelIssueTag(key)) {
        return res.status(400).json({ ok: false, error: "Choose the option that best describes where things stand" });
      }
      const situation = PAPA_FUNNEL_ISSUE_LABELS[key as keyof typeof PAPA_FUNNEL_ISSUE_LABELS];
      const answersJson = JSON.stringify({
        funnel: "papa_homepage",
        issue_key: key,
        issue_label: situation,
      });
      const result = db
        .prepare(
          `INSERT INTO intake_submissions (first_name, email, phone, situation, routed_pillar, disconnected_pillar, vision, answers_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(fn, em, null, situation, key, null, null, answersJson);

      const existing = db.prepare("SELECT id FROM conversion_pipeline WHERE email = ?").get(em) as { id: number } | undefined;
      if (existing) {
        db.prepare(
          "UPDATE conversion_pipeline SET intake_completed = 1, stage = CASE WHEN stage = 'discovery' THEN 'engagement' ELSE stage END, first_name = COALESCE(?, first_name), updated_at = datetime('now') WHERE id = ?"
        ).run(fn, existing.id);
      } else {
        db.prepare("INSERT INTO conversion_pipeline (email, first_name, stage, intake_completed) VALUES (?, ?, 'engagement', 1)").run(
          em,
          fn
        );
      }

      const intakeId = Number(result.lastInsertRowid);
      try {
        syncIntakeSubmissionToCrmLead(db, {
          intakeId,
          first_name: fn,
          email: em,
          phone: null,
          situation,
          routed_pillar: key,
          disconnected_pillar: null,
          vision: null,
          source: "web",
          invited_by: "papa_funnel_intake",
        });
      } catch (crmErr) {
        console.error("[crm] papa funnel sync failed:", crmErr);
      }

      res.json({ ok: true, id: intakeId, issue_key: key });
    } catch (err) {
      console.error("Papa intake error:", err);
      res.status(500).json({ ok: false, error: "Failed to save" });
    }
  });

  app.post("/api/papa-lead", async (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const answers =
        body.answers && typeof body.answers === "object" && !Array.isArray(body.answers)
          ? (body.answers as Record<string, unknown>)
          : body;

      const schemaRows = db
        .prepare(
          `SELECT question_key, label, required
           FROM form_questions
           WHERE form_key = 'papa_lead' AND active = 1
           ORDER BY sort_order ASC, id ASC`
        )
        .all() as { question_key: string; label: string; required: number }[];

      if (schemaRows.length === 0) {
        return res.status(503).json({ ok: false, error: "Assessment form is not configured" });
      }

      const get = (key: string): string => {
        const v = answers[key];
        return typeof v === "string" ? v.trim() : v != null ? String(v).trim() : "";
      };

      for (const q of schemaRows) {
        if (q.required && !get(q.question_key)) {
          return res.status(400).json({ ok: false, error: `${q.label} is required` });
        }
      }

      const first_name = get("first_name");
      const email = get("email").toLowerCase();
      const phone = get("phone") || null;
      const age_range = get("age_range") || null;
      const child_type = get("child_type") || null;
      const relationship_status = get("relationship_status") || null;

      if (!first_name || !email) {
        return res.status(400).json({ ok: false, error: "First name and email are required" });
      }

      const situationParts = [
        relationship_status ? `Relationship: ${relationship_status}` : null,
        child_type ? `About: ${child_type}` : null,
        age_range ? `Age range: ${age_range}` : null,
      ].filter(Boolean);
      const situation = situationParts.join(" · ") || "Relationship assessment lead";

      const answersJson = JSON.stringify({
        funnel: "relationship_assessment",
        form_key: "papa_lead",
        ...Object.fromEntries(schemaRows.map((q) => [q.question_key, get(q.question_key) || null])),
      });

      const result = db
        .prepare(
          `INSERT INTO intake_submissions (first_name, email, phone, situation, routed_pillar, disconnected_pillar, vision, answers_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          first_name,
          email,
          phone,
          situation,
          relationship_status || "assessment",
          child_type,
          age_range,
          answersJson
        );

      const existing = db.prepare("SELECT id FROM conversion_pipeline WHERE email = ?").get(email) as
        | { id: number }
        | undefined;
      if (existing) {
        db.prepare(
          "UPDATE conversion_pipeline SET intake_completed = 1, stage = CASE WHEN stage = 'discovery' THEN 'engagement' ELSE stage END, first_name = COALESCE(?, first_name), updated_at = datetime('now') WHERE id = ?"
        ).run(first_name, existing.id);
      } else {
        db.prepare("INSERT INTO conversion_pipeline (email, first_name, stage, intake_completed) VALUES (?, ?, 'engagement', 1)").run(
          email,
          first_name
        );
      }

      const intakeId = Number(result.lastInsertRowid);
      try {
        syncIntakeSubmissionToCrmLead(db, {
          intakeId,
          first_name,
          email,
          phone,
          situation,
          routed_pillar: relationship_status || "assessment",
          disconnected_pillar: child_type,
          vision: age_range,
          source: "web",
          invited_by: "papa_lead_assessment",
        });
      } catch (crmErr) {
        console.error("[crm] papa_lead sync failed:", crmErr);
      }

      try {
        const ghlCredentials = resolveGhlCredentials(db);
        if (ghlCredentials) {
          const [contactFirstName, ...contactLastNameParts] = first_name.split(/\s+/);
          const tagValue = (value: string) =>
            value
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_+|_+$/g, "");
          const result = await ghlUpsertContactWithTags(
            {
              firstName: contactFirstName || first_name,
              lastName: contactLastNameParts.join(" ") || undefined,
              email,
              phone,
              source: "papalifecoach.com relationship assessment",
              tags: [
                "papa_lead_assessment",
                "relationship_assessment",
                relationship_status ? `relationship_${tagValue(relationship_status)}` : "",
                child_type ? `child_${tagValue(child_type)}` : "",
              ],
            },
            ghlCredentials
          );
          if (!result.ok) {
            console.error("[ghl] papa_lead tag sync failed:", result.error);
          }
        } else {
          console.warn("[ghl] papa_lead tag sync skipped: no GHL credentials configured");
        }
      } catch (ghlErr) {
        console.error("[ghl] papa_lead tag sync failed:", ghlErr);
      }

      res.json({ ok: true, id: intakeId });
    } catch (err) {
      console.error("Papa lead error:", err);
      res.status(500).json({ ok: false, error: "Failed to save assessment" });
    }
  });

  // ── Papa Life AI Experience (public, provider-ready) ─────────────────────

  app.get(["/api/papa-ai/status", "/api/ai/status"], (_req, res) => {
    res.json(getPapaAiStatus());
  });

  app.get(["/api/papa-ai/assessment/questions", "/api/ai/assessment/questions"], (_req, res) => {
    res.json({
      ok: true,
      questions: papaAssessmentQuestions.map(([id, label, pillar]) => ({ id, label, pillar })),
    });
  });

  app.get(["/api/papa-ai/resources", "/api/ai/resources"], (req, res) => {
    const query = cleanPublicText(req.query.q, 240);
    const resources = findPapaResources(query || "papa life fatherhood", 8);
    res.json({ ok: true, resources });
  });

  app.get(["/api/papa-ai/voice/signed-url", "/api/ai/voice/signed-url"], async (req, res) => {
    if (!ELEVENLABS_API_KEY) {
      return res.status(503).json({
        ok: false,
        error: "Voice coach is not configured yet.",
      });
    }

    try {
      const voiceConfig = await assertElevenLabsVoiceConfig("signed-url");
      const url = new URL("https://api.elevenlabs.io/v1/convai/conversation/get-signed-url");
      url.searchParams.set("agent_id", ELEVENLABS_AGENT_ID);
      const response = await fetch(url, {
        method: "GET",
        headers: {
          "xi-api-key": ELEVENLABS_API_KEY,
        },
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok || typeof data?.signed_url !== "string") {
        console.error("[elevenlabs] signed URL failed", {
          status: response.status,
          message: data?.detail?.message || data?.detail || response.statusText,
        });
        return res.status(502).json({
          ok: false,
          error: "Voice coach could not start right now.",
        });
      }

      const upstreamSignedUrl = new URL(data.signed_url);
      const conversationSignature = upstreamSignedUrl.searchParams.get("conversation_signature");
      if (!conversationSignature) {
        throw new Error("ElevenLabs signed URL is missing conversation_signature.");
      }
      const widgetConfig = await getElevenLabsWidgetConfig(conversationSignature);
      widgetConfig.file_input_config = { enabled: false, max_files_per_conversation: 0 };

      res.json({
        ok: true,
        signed_url: publicVoiceWebSocketUrl(req, data.signed_url),
        agent_id: ELEVENLABS_AGENT_ID,
        widget_config: widgetConfig,
        tts: voiceConfig,
      });
    } catch (error) {
      console.error("[elevenlabs] signed URL error", error);
      res.status(502).json({
        ok: false,
        error: error instanceof Error ? error.message : "Voice coach could not start right now.",
      });
    }
  });

  app.post(["/api/papa-ai/chat", "/api/ai/chat"], async (req, res) => {
    try {
      const mode = cleanPublicText(req.body?.mode, 40) || "coach";
      const message = cleanPublicText(req.body?.message, 4000);
      const history = Array.isArray(req.body?.history) ? req.body.history.slice(-10) : [];
      const lead = normalizePapaAiLead(req.body?.lead);
      const source = cleanPublicText(req.body?.source, 120);
      const interactionMode = source === "Papa Life Action Coach" ? "action_coach_chat" : mode;
      const sourcePage = cleanPublicText(req.body?.source_page || req.body?.sourcePage || req.get("referer"), 500);

      if (!message) {
        return res.status(400).json({ ok: false, error: "Message is required" });
      }

      const result = await buildPapaAiReply({ message, mode: mode as any, history });
      savePapaAiInteraction({
        session_id: req.sessionID || "public",
        mode: interactionMode,
        first_name: lead.first_name,
        email: lead.email,
        phone: lead.phone,
        source_page: sourcePage,
        user_message: message,
        assistant_reply: result.reply,
        conversation_summary: buildConversationSummary(message, result.reply),
        provider: result.provider,
        resources: result.resources,
      });

      if (lead.email) {
        db.prepare(
          `INSERT INTO conversion_pipeline (email, first_name, stage, content_interactions)
           VALUES (?, ?, 'engagement', 1)
           ON CONFLICT(email) DO UPDATE SET
             first_name = COALESCE(excluded.first_name, conversion_pipeline.first_name),
             content_interactions = content_interactions + 1,
             updated_at = datetime('now')`
        ).run(lead.email, lead.first_name || null);
      }

      res.json({
        ok: true,
        ...result,
        live_ai_enabled: result.provider !== "local",
        privacy_disclaimer:
          "Papa Life stores submitted contact details and conversation context only when you provide them for follow-up.",
        cta: "Start the Papa Life Assessment",
      });
    } catch (err) {
      console.error("[papa-ai] chat failed:", err);
      res.status(500).json({ ok: false, error: "Papa Life AI Coach could not respond right now" });
    }
  });

  app.post(["/api/papa-ai/assessment", "/api/ai/assessment"], async (req, res) => {
    try {
      const lead = normalizePapaAiLead(req.body?.lead);
      const sourcePage = cleanPublicText(req.body?.source_page || req.body?.sourcePage || req.get("referer"), 500);
      const rawAnswers = Array.isArray(req.body?.answers) ? req.body.answers : [];
      const answers = rawAnswers.map((answer: Record<string, unknown>) => ({
        id: cleanPublicText(answer?.id, 80),
        label: cleanPublicText(answer?.label, 240),
        pillar: cleanPublicText(answer?.pillar, 80) as any,
        score: Number(answer?.score),
      }));
      if (answers.length < 10) {
        return res.status(400).json({ ok: false, error: "Please answer the assessment questions first" });
      }

      const report = buildAssessmentReport(answers);
      savePapaAiInteraction({
        session_id: req.sessionID || "public",
        mode: "assessment",
        first_name: lead.first_name,
        email: lead.email,
        phone: lead.phone,
        source_page: sourcePage,
        user_message: "AI Fatherhood Assessment submitted",
        assistant_reply: report.report,
        conversation_summary: report.summary,
        provider: "local",
        assessment_result: report,
        report,
        resources: report.resources,
      });

      if (lead.first_name || lead.email || lead.phone) {
        const situation = `AI Fatherhood Assessment focus: ${report.focus_pillar}`;
        const result = db
          .prepare(
            `INSERT INTO intake_submissions (first_name, email, phone, situation, routed_pillar, disconnected_pillar, vision, answers_json)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            lead.first_name || "Papa Life Visitor",
            lead.email || null,
            lead.phone || null,
            situation,
            report.focus_pillar,
            report.strength_pillar,
            "Requested Papa Life AI assessment report",
            JSON.stringify({ source: "papa_ai_assessment", answers, report })
          );

        if (lead.email) {
          db.prepare(
            `INSERT INTO conversion_pipeline (email, first_name, stage, intake_completed)
             VALUES (?, ?, 'engagement', 1)
             ON CONFLICT(email) DO UPDATE SET
               first_name = COALESCE(excluded.first_name, conversion_pipeline.first_name),
               intake_completed = 1,
               stage = CASE WHEN stage = 'discovery' THEN 'engagement' ELSE stage END,
               updated_at = datetime('now')`
          ).run(lead.email, lead.first_name || null);
        }

        try {
          syncIntakeSubmissionToCrmLead(db, {
            intakeId: Number(result.lastInsertRowid),
            first_name: lead.first_name || "Papa Life Visitor",
            email: lead.email || null,
            phone: lead.phone || null,
            situation,
            routed_pillar: report.focus_pillar,
            disconnected_pillar: report.strength_pillar,
            vision: "Requested Papa Life AI assessment report",
            source: "web",
            invited_by: "papa_ai_assessment",
          });
        } catch (crmErr) {
          console.error("[crm] papa_ai assessment sync failed:", crmErr);
        }

        if (lead.email) {
          await syncPapaAiContactToGhl({
            first_name: lead.first_name || "Papa Life Visitor",
            email: lead.email,
            phone: lead.phone || null,
            source: "papalifecoach.com Papa Life AI assessment",
            tags: [
              "papa_lead_assessment",
              "papa_ai_assessment",
              `focus_${report.focus_pillar}`,
              `strength_${report.strength_pillar}`,
            ],
          });
        }

        await sendAdminNotification({
          event_type: "papa_ai_assessment",
          subject: `Papa Life AI assessment: ${lead.first_name || "Papa Life Visitor"}`,
          summary: [
            "A Papa Life AI assessment was submitted.",
            "",
            `Name: ${lead.first_name || "Papa Life Visitor"}`,
            lead.email ? `Email: ${lead.email}` : null,
            lead.phone ? `Phone: ${lead.phone}` : null,
            `Focus pillar: ${report.focus_pillar}`,
            `Strength pillar: ${report.strength_pillar}`,
            sourcePage ? `Source page: ${sourcePage}` : null,
            "",
            report.summary,
          ]
            .filter(Boolean)
            .join("\n"),
          payload: {
            lead,
            source_page: sourcePage,
            focus_pillar: report.focus_pillar,
            strength_pillar: report.strength_pillar,
            intake_id: Number(result.lastInsertRowid),
          },
        });
      }

      res.json({
        ok: true,
        report,
        cta: report.focus_pillar === "Presence" ? "Join the next Tuesday Papa Life Live Show" : "Become a Papa Life Member",
      });
    } catch (err) {
      console.error("[papa-ai] assessment failed:", err);
      res.status(500).json({ ok: false, error: "Failed to generate assessment report" });
    }
  });

  app.post(["/api/papa-ai/cta", "/api/ai/cta"], (req, res) => {
    try {
      const cta = cleanPublicText(req.body?.cta, 160);
      const interest = cleanPublicText(req.body?.interest, 120) || "General Guidance";
      const sourcePage = cleanPublicText(req.body?.source_page || req.body?.sourcePage || req.get("referer"), 500);
      const conversationSummary = cleanPublicText(req.body?.conversation_summary || req.body?.conversationSummary, 1000);
      const lead = normalizePapaAiLead(req.body?.lead);
      if (!cta) return res.status(400).json({ ok: false, error: "CTA is required" });
      savePapaAiInteraction({
        session_id: req.sessionID || "public",
        mode: "action_coach_cta",
        first_name: lead.first_name,
        email: lead.email,
        phone: lead.phone,
        source_page: sourcePage,
        user_message: `CTA selected: ${cta}`,
        conversation_summary: `Interest: ${interest}${conversationSummary ? ` | ${conversationSummary}` : ""}`,
        provider: "local",
      });
      res.json({ ok: true });
    } catch (err) {
      console.error("[papa-ai] CTA tracking failed:", err);
      res.status(500).json({ ok: false, error: "Failed to record CTA" });
    }
  });

  app.post(["/api/papa-ai/lead", "/api/ai/leads"], async (req, res) => {
    try {
      const lead = normalizePapaAiLead(req.body);
      const offer = cleanPublicText(req.body?.offer, 120) || "Papa Life AI Coach";
      const sourcePage = cleanPublicText(req.body?.source_page || req.body?.sourcePage || req.get("referer"), 500);
      const conversationSummary = cleanPublicText(req.body?.conversation_summary || req.body?.conversationSummary, 1000);
      const assessmentResult = req.body?.assessment_result || req.body?.assessmentResult || null;
      const interest = cleanPublicText(req.body?.interest, 120) || "General Guidance";
      const ctaSelected = cleanPublicText(req.body?.cta_selected || req.body?.ctaSelected, 160);
      const source = cleanPublicText(req.body?.source, 120) || "Papa Life AI Coach";
      const actionCoachLead = source === "Papa Life Action Coach";
      const followUpStatus = ["Private Conversation", "Courses"].includes(interest)
        ? "priority_follow_up"
        : "standard_follow_up";
      if (actionCoachLead && !Boolean(req.body?.consent?.marketing)) {
        return res.status(400).json({ ok: false, error: "Follow-up consent is required" });
      }
      if (!lead.first_name || !lead.email) {
        return res.status(400).json({ ok: false, error: "First name and email are required" });
      }
      if (!isValidEmail(lead.email)) {
        return res.status(400).json({ ok: false, error: "A valid email is required" });
      }
      if (actionCoachLead) {
        const duplicate = db
          .prepare(
            `SELECT id FROM papa_ai_interactions
             WHERE mode = 'lead' AND email = ?
               AND conversation_summary LIKE 'Action Coach |%'
               AND created_at >= datetime('now', '-24 hours')
             LIMIT 1`
          )
          .get(lead.email) as { id: number } | undefined;
        if (duplicate) return res.json({ ok: true, id: duplicate.id, duplicate: true });
      }
      const result = db
        .prepare(
          `INSERT INTO intake_submissions (first_name, email, phone, situation, routed_pillar, disconnected_pillar, vision, answers_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          lead.first_name,
          lead.email,
          lead.phone || null,
          `Lead requested: ${offer}`,
          actionCoachLead ? "Action Coach" : "AI Coach",
          null,
          `${interest} follow-up requested (${followUpStatus})`,
          JSON.stringify({
            source: actionCoachLead ? "papa_life_action_coach" : "papa_ai_lead",
            source_label: source,
            source_page: sourcePage,
            offer,
            interest,
            cta_selected: ctaSelected || null,
            conversation_summary: conversationSummary,
            follow_up_status: followUpStatus,
            consent_marketing: Boolean(req.body?.consent?.marketing),
            consent_captured_at: cleanPublicText(req.body?.consent?.captured_at, 80) || null,
            assessment_result: assessmentResult,
            submitted_at: new Date().toISOString(),
          })
        );

      db.prepare(
        `INSERT INTO conversion_pipeline (email, first_name, stage, intake_completed)
         VALUES (?, ?, 'engagement', 1)
         ON CONFLICT(email) DO UPDATE SET
           first_name = COALESCE(excluded.first_name, conversion_pipeline.first_name),
           intake_completed = 1,
           updated_at = datetime('now')`
      ).run(lead.email, lead.first_name);

      const intakeId = Number(result.lastInsertRowid);
      try {
        const crmLead = syncIntakeSubmissionToCrmLead(db, {
          intakeId,
          first_name: lead.first_name,
          email: lead.email,
          phone: lead.phone || null,
          situation: `Lead requested: ${offer}`,
          routed_pillar: actionCoachLead ? "Action Coach" : "AI Coach",
          disconnected_pillar: null,
          vision: `${interest} follow-up requested (${followUpStatus})`,
          source: "web",
          invited_by: actionCoachLead ? "papa_life_action_coach" : "papa_ai_lead",
          consent_marketing: actionCoachLead && Boolean(req.body?.consent?.marketing),
        });
        if (actionCoachLead) {
          const tags = [
            "papa_life_action_coach_lead",
            `action_coach_interest_${ghlTagSlug(interest)}`,
            `action_coach_${followUpStatus}`,
          ];
          for (const tag of tags) {
            db.prepare("INSERT OR IGNORE INTO lead_tags (lead_id, tag_slug) VALUES (?, ?)").run(crmLead.lead_id, tag);
          }
        }
      } catch (crmErr) {
        console.error("[crm] Papa AI lead sync failed:", crmErr);
      }

      savePapaAiInteraction({
        session_id: req.sessionID || "public",
        mode: "lead",
        first_name: lead.first_name,
        email: lead.email,
        phone: lead.phone,
        source_page: sourcePage,
        user_message: `Lead requested: ${offer}`,
        conversation_summary: actionCoachLead
          ? `Action Coach | Interest: ${interest} | Follow-up: ${followUpStatus}${conversationSummary ? ` | ${conversationSummary}` : ""}`
          : conversationSummary,
        provider: "local",
        assessment_result: assessmentResult,
      });

      await syncPapaAiContactToGhl({
        first_name: lead.first_name,
        email: lead.email,
        phone: lead.phone || null,
        source: actionCoachLead ? "papalifecoach.com Papa Life Action Coach" : "papalifecoach.com Papa Life AI lead",
        tags: actionCoachLead
          ? [
              "Papa Life Action Coach Lead",
              `Action Coach Interest ${interest}`,
              `Action Coach ${followUpStatus}`,
              ctaSelected ? `Action Coach CTA ${ctaSelected}` : "",
            ]
          : ["papa_ai_lead", "papa_life_ai", offer ? `offer_${offer}` : ""],
      });

      await sendAdminNotification({
        event_type: actionCoachLead ? "papa_life_action_coach_lead" : "papa_ai_lead",
        subject: `${actionCoachLead ? "Papa Life Action Coach" : "Papa Life AI"} lead: ${lead.first_name}`,
        summary: [
          `A visitor requested a ${actionCoachLead ? "Papa Life Action Coach" : "Papa Life AI"} follow-up.`,
          "",
          `Name: ${lead.first_name}`,
          `Email: ${lead.email}`,
          lead.phone ? `Phone: ${lead.phone}` : null,
          `Offer: ${offer}`,
          `Interest: ${interest}`,
          ctaSelected ? `CTA selected: ${ctaSelected}` : null,
          `Follow-up status: ${followUpStatus}`,
          sourcePage ? `Source page: ${sourcePage}` : null,
          conversationSummary ? `Conversation: ${conversationSummary}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
        payload: {
          lead,
          offer,
          interest,
          cta_selected: ctaSelected || null,
          source: actionCoachLead ? "Papa Life Action Coach" : "Papa Life AI Coach",
          follow_up_status: followUpStatus,
          source_page: sourcePage,
          conversation_summary: conversationSummary,
          intake_id: intakeId,
        },
      });

      res.json({ ok: true, id: intakeId, follow_up_status: followUpStatus });
    } catch (err) {
      console.error("[papa-ai] lead failed:", err);
      res.status(500).json({ ok: false, error: "Failed to save lead" });
    }
  });

  app.get("/api/admin/papa-ai/action-coach-summary", requireAuth, (req, res) => {
    const requestedDate = typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
      ? req.query.date
      : null;
    const rows = db
      .prepare(
        `SELECT session_id, mode, first_name, email, user_message, conversation_summary, created_at
         FROM papa_ai_interactions
         WHERE mode IN ('action_coach_chat', 'action_coach_cta', 'lead')
           AND created_at >= COALESCE(?, date('now'))
         ORDER BY created_at DESC`
      )
      .all(requestedDate) as Array<{
        session_id: string;
        mode: string;
        first_name: string | null;
        email: string | null;
        user_message: string | null;
        conversation_summary: string | null;
        created_at: string;
      }>;
    const actionCoachLead = (row: (typeof rows)[number]) =>
      row.mode === "lead" && (row.conversation_summary || "").includes("Action Coach");
    const ctaRows = rows.filter((row) => row.mode === "action_coach_cta");
    const ctaLabel = (row: (typeof rows)[number]) => (row.user_message || "").replace(/^CTA selected:\s*/, "");
    const ctaCount = (label: string) => ctaRows.filter((row) => ctaLabel(row) === label).length;
    const leadRows = rows.filter(actionCoachLead);
    const conversationRows = rows.filter((row) => row.mode === "action_coach_chat");
    const priorityLeads = leadRows.filter((row) => (row.conversation_summary || "").includes("priority_follow_up"));
    const importantQuestions = conversationRows
      .map((row) => row.user_message?.trim())
      .filter((value): value is string => Boolean(value))
      .slice(0, 5);
    res.json({
      ok: true,
      report_date: requestedDate || new Date().toISOString().slice(0, 10),
      summary: {
        conversations: new Set(conversationRows.map((row) => row.session_id)).size,
        captured_leads: leadRows.length,
        cta_clicks: {
          reconnection_assessment: ctaCount("Take the Free Reconnection Assessment"),
          private_conversation: ctaCount("Book a Private Conversation"),
          tuesday_live: ctaCount("Join Tuesday Live"),
          membership: ctaCount("Explore Papa Life Membership"),
        },
        assessments_started: ctaCount("Take the Free Reconnection Assessment"),
        booking_interest: ctaCount("Book a Private Conversation"),
        tuesday_live_interest: ctaCount("Join Tuesday Live"),
        membership_interest: ctaCount("Explore Papa Life Membership"),
        important_questions: importantQuestions,
        leads_requiring_personal_follow_up: priorityLeads.map((row) => ({
          first_name: row.first_name,
          email: row.email,
          created_at: row.created_at,
        })),
        recommended_conversion_improvement:
          leadRows.length === 0 ? "Review whether the consent-based follow-up invitation is clear and visible after the first response." : "Review the most selected CTA and strengthen its destination page's first visible next step.",
      },
    });
  });

  app.get("/api/admin/papa-ai/interactions", requireAuth, (_req, res) => {
    const interactions = db
      .prepare(
        `SELECT id, session_id, mode, first_name, email, phone, user_message, assistant_reply,
                source_page, conversation_summary, provider, assessment_result_json, report_json,
                recommended_resources_json, created_at
         FROM papa_ai_interactions
         ORDER BY created_at DESC
         LIMIT 200`
      )
      .all();
    res.json({ ok: true, interactions });
  });

  // ── Strategist intake (public) ────────────────────────────────────────────

  app.post("/api/intake", (req, res) => {
    try {
      const body = req.body as Record<string, unknown>;
      const schemaRows = db
        .prepare(
          `SELECT question_key, label, input_type, required
           FROM form_questions
           WHERE form_key = 'intake_submission' AND active = 1
           ORDER BY sort_order ASC`
        )
        .all() as Array<{ question_key: string; label: string; input_type: string; required: number }>;

      const answers: Record<string, string> = {};
      if (body.answers && typeof body.answers === "object" && body.answers !== null) {
        for (const [k, v] of Object.entries(body.answers as Record<string, unknown>)) {
          answers[k] = v == null ? "" : String(v).trim();
        }
      } else {
        const keys = ["first_name", "email", "phone", "situation", "routed_pillar", "disconnected_pillar", "vision"] as const;
        for (const k of keys) {
          const v = body[k];
          if (v != null) answers[k] = String(v).trim();
        }
      }

      for (const q of schemaRows) {
        if (Number(q.required) !== 1) continue;
        if (!answers[q.question_key]) {
          return res.status(400).json({ ok: false, error: `Required: ${q.label}` });
        }
      }

      const get = (k: string) => answers[k] ?? "";
      let first_name = get("first_name").trim();
      let email = get("email").trim().toLowerCase();
      let phone = get("phone").trim();
      let situation = get("situation").trim();
      if (!situation) {
        const ta = schemaRows.find((q) => q.input_type === "textarea" && q.question_key !== "vision");
        if (ta) situation = get(ta.question_key).trim();
      }
      if (!situation) {
        const parts: string[] = [];
        for (const q of schemaRows) {
          if (q.question_key === "first_name" || q.question_key === "email" || q.question_key === "phone") continue;
          const v = get(q.question_key);
          if (v) parts.push(`${q.label}: ${v}`);
        }
        situation = parts.join(" — ") || "—";
      }
      const routed_pillar = get("routed_pillar").trim() || "General";
      const disconnected_pillar = get("disconnected_pillar").trim() || null;
      const vision = get("vision").trim() || null;

      if (!first_name || !situation || !routed_pillar) {
        return res.status(400).json({ ok: false, error: "Name, situation, and primary pillar are required" });
      }
      if (!email && !phone) {
        return res.status(400).json({ ok: false, error: "Please provide at least one contact method: email or phone" });
      }

      const answersJson = JSON.stringify(answers);
      const result = db
        .prepare(
          `INSERT INTO intake_submissions (first_name, email, phone, situation, routed_pillar, disconnected_pillar, vision, answers_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(first_name, email || null, phone || null, situation, routed_pillar, disconnected_pillar, vision, answersJson);

      if (email) {
        const existing = db.prepare("SELECT id FROM conversion_pipeline WHERE email = ?").get(email) as { id: number } | undefined;
        if (existing) {
          db.prepare(
            "UPDATE conversion_pipeline SET intake_completed = 1, stage = CASE WHEN stage = 'discovery' THEN 'engagement' ELSE stage END, first_name = COALESCE(?, first_name), updated_at = datetime('now') WHERE id = ?"
          ).run(first_name, existing.id);
        } else {
          db.prepare("INSERT INTO conversion_pipeline (email, first_name, stage, intake_completed) VALUES (?, ?, 'engagement', 1)").run(
            email,
            first_name
          );
        }
      }

      const intakeId = Number(result.lastInsertRowid);
      try {
        syncIntakeSubmissionToCrmLead(db, {
          intakeId,
          first_name,
          email: email || null,
          phone: phone || null,
          situation,
          routed_pillar,
          disconnected_pillar,
          vision,
          source: "web",
        });
      } catch (crmErr) {
        console.error("[crm] sync intake to lead failed:", crmErr);
      }

      res.json({ ok: true, id: result.lastInsertRowid, pillar: routed_pillar });
    } catch (err) {
      console.error("Intake error:", err);
      res.status(500).json({ ok: false, error: "Failed to save intake" });
    }
  });

  // ── Engagement tracking (public) ──────────────────────────────────────────

  app.post("/api/engagement", (req, res) => {
    try {
      const { email, event_type, event_detail } = req.body;
      if (!email?.trim() || !event_type?.trim()) {
        return res.status(400).json({ ok: false, error: "Email and event_type required" });
      }
      db.prepare("INSERT INTO engagement_log (email, event_type, event_detail) VALUES (?, ?, ?)")
        .run(email.trim().toLowerCase(), event_type.trim(), event_detail?.trim() || null);

      // Update pipeline counters
      const pipeline = db.prepare("SELECT id, content_interactions, community_posts, event_rsvps FROM conversion_pipeline WHERE email = ?").get(email.trim().toLowerCase()) as any;
      if (pipeline) {
        if (event_type === "content_view" || event_type === "content_click") {
          db.prepare("UPDATE conversion_pipeline SET content_interactions = content_interactions + 1, updated_at = datetime('now') WHERE id = ?").run(pipeline.id);
        } else if (event_type === "community_post") {
          db.prepare("UPDATE conversion_pipeline SET community_posts = community_posts + 1, stage = CASE WHEN intake_completed = 1 THEN 'community' ELSE stage END, updated_at = datetime('now') WHERE id = ?").run(pipeline.id);
        } else if (event_type === "event_rsvp") {
          db.prepare("UPDATE conversion_pipeline SET event_rsvps = event_rsvps + 1, stage = CASE WHEN intake_completed = 1 THEN 'community' ELSE stage END, updated_at = datetime('now') WHERE id = ?").run(pipeline.id);
        }
        // Check closer eligibility: 3+ content interactions + intake completed + 1+ community post or RSVP
        const updated = db.prepare("SELECT * FROM conversion_pipeline WHERE id = ?").get(pipeline.id) as any;
        if (updated.intake_completed && updated.content_interactions >= 3 && (updated.community_posts >= 1 || updated.event_rsvps >= 1) && !updated.closer_eligible) {
          db.prepare("UPDATE conversion_pipeline SET closer_eligible = 1, stage = 'conversion', updated_at = datetime('now') WHERE id = ?").run(pipeline.id);
        }
      } else {
        // Create pipeline entry on first engagement
        db.prepare("INSERT INTO conversion_pipeline (email, stage, content_interactions) VALUES (?, 'discovery', CASE WHEN ? IN ('content_view', 'content_click') THEN 1 ELSE 0 END)")
          .run(email.trim().toLowerCase(), event_type.trim());
      }

      res.json({ ok: true });
    } catch (err) {
      console.error("Engagement log error:", err);
      res.status(500).json({ ok: false, error: "Failed to log engagement" });
    }
  });

  // ── Conversion readiness check ────────────────────────────────────────────

  app.get("/api/conversion-status", (req, res) => {
    const { email } = req.query;
    if (!email || typeof email !== "string") return res.json({ stage: "discovery", eligible: false });
    const pipeline = db.prepare("SELECT stage, intake_completed, content_interactions, community_posts, event_rsvps, closer_eligible, closer_sent_at, booked_at FROM conversion_pipeline WHERE email = ?")
      .get(email.trim().toLowerCase()) as any;
    if (!pipeline) return res.json({ stage: "discovery", eligible: false });
    res.json({
      stage: pipeline.stage,
      eligible: !!pipeline.closer_eligible,
      intake_completed: !!pipeline.intake_completed,
      content_interactions: pipeline.content_interactions,
      community_participation: pipeline.community_posts + pipeline.event_rsvps,
      booked: !!pipeline.booked_at,
    });
  });

  // ── Record Google Calendar booking ───────────────────────────────────────────────

  app.post("/api/booking", (req, res) => {
    try {
      const { email } = req.body;
      if (!email?.trim()) return res.status(400).json({ ok: false, error: "Email required" });
      db.prepare("UPDATE conversion_pipeline SET booked_at = datetime('now'), updated_at = datetime('now') WHERE email = ?")
        .run(email.trim().toLowerCase());
      // Log engagement
      db.prepare("INSERT INTO engagement_log (email, event_type, event_detail) VALUES (?, 'booking', 'PAPA Clarity Session booked via Google Calendar')")
        .run(email.trim().toLowerCase());
      res.json({ ok: true });
    } catch (err) {
      console.error("Booking error:", err);
      res.status(500).json({ ok: false, error: "Failed to record booking" });
    }
  });

  // ── Admin: conversion pipeline ────────────────────────────────────────────

  app.get("/api/admin/pipeline", requireAuth, (_req, res) => {
    const pipeline = db.prepare("SELECT * FROM conversion_pipeline ORDER BY updated_at DESC").all();
    const stats = {
      total: pipeline.length,
      discovery: pipeline.filter((p: any) => p.stage === "discovery").length,
      engagement: pipeline.filter((p: any) => p.stage === "engagement").length,
      community: pipeline.filter((p: any) => p.stage === "community").length,
      conversion: pipeline.filter((p: any) => p.stage === "conversion").length,
      booked: pipeline.filter((p: any) => p.booked_at).length,
    };
    res.json({ pipeline, stats });
  });

  app.get("/api/admin/intakes", requireAuth, (_req, res) => {
    const intakes = db.prepare("SELECT * FROM intake_submissions ORDER BY created_at DESC").all();
    res.json(intakes);
  });

  app.get("/api/admin/engagement-log", requireAuth, (req, res) => {
    const { email, limit: lim } = req.query;
    const limitNum = parseInt(String(lim || "100"), 10);
    if (email && typeof email === "string") {
      const logs = db.prepare("SELECT * FROM engagement_log WHERE email = ? ORDER BY created_at DESC LIMIT ?").all(email.toLowerCase(), limitNum);
      return res.json(logs);
    }
    const logs = db.prepare("SELECT * FROM engagement_log ORDER BY created_at DESC LIMIT ?").all(limitNum);
    res.json(logs);
  });

  // ── Admin: site CTAs (MCP-managed marketing blocks) ─────────────────────────

  app.get("/api/admin/ctas", requireAuth, (req, res) => {
    try {
      const placement = req.query.placement ? String(req.query.placement).trim() : null;
      res.json({ ctas: listSiteCtasAdmin(db, placement) });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  app.post("/api/admin/ctas", requireAuth, (req, res) => {
    try {
      const id = upsertSiteCta(db, {
        placement: req.body?.placement,
        headline: req.body?.headline ?? null,
        body: req.body?.body ?? null,
        button_label: req.body?.button_label ?? null,
        button_url: req.body?.button_url ?? null,
        variant: req.body?.variant,
        active: req.body?.active !== false,
        sort_order: req.body?.sort_order,
      });
      res.json({ ok: true, id });
    } catch (e) {
      res.status(400).json({ ok: false, error: String(e) });
    }
  });

  app.patch("/api/admin/ctas/:id", requireAuth, (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!id) return res.status(400).json({ ok: false, error: "Invalid id" });
      const existing = db.prepare("SELECT * FROM site_ctas WHERE id = ?").get(id) as Record<string, unknown> | undefined;
      if (!existing) return res.status(404).json({ ok: false, error: "Not found" });
      upsertSiteCta(db, {
        id,
        placement: req.body?.placement ?? String(existing.placement ?? ""),
        headline: req.body?.headline !== undefined ? req.body.headline : (existing.headline as string | null),
        body: req.body?.body !== undefined ? req.body.body : (existing.body as string | null),
        button_label:
          req.body?.button_label !== undefined ? req.body.button_label : (existing.button_label as string | null),
        button_url: req.body?.button_url !== undefined ? req.body.button_url : (existing.button_url as string | null),
        variant: req.body?.variant ?? String(existing.variant ?? "amber"),
        active: req.body?.active !== undefined ? req.body.active !== false : Number(existing.active) === 1,
        sort_order: req.body?.sort_order !== undefined ? req.body.sort_order : Number(existing.sort_order ?? 0),
      });
      res.json({ ok: true, id });
    } catch (e) {
      res.status(400).json({ ok: false, error: String(e) });
    }
  });

  app.delete("/api/admin/ctas/:id", requireAuth, (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!id) return res.status(400).json({ ok: false, error: "Invalid id" });
      deleteSiteCta(db, id);
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  // ── Admin: site media slots (MCP/admin-managed campaign media) ──────────────

  app.get("/api/admin/site-media", requireAuth, (req, res) => {
    try {
      const placement = req.query.placement ? String(req.query.placement).trim() : null;
      res.json({ media: listSiteMediaAdmin(db, placement) });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  app.post("/api/admin/site-media", requireAuth, (req, res) => {
    try {
      const id = upsertSiteMedia(db, {
        placement: req.body?.placement,
        media_url: req.body?.media_url,
        media_type: req.body?.media_type,
        poster_url: req.body?.poster_url ?? null,
        alt_text: req.body?.alt_text ?? null,
        title: req.body?.title ?? null,
        active: req.body?.active !== false,
      });
      res.json({ ok: true, id });
    } catch (e) {
      res.status(400).json({ ok: false, error: String(e) });
    }
  });

  app.delete("/api/admin/site-media/:placement", requireAuth, (req, res) => {
    try {
      const placement = String(req.params.placement || "").trim();
      if (!placement) return res.status(400).json({ ok: false, error: "Invalid placement" });
      deleteSiteMedia(db, placement);
      res.json({ ok: true, placement });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  // ── Admin: Research Lab (large note dumps -> summary -> social suggestions) ─

  app.get("/api/admin/research-dumps", requireAuth, requireResearchLabAccess, (_req, res) => {
    try {
      const rows = listResearchDumps(db, 100);
      res.json({ dumps: rows });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  app.post("/api/admin/research-dumps", requireAuth, requireResearchLabAccess, (req, res) => {
    try {
      const title = String(req.body?.title ?? "").trim() || "Untitled research";
      const raw_notes = String(req.body?.raw_notes ?? "");
      if (!raw_notes.trim()) {
        return res.status(400).json({ ok: false, error: "raw_notes is required" });
      }
      const id = createResearchDump(db, title, raw_notes);
      const row = getResearchDumpById(db, id, true);
      res.json({ ok: true, id, dump: row });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  app.get("/api/admin/research-dumps/:id", requireAuth, requireResearchLabAccess, (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!id) return res.status(400).json({ ok: false, error: "Invalid id" });
      const includeRaw = req.query.raw === "1" || req.query.raw === "true";
      const dump = getResearchDumpById(db, id, includeRaw);
      if (!dump) return res.status(404).json({ ok: false, error: "Not found" });
      const suggestions = listSocialSuggestions(db, id);
      res.json({ dump, suggestions });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  app.post("/api/admin/research-dumps/:id/analyze", requireAuth, requireResearchLabAccess, async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!id) return res.status(400).json({ ok: false, error: "Invalid id" });
      const full = getResearchDumpById(db, id, true) as { raw_notes?: string } | undefined;
      if (!full || typeof full.raw_notes !== "string") {
        return res.status(404).json({ ok: false, error: "Not found" });
      }
      const out = await analyzeResearchNotes(full.raw_notes);
      setDumpAnalysis(db, id, out.executive_summary, out.themes, "ok", null);
      const dump = getResearchDumpById(db, id, false);
      res.json({
        ok: true,
        model: out.model,
        truncated: out.truncated,
        dump,
      });
    } catch (e) {
      const id = parseInt(req.params.id, 10);
      if (id) {
        try {
          setDumpAnalysis(db, id, "", [], "error", String(e));
        } catch {
          /* ignore */
        }
      }
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  app.post("/api/admin/research-dumps/:id/social-pack", requireAuth, requireResearchLabAccess, async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (!id) return res.status(400).json({ ok: false, error: "Invalid id" });
      const full = getResearchDumpById(db, id, true) as
        | { raw_notes?: string; executive_summary?: string | null; themes_json?: string | null }
        | undefined;
      if (!full || typeof full.raw_notes !== "string") {
        return res.status(404).json({ ok: false, error: "Not found" });
      }
      if (!full.executive_summary?.trim()) {
        return res.status(400).json({
          ok: false,
          error: "Run analyze first — no executive summary yet.",
        });
      }
      const themes = full.themes_json ? (JSON.parse(full.themes_json) as string[]) : [];
      const platforms = Array.isArray(req.body?.platforms)
        ? (req.body.platforms as unknown[]).map((p) => String(p))
        : undefined;
      const replace = req.body?.replace === true;
      const pack = await generateSocialPack(full.raw_notes, full.executive_summary, themes, platforms);
      if (replace) deleteSocialSuggestionsForDump(db, id);
      let order = 0;
      for (const row of pack) {
        insertSocialSuggestion(db, {
          dump_id: id,
          platform: row.platform,
          headline: row.headline || null,
          body: row.body,
          hashtags: row.hashtags || null,
          cta: row.cta || null,
          sort_order: order++,
        });
      }
      const suggestions = listSocialSuggestions(db, id);
      res.json({ ok: true, count: pack.length, suggestions });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  app.patch("/api/admin/social-suggestions/:sid", requireAuth, requireResearchLabAccess, (req, res) => {
    try {
      const sid = parseInt(req.params.sid, 10);
      if (!sid) return res.status(400).json({ ok: false, error: "Invalid id" });
      const status = String(req.body?.status ?? "").trim();
      if (!["draft", "approved", "rejected", "posted"].includes(status)) {
        return res.status(400).json({ ok: false, error: "Invalid status" });
      }
      updateSuggestionStatus(db, sid, status);
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ ok: false, error: String(e) });
    }
  });

  // Private, consent-scoped Papa Life human-impact observations. Participant
  // references are pseudonymous; direct names, email addresses, and transcripts
  // are deliberately outside this contract.
  app.post("/api/admin/human-impact/observations", requireAuth, requireResearchLabAccess, (req, res) => {
    try {
      const id = createHumanImpactObservation(db, req.body);
      res.status(201).json({ ok: true, id });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/human-impact/observations", requireAuth, requireResearchLabAccess, (req, res) => {
    try {
      const participantRef = String(req.query.participant_ref || "").trim() || undefined;
      const requestedLimit = Number(req.query.limit || 100);
      const observations = listHumanImpactObservations(db, {
        participantRef,
        limit: Number.isFinite(requestedLimit) ? requestedLimit : 100,
      });
      res.json({ ok: true, observations });
    } catch (e) {
      res.status(500).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/human-impact/summary", requireAuth, requireResearchLabAccess, (req, res) => {
    try {
      const program = String(req.query.program || "papa_life").trim() || "papa_life";
      res.json({ ok: true, summary: summarizeHumanImpact(db, program) });
    } catch (e) {
      res.status(500).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  // Papa Life OS executive continuity. These routes are private and use the
  // existing Brian-only Research Lab authorization boundary.
  app.get("/api/admin/executive-memory", requireAuth, (req, res) => {
    try {
      const memories = listExecutiveMemories(db, {
        query: String(req.query.query || "").trim() || undefined,
        category: String(req.query.category || "").trim() || undefined,
        includeArchived: req.query.include_archived === "true" || req.query.include_archived === "1",
        limit: Number(req.query.limit || 100),
      });
      res.json({ ok: true, memories });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/executive-memory", requireAuth, (req, res) => {
    try {
      res.status(201).json({ ok: true, ...rememberExecutiveMemory(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/executive-memory/:key/history", requireAuth, (req, res) => {
    try {
      res.json({ ok: true, history: getExecutiveMemoryHistory(db, String(req.params.key || "")) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/executive-memory/:id/archive", requireAuth, (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ ok: false, error: "Invalid id" });
      const archived = archiveExecutiveMemory(db, id);
      if (!archived) return res.status(404).json({ ok: false, error: "Active memory not found" });
      res.json({ ok: true, id });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/executive-conversations", requireAuth, (req, res) => {
    try {
      const conversations = listExecutiveConversationBriefs(db, {
        status: String(req.query.status || "").trim() || undefined,
        limit: Number(req.query.limit || 50),
      });
      res.json({ ok: true, conversations });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/executive-conversations", requireAuth, (req, res) => {
    try {
      res.status(201).json({ ok: true, conversation: saveExecutiveConversationBrief(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  const requireWorkerRelay = (req: Request, res: Response, next: NextFunction) => {
    const expected = String(process.env.AI_BOSS_WORKER_RELAY_TOKEN || "").trim();
    if (expected.length < 32) return res.status(503).json({ ok: false, error: "Worker relay not configured" });
    const authorization = String(req.headers.authorization || "");
    const provided = authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
    const a = Buffer.from(expected);
    const b = Buffer.from(provided);
    if (a.length !== b.length || !timingSafeEqual(a,b)) return res.status(401).json({ ok: false, error: "Unauthorized" });
    next();
  };

  const oracleResultsFile = path.join(dbDirectory, "oracle-results-papa.json");
  app.get("/api/admin/oracle-results", requireAuth, (_req, res) => {
    res.set("Cache-Control", "private, no-store");
    try {
      return res.json({ok:true,snapshot:fs.existsSync(oracleResultsFile)?JSON.parse(fs.readFileSync(oracleResultsFile,"utf8")):null});
    } catch { return res.status(503).json({ok:false,error:"Results unavailable"}); }
  });
  app.post("/api/ai-boss/worker-relay/oracle-results", requireWorkerRelay, (req,res) => {
    const v = req.body;
    const fields = ["brand","read_at","latest_report_date","report_entries","evidence_entries","local_qa_passed","local_qa_pending","local_failed"];
    const counts = v && fields.slice(3).map(k=>v[k]);
    if (!v || typeof v !== "object" || Array.isArray(v) || Object.keys(v).sort().join(",") !== fields.slice().sort().join(",") ||
        v.brand !== "papa-life" || typeof v.read_at !== "string" || !Number.isFinite(Date.parse(v.read_at)) || Math.abs(Date.now()-Date.parse(v.read_at))>3600000 ||
        (v.latest_report_date!==null && (typeof v.latest_report_date!=="string" || !/^\d{4}-\d{2}-\d{2}$/.test(v.latest_report_date))) ||
        !counts.every((n:unknown)=>typeof n==="number"&&Number.isSafeInteger(n)&&n>=0&&n<=5000) ||
        v.evidence_entries>v.report_entries || v.local_qa_passed+v.local_qa_pending+v.local_failed>v.evidence_entries)
      return res.status(400).json({ok:false,error:"Invalid aggregate"});
    const temp=oracleResultsFile+"."+process.pid+"."+Date.now()+".tmp";
    try {
      fs.writeFileSync(temp,JSON.stringify(v),{mode:0o600,flag:"wx"});
      fs.renameSync(temp,oracleResultsFile);
      return res.json({ok:true,snapshot:JSON.parse(fs.readFileSync(oracleResultsFile,"utf8"))});
    } catch { return res.status(503).json({ok:false,error:"Results not accepted"}); }
    finally { if(fs.existsSync(temp))fs.unlinkSync(temp); }
  });

  // Mac-initiated outbound-only bridge: never exposes the Mac or allows self-approval.
  app.post("/api/ai-boss/worker-relay/claim", requireWorkerRelay, (_req, res) => {
    try {
      res.json({ ok: true, assignment: claimApprovedWorkerAssignment(db) });
    } catch {
      res.status(500).json({ ok: false, error: "Worker claim unavailable" });
    }
  });
  app.post("/api/ai-boss/worker-relay/:id/result", requireWorkerRelay, (req, res) => {
    try {
      res.json({ ok: true, assignment: reportWorkerResult(db,Number(req.params.id),req.body) });
    } catch {
      res.status(400).json({ ok: false, error: "Invalid, expired, or unauthorized worker receipt" });
    }
  });

  registerWorkerAssignmentEndpoint(app, db, requireAuth);
  // v2 synthetic-only pilot remains fail-closed until the existing trusted native Sheets adapters are bound.
  registerCloudTrackerOwnerRoutes(app, db, requireAuth);
  // Secret-authenticated, fixed-scope request-only integration for ElevenLabs.
  // Disabled unless explicitly configured. Never permits approval or execution.
  app.post("/api/papa-life/twin/review-request", papaTwinReviewIntakeRoute(db));

  app.post("/api/admin/ai-boss/instructions", requireAuth, async (req, res) => {
    try {
      const instruction = String(req.body?.instruction || "").trim();
      if (!instruction) return res.status(400).json({ ok: false, error: "Instruction is required" });
      const sessionRef = String(req.body?.session_ref || `boss-mobile-${Date.now()}`).slice(0, 160);
      const conversation = saveExecutiveConversationBrief(db, {
        session_ref: sessionRef,
        channel: "other",
        summary: instruction,
        user_intent: instruction,
        next_action: "Review and route through Papa Life OS authority controls.",
        status: "active",
      });
      const routed = routeAiBossInstruction(instruction);
      const action = routed
        ? createExecutiveAction(db, { ...routed, source_conversation_ref: sessionRef })
        : null;
      let execution = null;
      let executionError = null;
      if (action && ["google_calendar", "google_drive"].includes(String((action as any).target_system))) {
        try {
          execution = await executeApprovedExecutiveAction(db, Number((action as any).id));
        } catch (error) {
          executionError = error instanceof Error ? error.message : String(error);
        }
      }
      res.status(201).json({
        ok: true,
        conversation,
        action: execution || action,
        routing: execution
          ? "workspace_completed"
          : action
            ? "deterministic_workspace"
            : "captured_for_review",
        execution_error: executionError,
        external_ai_cost_micros: 0,
      });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/ai-boss/projects", requireAuth, (req, res) => {
    try {
      const projects = listAiBossProjects(db, {
        status: String(req.query.status || "").trim() || undefined,
        limit: Number(req.query.limit || 50),
      });
      res.json({ ok: true, projects });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/ai-boss/projects", requireAuth, (req, res) => {
    try {
      res.status(201).json({ ok: true, project: saveAiBossProject(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/ai-boss/projects/:key", requireAuth, (req, res) => {
    try {
      const result = getAiBossProjectWork(db, String(req.params.key || ""));
      if (!result) return res.status(404).json({ ok: false, error: "Project not found" });
      res.json({ ok: true, ...result });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/ai-boss/nodes/heartbeat", (req, res) => {
    try {
      const expected = String(process.env.AI_BOSS_NODE_HEARTBEAT_TOKEN || "").trim();
      if (!expected) return res.status(503).json({ ok: false, error: "Node heartbeat is not configured" });
      const provided = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
      const expectedBuffer = Buffer.from(expected);
      const providedBuffer = Buffer.from(provided);
      if (expectedBuffer.length !== providedBuffer.length || !timingSafeEqual(expectedBuffer, providedBuffer)) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }
      res.json({ ok: true, node: recordAiBossNodeHeartbeat(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });


  app.post("/api/ai-boss/campaigns/snapshot", (req, res) => {
    try {
      const expected = String(process.env.AI_BOSS_CAMPAIGN_SYNC_TOKEN || "").trim();
      if (!expected) return res.status(503).json({ ok: false, error: "Campaign sync is not configured" });
      const provided = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
      const expectedBuffer = Buffer.from(expected);
      const providedBuffer = Buffer.from(provided);
      if (expectedBuffer.length !== providedBuffer.length || !timingSafeEqual(expectedBuffer, providedBuffer)) {
        return res.status(401).json({ ok: false, error: "Unauthorized" });
      }
      res.json({ ok: true, campaign: upsertAiBossCampaignSnapshot(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });
  app.post("/api/admin/ai-boss/android-companion/heartbeat", requireAuth, (req, res) => {
    try {
      const input = req.body && typeof req.body === "object" ? req.body as Record<string, unknown> : {};
      const reportedCapabilities = Array.isArray(input.capabilities)
        ? input.capabilities.filter((value): value is string => typeof value === "string")
        : [];
      res.json({
        ok: true,
        node: recordAiBossNodeHeartbeat(db, {
          node_id: input.node_id,
          display_name: input.display_name || "Brian's Android device",
          node_kind: "android",
          capabilities: Array.from(new Set([
            "mobile_capture", "approvals", "instruction_queue",
            ...reportedCapabilities.filter((value) => ["google_messages_surface", "phone", "tablet"].includes(value)),
          ])),
        }),
      });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  function requireAndroidRelay(req: Request, res: Response, next: NextFunction) {
    const expected = String(process.env.AI_BOSS_ANDROID_RELAY_TOKEN || "").trim();
    if (!expected) return res.status(503).json({ ok: false, error: "Android SMS relay is not configured" });
    const provided = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
    const expectedBuffer = Buffer.from(expected);
    const providedBuffer = Buffer.from(provided);
    if (expectedBuffer.length !== providedBuffer.length || !timingSafeEqual(expectedBuffer, providedBuffer)) {
      return res.status(401).json({ ok: false, error: "Unauthorized" });
    }
    next();
  }

  app.post("/api/ai-boss/android-relay/messages", requireAndroidRelay, (req, res) => {
    try {
      res.json({ ok: true, message: ingestAndroidSms(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/ai-boss/android-relay/messages", requireAuth, (req, res) => {
    res.json({ ok: true, messages: listAndroidSms(db, Number(req.query.limit || 100)) });
  });

  app.post("/api/admin/ai-boss/android-relay/replies", requireAuth, (req, res) => {
    try {
      res.status(201).json({ ok: true, reply: queueAndroidSmsReply(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/ai-boss/android-relay/replies/:id/approve", requireAuth, (req, res) => {
    try {
      res.json({ ok: true, reply: approveAndroidSmsReply(db, Number(req.params.id)) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/ai-boss/android-relay/replies/next", requireAndroidRelay, (req, res) => {
    const deviceId = String(req.query.device_id || "").trim();
    if (!deviceId) return res.status(400).json({ ok: false, error: "device_id is required" });
    res.json({ ok: true, reply: claimApprovedAndroidSmsReply(db, deviceId) });
  });

  app.post("/api/ai-boss/android-relay/replies/:id/result", requireAndroidRelay, (req, res) => {
    try {
      res.json({
        ok: true,
        reply: completeAndroidSmsReply(db, Number(req.params.id), Boolean(req.body?.delivered), req.body?.error),
      });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/ai-boss/mission-control", requireAuth, (req, res) => {
    try {
      const rawProject = String(req.query.project || "").trim();
      if (rawProject && rawProject !== "papa-life" && rawProject !== "ai-boss-mobility") {
        res.status(400).json({ ok: false, error: "Invalid business scope." });
        return;
      }
      const project = rawProject ? rawProject as "papa-life" | "ai-boss-mobility" : undefined;
      res.json({ ok: true, mission: { ...getAiBossMissionControl(db, project), campaigns: project ? [] : getAiBossCampaigns(db) } });
    } catch (e) {
      res.status(500).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.get("/api/admin/action-queue", requireAuth, (req, res) => {
    try {
      const actions = listExecutiveActions(db, {
        status: String(req.query.status || "").trim() || undefined,
        targetSystem: String(req.query.target_system || "").trim() || undefined,
        limit: Number(req.query.limit || 100),
      });
      res.json({ ok: true, actions });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/action-queue", requireAuth, (req, res) => {
    try {
      res.status(201).json({ ok: true, action: createExecutiveAction(db, req.body) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/action-queue/:id/decision", requireAuth, (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ ok: false, error: "Invalid id" });
      res.json({ ok: true, action: decideExecutiveAction(db, id, req.body) });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      res.status(message === "Action not found" ? 404 : 400).json({ ok: false, error: message });
    }
  });

  app.get("/api/admin/action-queue/:id/audit", requireAuth, (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ ok: false, error: "Invalid id" });
      res.json({ ok: true, audit: getExecutiveActionAudit(db, id) });
    } catch (e) {
      res.status(400).json({ ok: false, error: e instanceof Error ? e.message : String(e) });
    }
  });

  app.post("/api/admin/action-queue/:id/execute", requireAuth, async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id < 1) return res.status(400).json({ ok: false, error: "Invalid id" });
      const action = await executeApprovedExecutiveAction(db, id);
      res.json({ ok: true, action });
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      res.status(message === "Action not found" ? 404 : 400).json({ ok: false, error: message });
    }
  });

  // ── Public: marketing CTAs by placement (see site_cta_placement_guide MCP) ─

  app.get("/api/ctas", (req, res) => {
    try {
      const single = String(req.query.placement || "").trim();
      const multi = String(req.query.placements || "").trim();
      let placements: string[] = [];
      if (single) placements = [single];
      else if (multi) placements = multi.split(",").map((s) => s.trim()).filter(Boolean);
      else {
        return res.status(400).json({ error: "Query placement or placements (comma-separated) is required" });
      }
      const ctas = listSiteCtasPublic(db, placements);
      res.json({ ctas });
    } catch (e) {
      res.status(500).json({ error: String(e) });
    }
  });

  app.get("/api/site-media", (req, res) => {
    try {
      const placement = String(req.query.placement || "").trim();
      if (!placement) return res.status(400).json({ error: "Query placement is required" });
      res.json({ media: getSiteMediaPublic(db, placement) ?? null });
    } catch (e) {
      res.status(500).json({ error: String(e) });
    }
  });

  // Read-only discovery for Brian's digital twin and both public sites.
  // No client records, payment access, model calls, external writes, or billable agents.
  app.get("/api/public/digital-brian/free-worker-capabilities", (req, res) => {
    const brand = String(req.query.brand || "");
    if (brand !== "papa-life" && brand !== "ai-boss-mobility")
      return res.status(400).json({ ok: false, error: "Known business selection required." });
    const audit = getFreeAgentAudit();
    res.set("Cache-Control", "public, max-age=60").json({
      ok: true, brand, guide: "Brian's Digital Twin",
      execution_policy: "zero-new-cost; no paid models or external writes",
      verified_local_agents: audit.providers.filter(p => p.status === "verified-local").map(p=>({id:p.id,tasks:p.tasks})),
      workflow: buildCustomerJourney(brand).map(s=>({
        stage:s.stage,worker:s.worker,description:s.operation,
        // A defined worker is not proof of an operational executor.
        operational:s.operational
      })),
      elevenlabs_included_builders: audit.providers.filter(p=>p.provider==="elevenlabs-included").map(p=>({id:p.id,verified_in_account:false,description:p.limitations})),
      free_highlevel_builder: audit.providers.filter(p=>p.provider==="gohighlevel-included").map(p=>({
        id:p.id,verified_in_account:false,description:p.limitations
      })),
      real_customer_order_execution_ready:false
    });
  });
  app.get("/api/public/digital-brian/free-worker-for-task", (req, res) => {
    const brand = String(req.query.brand || "");
    if (brand !== "papa-life" && brand !== "ai-boss-mobility")
      return res.status(400).json({ok:false,error:"Known business selection required."});
    const task=String(req.query.task||"").slice(0,120);
    const result=selectVerifiedFreeAgent(task);
    res.set("Cache-Control", "public, max-age=60").json({ok:true,brand,task,...result,customer_order_execution_ready:false});
  });
  app.get("/api/public/pricing", (_req, res) => {
    const pricing = getPricingSettings(db);
    res.json({
      checkout_payment_link: null,
      member_trial_hours: 0,
      member_price_usd_cents: pricing.member_price_usd_cents,
      member_currency: pricing.member_currency,
      member_product_name: "Papa Life Courses",
      member_price_display: formatAmountDisplay(
        pricing.member_price_usd_cents,
        pricing.member_currency
      ),
      tax_behavior: "exclusive",
      tax_notice: "Applicable tax is calculated and displayed before payment confirmation.",
    });
  });

  app.get("/api/public/commerce-catalog", (_req, res) => {
    const products = listCommerceProducts(db).map((product) => ({
      code: product.code,
      canonical_name: product.canonical_name,
      format: product.format,
      module_number: product.module_number,
      member_price_cents: product.price_cents,
      member_price_display: formatAmountDisplay(product.price_cents, product.currency),
      public_price_cents: product.public_price_cents ?? (
        product.code.startsWith("curriculum.digital.module.") || product.code.startsWith("curriculum.manuscript.module.")
          ? 1499
          : product.code === "curriculum.digital.complete"
            ? 7900
            : product.code === "curriculum.bundle.complete"
              ? 12900
              : product.price_cents
      ),
      public_price_display: formatAmountDisplay(
        product.public_price_cents ?? (
          product.code.startsWith("curriculum.digital.module.") || product.code.startsWith("curriculum.manuscript.module.")
            ? 1499
            : product.code === "curriculum.digital.complete"
              ? 7900
              : product.code === "curriculum.bundle.complete"
                ? 12900
                : product.price_cents
        ),
        product.currency
      ),
      currency: product.currency,
      billing_type: product.billing_type,
      tax_behavior: product.tax_behavior,
      // No unverified legacy checkout links may escape into the public catalog.
      public_checkout_url: null,
    }));
    res.json({
      products,
      tax_notice: "Applicable tax is calculated and displayed before payment confirmation.",
      membership_scope: "New monthly subscriptions are retired. Existing member entitlements remain subject to their original terms. Current course purchases will use approved GoHighLevel pricing and checkout when verified.",
    });
  });

  app.get("/api/member/commerce-catalog", requireMemberPortalAccess, (_req, res) => {
    const products = listCommerceProducts(db).map((product) => ({
      code: product.code,
      canonical_name: product.canonical_name,
      format: product.format,
      module_number: product.module_number,
      price_cents: product.price_cents,
      price_display: formatAmountDisplay(product.price_cents, product.currency),
      currency: product.currency,
      billing_type: product.billing_type,
      tax_behavior: product.tax_behavior,
      // Purchased access remains intact; new checkout URLs must be verified in the
      // authorized HighLevel location before ever being exposed.
      checkout_url: null,
    }));
    res.json({
      products,
      tax_notice: "Applicable tax is calculated and displayed before payment confirmation.",
    });
  });

  // ── Daily theme (public) ──────────────────────────────────────────────────

  app.get("/api/daily-theme", (_req, res) => {
    const themes = [
      { day: 0, name: "Weekly Reset", core: "Reflection & intention", direction: "Quiet, faith-rooted. Set the tone for the coming week. One intention. One anchor.", pillar: "Alignment" },
      { day: 1, name: "The Silent Phone", core: "Pain of distance", direction: "Speak to the dad whose adult kid has pulled away. Validate the hurt. Open the honest conversation.", pillar: "Presence" },
      { day: 2, name: "Provider vs. Parent", core: "Identity shift", direction: "Address the man who defined himself by what he provided. Who is he now?", pillar: "Purpose" },
      { day: 3, name: "PAPA Framework", core: "Teaching & reflection", direction: "Deep educational content on one of the four pillars. This is the anchor day.", pillar: "All" },
      { day: 4, name: "The Letter You Didn't Send", core: "Emotional honesty", direction: "Unspoken words. Unresolved moments. Prompt vulnerability and repair.", pillar: "Presence" },
      { day: 5, name: "Authority Reclaimed", core: "Confidence & character", direction: "What leading as a father of adults actually looks like. Practical and empowering.", pillar: "Authority" },
      { day: 6, name: "Success Story", core: "Proof & inspiration", direction: "Real dads. Real breakthroughs. Community wins. Social proof without hype.", pillar: "All" },
    ];
    const today = new Date().getDay();
    res.json({ today: themes[today], all: themes });
  });

  // ── Campaign doorways (public) ────────────────────────────────────────────

  function campaignRedirectUrl(base: string, source: string, campaign: string) {
    const url = new URL(base);
    url.searchParams.set("utm_source", source);
    url.searchParams.set("utm_medium", "bossmobile_site");
    url.searchParams.set("utm_campaign", campaign);
    return url.toString();
  }

  function logTrafficClick(req: Request, doorway: string, destination: string, campaign: string) {
    const source = String(req.query.src || req.body?.source || "site").slice(0, 80);
    const referrer = String(req.get("referer") || req.body?.referrer || "").slice(0, 500) || null;
    const ip =
      String(req.headers["x-forwarded-for"] || req.socket.remoteAddress || "")
        .split(",")[0]
        .trim()
        .slice(0, 80) || null;
    const userAgent = String(req.get("user-agent") || req.body?.user_agent || "").slice(0, 500) || null;
    db.prepare(
      `INSERT INTO traffic_clicks (doorway, destination, source, campaign, referrer, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(doorway, destination, source, campaign, referrer, ip, userAgent);
  }

  app.post("/api/traffic-click", (req, res) => {
    try {
      const doorway = String(req.body?.doorway || "").trim();
      const map: Record<string, { destination: string; campaign: string }> = {
        stage: {
          destination: "https://fatherhood5-c3sirayz.manus.space/",
          campaign: "fatherhood_stage_tool",
        },
        "email-series": {
          destination: "https://papalifecoach.com/",
          campaign: "give_listen_love_serve_email_series",
        },
        join: {
          destination: "https://papalifecoach.com/join",
          campaign: "papa_life_paid_access",
        },
      };
      const item = map[doorway];
      if (!item) return res.status(400).json({ ok: false, error: "Unknown doorway" });
      logTrafficClick(req, doorway, item.destination, item.campaign);
      res.json({ ok: true });
    } catch (err) {
      res.status(500).json({ ok: false, error: err instanceof Error ? err.message : String(err) });
    }
  });

  app.get("/go/stage", (req, res) => {
    const destination = "https://fatherhood5-c3sirayz.manus.space/";
    const campaign = "fatherhood_stage_tool";
    logTrafficClick(req, "stage", destination, campaign);
    res.redirect(
      302,
      campaignRedirectUrl(
        destination,
        String(req.query.src || "site"),
        campaign
      )
    );
  });

  app.get("/go/email-series", (req, res) => {
    const destination = "https://papalifecoach.com/";
    const campaign = "give_listen_love_serve_email_series";
    logTrafficClick(req, "email-series", destination, campaign);
    res.redirect(
      302,
      campaignRedirectUrl(
        destination,
        String(req.query.src || "site"),
        campaign
      )
    );
  });

  // Preserve old bookmarks without exposing retired bookings or subscription offers.
  // The course catalog itself must remain reachable and must never be diverted to checkout.
  app.get(["/booking", "/membership", "/member-billing", "/join"], (_req, res) => {
    res.redirect(302, "/courses");
  });

  app.get("/go/join", (req, res) => {
    // Old join/payment links may point at an unauthorized P2P-era account.
    // Never redirect a Papa Life visitor into a legacy checkout.
    // Railway serves this static file directly; the extensionless route was returning 404.
    const destination = "/sales-transition/index.html";
    const campaign = "legacy_sales_paused";
    logTrafficClick(req, "join", destination, campaign);
    const source = encodeURIComponent(String(req.query.src || "site"));
    res.redirect(302, `${destination}?src=${source}&campaign=${campaign}`);
  });

  app.get(/^\/([a-z0-9])$/, (req, res) => {
    const campaign = encodeURIComponent(String(req.params[0] || ""));
    res.redirect(302, `/?utm_source=heycatch&utm_campaign=${campaign}`);
  });

  app.use("/api", (_req, res) => {
    res.status(404).json({ ok: false, error: "Not found" });
  });

  app.use("/v1/convai", proxyElevenLabsConvaiRest);

  // ── Static + server-rendered app shell ────────────────────────────────────

  fs.mkdirSync(mediaUploadRoot, { recursive: true });
  app.use("/media", express.static(mediaUploadRoot));

  const staticPath =
    process.env.NODE_ENV === "production"
      ? path.resolve(__dirname, "public")
      : path.resolve(__dirname, "..", "dist", "public");

  // Legacy Master Knowledge Center is an owner-only entry point.
  // Never expose the old full Master Skill (or its /index.html alias) publicly.
  const masterKnowledgeCenterPage = path.join(staticPath, "papa-life-master-knowledge-center", "index.html");
  app.get(["/papa-life-master-knowledge-center", "/papa-life-master-knowledge-center/", "/papa-life-master-knowledge-center/index.html"], requireAuth, (_req, res) => {
    res.set("Cache-Control", "private, no-store");
    res.set("X-Robots-Tag", "noindex, nofollow");
    res.sendFile(masterKnowledgeCenterPage);
  });

  const tuesdayHostControlRoomPage = path.join(staticPath, "tuesday-host-control-room", "index.html");
  app.get(["/tuesday-host-control-room", "/tuesday-host-control-room/", "/tuesday-host-control-room/index.html"], requireAuth, (_req, res) => {
    res.sendFile(tuesdayHostControlRoomPage);
  });

  app.get("/sitemap.xml", (_req, res) => {
    // Serve the build-time sitemap (with truthful, source-based lastmod values).
    // Append dynamic published course URLs only if absent from that file.
    const builtSitemap = path.join(staticPath, "sitemap.xml");
    if (!fs.existsSync(builtSitemap)) return res.status(503).type("text/plain").send("Sitemap unavailable");
    const xml = fs.readFileSync(builtSitemap, "utf8");
    const coursePaths = (db.prepare("SELECT id FROM courses WHERE show_in_catalog = 1 ORDER BY sort_order ASC, id ASC").all() as Array<{ id: number }>).map((row) => `/courses/${row.id}`);
    const additions = coursePaths.filter((coursePath) => !xml.includes(`<loc>https://papalifecoach.com${coursePath}</loc>`));
    const newEntries = additions.map((coursePath) => `  <url><loc>https://papalifecoach.com${coursePath}</loc></url>`).join("\n");
    res.type("application/xml").send(xml.replace("</urlset>", `${newEntries}${newEntries ? "\n" : ""}</urlset>`));
  });

  // Legacy GetMarlee route: preserve old shared links without leaving Papa Life.
  app.get(["/marlee-assessment", "/marlee-assessment/", "/marlee-assessment/index.html", "/assessment", "/assessment/"], (req, res) => {
    const queryAt = req.originalUrl.indexOf("?");
    const query = queryAt >= 0 ? req.originalUrl.slice(queryAt) : "";
    return res.redirect(301, "/relationship-assessment" + query);
  });

  // Retire the old journey URL at the server as well as in the client router.
  app.get(["/papa-journey", "/papa-journey/", "/papa-journey/index.html"], (req, res) => {
    const queryAt = req.originalUrl.indexOf("?");
    return res.redirect(301, "/" + (queryAt < 0 ? "" : req.originalUrl.slice(queryAt)));
  });

  // Serve public documents at the URL used by the sitemap and canonical.
  // Private app/API routes are excluded from this normalization.
  const publicSeoPaths = new Set([
    ...supportGuides.map((guide) => guide.path),
    "/", "/site-directory", "/welcome-to-papa-life", "/relationship-assessment",
    "/papa-framework", "/father-friendly-practice", "/adult-son-relationship", "/adult-daughter-relationship",
    "/parents-of-adult-children", "/adult-children",
    "/why-adult-children-pull-away", "/father-child-estrangement", "/about-brian-keith-hill", "/courses",
    "/start", "/changelog", "/papa-life-vs-therapy", "/papa-first-lesson", "/papa-intro", "/ai-coach", "/resources", "/books", "/podcast", "/tuesday",
    "/tuesday-live", "/shop", "/contact",
    "/papa-life-master-knowledge-center", "/privacy-policy", "/terms-of-service", "/refund-policy",
  ]);
  app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    const rawPath = req.path;
    const normalized = normalizeAppPath(rawPath.replace(/\/index\.html$/, "") || "/");
    const canonical = canonicalPublicPath(normalized);
    if (!publicSeoPaths.has(canonical) && !/^\/courses\/\d+$/.test(canonical)) return next();
    if (rawPath !== canonical) {
      const queryAt = req.originalUrl.indexOf("?");
      const query = queryAt >= 0 ? req.originalUrl.slice(queryAt) : "";
      return res.redirect(301, canonical + query);
    }
    const document = canonical === "/" ? path.join(staticPath, "index.html") : path.join(staticPath, canonical.slice(1), "index.html");
    if (fs.existsSync(document)) return res.sendFile(document);
    // /start is a React route; serve the app shell until an SEO snapshot exists.
    if (canonical === "/start") return res.sendFile(path.join(staticPath, "index.html"));
    return next();
  });

  // Keep the shared book preview reachable when an app drops its trailing slash.
  app.use((req, res, next) => {
    if ((req.method !== "GET" && req.method !== "HEAD") || req.path !== "/run-your-own-race") return next();
    const queryAt = req.originalUrl.indexOf("?");
    const query = queryAt >= 0 ? req.originalUrl.slice(queryAt) : "";
    return res.redirect(302, "/run-your-own-race/" + query);
  });

  app.use(express.static(staticPath, { redirect: false }));

  app.get(["/admin/papa-life-outreach", "/admin/papa-life-outreach/"], (req, res) => {
    res.set("Cache-Control", "no-store");
    res.set("X-Robots-Tag", "noindex, nofollow");
    if ((req.session as any).adminId) return res.sendFile(path.join(staticPath, "index.html"));
    res.redirect(302, "/login?returnTo=%2Fadmin%2Fpapa-life-outreach");
  });

  const papaAgentPage = path.join(staticPath, "papa-agent.html");
  app.get("/papa", (_req, res) => {
    res.sendFile(papaAgentPage);
  });

  app.get("*", (req, res) => {
    sendServerRenderedApp(req, res, staticPath);
  });

  if (process.env.NODE_ENV === "test") {
    console.info("[elevenlabs] external voice verification skipped in isolated test mode");
  } else if (!ELEVENLABS_API_KEY || !ELEVENLABS_AGENT_ID || !ELEVENLABS_EXPECTED_VOICE_ID) {
    console.warn("[elevenlabs] voice coach is not configured; website startup will continue without voice features");
  } else {
    await assertElevenLabsVoiceConfig("startup");
  }

  const port = Number(process.env.PORT || 3000);
  server.listen(port, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${port}/`);
  });
}

startServer().catch((error) => {
  console.error("[startup] failed", error);
  process.exit(1);
});
