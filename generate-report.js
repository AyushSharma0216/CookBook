// Generates the CookBook project report (.docx).
// Run once: node generate-report.js → CookBook-Project-Report.docx

const fs = require("fs");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  Header, Footer, AlignmentType, LevelFormat, HeadingLevel,
  BorderStyle, WidthType, ShadingType, PageNumber, PageBreak,
  TabStopType, TabStopPosition,
} = require("docx");

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
const FONT = "Calibri";
const BLACK = "1F2C25";
const EMBER = "C2410C";
const FOREST = "2D4A3D";
const MUTED = "6B7A72";
const SAGE = "DDEBE0";
const CREAM = "FBF6EA";

const para = (text, opts = {}) =>
  new Paragraph({
    spacing: { after: 120, line: 300 },
    children: [new TextRun({ text, font: FONT, size: 22, ...opts })],
    ...opts.paragraph,
  });

const bullet = (text) =>
  new Paragraph({
    numbering: { reference: "bullets", level: 0 },
    spacing: { after: 80, line: 280 },
    children: [new TextRun({ text, font: FONT, size: 22 })],
  });

const subBullet = (text) =>
  new Paragraph({
    numbering: { reference: "bullets", level: 1 },
    spacing: { after: 60, line: 280 },
    children: [new TextRun({ text, font: FONT, size: 21 })],
  });

const h1 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 180 },
    children: [new TextRun({ text, font: FONT, size: 32, bold: true, color: FOREST })],
  });

const h2 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 240, after: 120 },
    children: [new TextRun({ text, font: FONT, size: 26, bold: true, color: EMBER })],
  });

const h3 = (text) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 180, after: 100 },
    children: [new TextRun({ text, font: FONT, size: 23, bold: true, color: BLACK })],
  });

const border = { style: BorderStyle.SINGLE, size: 4, color: "C6CFC8" };
const borders = { top: border, bottom: border, left: border, right: border };

function table(headers, rows, colWidths) {
  const sum = colWidths.reduce((a, b) => a + b, 0);
  const headerCells = headers.map((h, i) =>
    new TableCell({
      borders,
      width: { size: colWidths[i], type: WidthType.DXA },
      shading: { fill: FOREST, type: ShadingType.CLEAR, color: "auto" },
      margins: { top: 100, bottom: 100, left: 140, right: 140 },
      children: [new Paragraph({
        children: [new TextRun({ text: h, font: FONT, size: 22, bold: true, color: "FFFFFF" })],
      })],
    })
  );

  const bodyRows = rows.map((row) =>
    new TableRow({
      children: row.map((cell, i) =>
        new TableCell({
          borders,
          width: { size: colWidths[i], type: WidthType.DXA },
          shading: { fill: "FFFFFF", type: ShadingType.CLEAR, color: "auto" },
          margins: { top: 90, bottom: 90, left: 140, right: 140 },
          children: [new Paragraph({
            spacing: { line: 260 },
            children: [new TextRun({ text: cell, font: FONT, size: 21, color: BLACK })],
          })],
        })
      ),
    })
  );

  return new Table({
    width: { size: sum, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [new TableRow({ children: headerCells, tableHeader: true }), ...bodyRows],
  });
}

const spacer = () => new Paragraph({ children: [new TextRun({ text: "" })], spacing: { after: 80 } });

/* ------------------------------------------------------------------ */
/* COVER PAGE                                                          */
/* ------------------------------------------------------------------ */
const cover = [
  new Paragraph({ spacing: { before: 2800 }, children: [new TextRun("")] }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 140 },
    children: [new TextRun({
      text: "~ a home for home cooks ~",
      font: "Bradley Hand ITC", size: 32, italics: true, color: EMBER,
    })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 220 },
    children: [new TextRun({
      text: "CookBook",
      font: "Georgia", size: 88, bold: true, color: FOREST,
    })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 240 },
    children: [new TextRun({
      text: "A full-stack recipe & community platform",
      font: FONT, size: 28, color: MUTED,
    })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 1200 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: EMBER, space: 6 } },
    children: [new TextRun({ text: "", font: FONT, size: 22 })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 100 },
    children: [new TextRun({ text: "Project Report", font: FONT, size: 32, bold: true, color: BLACK })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 100 },
    children: [new TextRun({ text: "Ayush Sharma · Tanish Gupta · Tarushi Gupta", font: FONT, size: 24, color: MUTED })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ text: "https://github.com/AyushSharma0216/CookBook", font: "Consolas", size: 20, color: EMBER })],
  }),
  new Paragraph({ children: [new PageBreak()] }),
];

/* ------------------------------------------------------------------ */
/* 1. EXECUTIVE SUMMARY                                                */
/* ------------------------------------------------------------------ */
const summary = [
  h1("1. Executive Summary"),
  para(
    "CookBook is a full-stack web application built for home cooks who want a single place to discover, save, " +
    "and share recipes. The platform combines a magazine-style recipe library, a real-time community feed, and " +
    "personal cooking tools (pantry tracking, saved collections, stories) under a warm, hand-illustrated visual " +
    "identity inspired by traditional cookbooks."
  ),
  para(
    "The application is built on a modern, decoupled architecture: a React + Vite single-page frontend " +
    "communicates with a Laravel 12 REST API backed by MongoDB. The stack supports end-to-end authentication " +
    "(email-OTP + Google OAuth), live engagement (likes, comments, polls) with 12-second polling, role-based " +
    "moderation (regular user, moderator, admin), and email notifications via Gmail SMTP."
  ),
  para(
    "This report covers the project's objectives, the complete technology stack, every implemented feature, " +
    "the system architecture, database design, user role hierarchy, security model, deployment plan on Render " +
    "with MongoDB Atlas, and a roadmap for future enhancement."
  ),
];

/* ------------------------------------------------------------------ */
/* 2. OBJECTIVES                                                       */
/* ------------------------------------------------------------------ */
const objectives = [
  h1("2. Objectives"),
  para(
    "CookBook is designed around four core objectives that guided every product decision:"
  ),
  h3("2.1  Recipe discovery that feels like a cookbook, not a search engine"),
  bullet("A pantry-aware feed that surfaces recipes the user can cook tonight with what's already at home."),
  bullet("A personalised \"For You\" rail that learns from likes, saves, and views — but never feels algorithmically cold."),
  bullet("A dedicated Explore page with filter chips (Under 30 min, Easy, Vegetarian, Vegan) and instant search."),
  h3("2.2  Community without the noise"),
  bullet("Six post types — text, photo, recipe-share, quote, poll, repost — covering every way a home cook might want to share."),
  bullet("Real-time engagement: likes and comments propagate to other viewers within ~12 seconds via polling."),
  bullet("Following-first ordering: posts from cooks you follow rise to the top of the feed."),
  h3("2.3  Trustworthy moderation"),
  bullet("A three-tier user hierarchy: regular user, moderator, admin — each with strictly scoped permissions."),
  bullet("Full reporting flow: any user can flag a recipe; moderators see flagged content in a queue."),
  bullet("Two-stage moderation actions: temporarily hide (reversible) and permanently remove (soft delete)."),
  bullet("Ban and shadow-ban tools for account-level enforcement."),
  h3("2.4  Production-grade authentication"),
  bullet("Email-OTP signup with a three-step wizard: identity → 6-digit code → password."),
  bullet("Google OAuth as an alternative path."),
  bullet("Session-cookie auth with cross-site cookie support for the SPA → API split."),
];

/* ------------------------------------------------------------------ */
/* 3. TECHNOLOGY STACK                                                 */
/* ------------------------------------------------------------------ */
const stack = [
  h1("3. Technology Stack"),
  h2("3.1  Frontend"),
  table(
    ["Layer", "Technology", "Purpose"],
    [
      ["UI framework",   "React 18",                  "Component-based view layer"],
      ["Build tool",     "Vite 6",                    "Dev server, HMR, production bundle"],
      ["Styling",        "Tailwind CSS 3",            "Utility-first CSS with custom palette"],
      ["Animation",      "Framer Motion",             "Page transitions, card hover effects"],
      ["Icons",          "Lucide React",              "Outline icon set across the app"],
      ["Routing",        "React Router v6",           "Client-side routing for the SPA"],
      ["HTTP",           "Native fetch + ApiError",   "Tiny wrapper with credentials & error parsing"],
    ],
    [2400, 2400, 4560]
  ),
  spacer(),
  h2("3.2  Backend"),
  table(
    ["Layer", "Technology", "Purpose"],
    [
      ["Runtime",        "PHP 8.2",                       "Server-side language"],
      ["Framework",      "Laravel 12",                    "REST API, routing, middleware, validation"],
      ["Database",       "MongoDB (cloud Atlas in prod)", "Document store for recipes, users, posts"],
      ["ODM",            "mongodb/laravel-mongodb 5.7",   "Eloquent-style models over BSON"],
      ["Auth",           "Session cookies + Sanctum",     "Stateful SPA authentication"],
      ["OAuth",          "Laravel Socialite",             "Google sign-in"],
      ["Mail",           "Symfony Mailer + Gmail SMTP",   "Contact form + OTP emails"],
      ["Caching",        "Laravel Cache (file driver)",   "OTP storage, rate limits, signup tokens"],
    ],
    [2400, 2800, 4160]
  ),
  spacer(),
  h2("3.3  Infrastructure & DevOps"),
  table(
    ["Concern", "Choice", "Notes"],
    [
      ["Hosting",          "Render",            "Blueprint-driven, two services (web + static)"],
      ["Database hosting", "MongoDB Atlas",     "Free M0 cluster, 0.0.0.0/0 IP allowlist"],
      ["Backend image",    "Docker (PHP 8.2 Alpine)", "Includes the mongodb PHP extension via pecl"],
      ["Frontend hosting", "Static site on Render",    "npm run build → publish dist/"],
      ["Version control",  "Git + GitHub",      "https://github.com/AyushSharma0216/CookBook"],
      ["CI",               "Render auto-deploy", "Build on push to main"],
    ],
    [2400, 2800, 4160]
  ),
];

/* ------------------------------------------------------------------ */
/* 4. FEATURES                                                         */
/* ------------------------------------------------------------------ */
const features = [
  h1("4. Features"),
  h2("4.1  Authentication & Account"),
  h3("Email-OTP signup wizard"),
  bullet("Step 1 — Identity: username + email, validated for uniqueness before any email is sent."),
  bullet("Step 2 — Verify: 6-digit code emailed via Gmail SMTP. 10-minute TTL, 5 wrong-tries lock, 30-second resend cooldown."),
  bullet("Step 3 — Password: password + confirm password. Requires a one-use signup token bound to the verified email."),
  h3("Google OAuth"),
  bullet("Full OAuth2 flow via Laravel Socialite."),
  bullet("Auto-creates a user on first login; reuses on subsequent logins."),
  bullet("Avatar URL pulled from the Google profile."),
  h3("Session management"),
  bullet("Cookie-based session auth (SameSite=None, Secure in production for cross-origin SPA support)."),
  bullet("Bidirectional admin flag sync: emails added/removed from ADMIN_EMAILS config are reflected on the User document on next login."),

  h2("4.2  Recipes"),
  h3("Create, read, update, delete"),
  bullet("Rich recipe form: title, cuisine, category, description, servings, prep/cook time, ingredients (qty/unit/name), steps, tags, dietary flags, allergens."),
  bullet("Photo upload as base64 data URLs, capped at 6 photos per recipe, with client-side resizing to ~1080px JPEG."),
  bullet("Video uploads (base64) capped at 2 clips per recipe to stay under MongoDB's 16MB document limit."),
  bullet("External video URLs (YouTube etc.) supported separately."),
  h3("Engagement"),
  bullet("Like / unlike with denormalised likes_count on the recipe document and liked_recipe_ids on the user document."),
  bullet("1-5 star ratings with per-user my_rating tracking + average rating."),
  bullet("Save / unsave to personal bookmarks."),
  bullet("Photo + text comments persisted on the recipe document. Live updates via 12-second polling."),
  h3("Discovery"),
  bullet("Personalised \"For You\" feed scored on tag affinity, cuisine affinity, creator affinity, popularity, and freshness."),
  bullet("Exploration injection: 10-15% of For You results are intentionally outside the user's preferences for serendipity."),
  bullet("Cuisine browse via round tiles on the Home page."),
  bullet("Live search with debounced typeahead — suggests recipes, tags, and cuisines as the user types."),

  h2("4.3  Community Feed"),
  para("Six post types, all renderable in the unified feed:"),
  table(
    ["Type", "Payload", "Use case"],
    [
      ["post",   "caption (text only)",                    "Tips, observations, status updates"],
      ["photo",  "caption + image (data URL)",             "Sharing what you cooked tonight"],
      ["recipe", "caption + recipe (title, cuisine, ...)", "Promoting a recipe you published"],
      ["quote",  "quote (italic, decorative card)",        "One-line cooking philosophy"],
      ["poll",   "question + options + totalVotes",        "Asking the community to pick a side"],
      ["repost", "thoughts + original (embedded snapshot)","Sharing someone else's post with commentary"],
    ],
    [1600, 3600, 4160]
  ),
  spacer(),
  bullet("Real-time likes: optimistic updates instantly, reconciled with the server."),
  bullet("Real-time comments with text + photo attachment support."),
  bullet("Following-first ordering — posts from cooks you follow rise to the top."),
  bullet("Filter chips: For You / Following — only show posts you care about."),
  bullet("12-second background polling keeps everyone's feed roughly in sync without WebSockets."),

  h2("4.4  Pantry & Cook-from-Pantry"),
  bullet("Personal pantry list: lowercased normalised ingredients stored on the user document."),
  bullet("\"From your pantry\" rail on Home: matches recipes by ingredient name with coverage ≥ 50% and at least 2 matches."),
  bullet("Each match shows a coverage chip (e.g., \"5/7 on hand\") and lists missing ingredients."),

  h2("4.5  Collections"),
  bullet("Curated lists of recipes (think Pinterest boards) owned by a user."),
  bullet("Public or private; private collections hidden from non-owners."),
  bullet("Follow other users' collections; followed collections appear in your feed."),

  h2("4.6  Stories"),
  bullet("24-hour auto-expiring cooking moments (Instagram-style)."),
  bullet("Story bar on Home; tap to open a full-screen story viewer with view tracking."),

  h2("4.7  Notifications"),
  bullet("In-app notification bell with unread badge."),
  bullet("Notifications generated for: new followers, new comments on your content, mentions, admin actions (ban, warn, recipe removed)."),
  bullet("Mark-as-read per notification or bulk mark-all-read."),

  h2("4.8  Admin Dashboard"),
  bullet("Stats overview: total users, recipes, posts, growth charts."),
  bullet("User management: search, filter by status (banned, flagged, shadow-banned), ban / unban / shadow-ban / warn / send notification."),
  bullet("Recipe management: feature, pin, soft-hide (temporary, reversible), soft-remove (permanent), bulk delete."),
  bullet("Community moderation: review reported posts, delete stories, manage tips."),
  bullet("Kitchen Tip of the Day: CRUD for the daily tip surfaced on Home."),
  bullet("Audit log: every admin action recorded with actor, target, and timestamp."),

  h2("4.9  Moderation Tools"),
  bullet("Report system: any user can flag any recipe; reason + optional description."),
  bullet("Auto-hide threshold: recipe is hidden from public feeds after N pending reports."),
  bullet("Three-action moderation queue per report: dismiss (this report only), clear all on this recipe, or remove (and notify author)."),
  bullet("Temporary hide with reversible Restore action — owner is notified at each transition."),

  h2("4.10  Account Restrictions"),
  bullet("Full ban: login is refused with a popup modal explaining the ban; existing sessions are kicked on next request."),
  bullet("Shadow ban: user can browse and like, but posting / commenting silently fails (the server returns a fake success without persisting). Classic shadow-ban behavior."),
  bullet("Both states are tracked in audit log with optional reason."),

  h2("4.11  Contact Form"),
  bullet("Public POST /api/contact, validated server-side and rate-limited to 5 submissions per hour per IP."),
  bullet("Honeypot field to silently drop bot submissions."),
  bullet("Mails sent via Gmail SMTP to a configurable destination address; Reply-To header points at the submitter for easy reply."),
];

/* ------------------------------------------------------------------ */
/* 5. SYSTEM ARCHITECTURE                                              */
/* ------------------------------------------------------------------ */
const architecture = [
  h1("5. System Architecture"),
  h2("5.1  High-level architecture"),
  para(
    "CookBook follows a decoupled SPA + REST API model. The frontend is a Vite-built React single-page " +
    "application served as static assets. It communicates with a stateless Laravel backend over JSON HTTP, " +
    "with session cookies carried via credentials: 'include' on each request."
  ),
  para("The architecture is best understood in three tiers:"),
  table(
    ["Tier", "Responsibility", "Communication"],
    [
      ["Presentation",  "React SPA — UI, routing, optimistic state",
        "HTTPS to backend, secure session cookies"],
      ["Application",   "Laravel REST API — auth, validation, business logic, moderation",
        "Eloquent ODM queries to MongoDB; SMTP for mail"],
      ["Persistence",   "MongoDB document store — flexible schema for nested arrays (ingredients, steps, comments, etc.)",
        "Direct driver connection (BSON over TCP)"],
    ],
    [1800, 3500, 4060]
  ),
  spacer(),
  h2("5.2  Request lifecycle"),
  para("A typical authenticated request (e.g., adding a comment to a recipe):"),
  bullet("1. React calls api.addRecipeComment(id, { text, image }) — appends optimistically to local state."),
  bullet("2. Browser sends POST /api/recipes/{id}/comments with credentials: 'include' (the session cookie)."),
  bullet("3. Vite dev proxy (in dev) or CORS layer (in prod) forwards to Laravel on port 8000."),
  bullet("4. EnsureSession middleware reads user_id from the session, GuardsAccountAccess checks ban/shadow-ban."),
  bullet("5. RecipeController::addComment validates payload, appends to recipe.comments array, saves the document."),
  bullet("6. Response includes the canonical comment (with real ObjectId + ISO timestamp)."),
  bullet("7. Frontend swap-or-merge logic replaces the temporary optimistic entry with the server's version."),
  bullet("8. 12-second polling tick brings the same comment to every other viewer of that recipe."),
  h2("5.3  Folder structure"),
  table(
    ["Path", "Purpose"],
    [
      ["src/pages/",                "React page components (Home, Recipes, Community, etc.)"],
      ["src/components/",           "Reusable UI components (Navbar, BannedModal, RecipePhotoSlider)"],
      ["src/lib/api.js",            "Centralised API helpers with ApiError class"],
      ["src/lib/auth.jsx",          "AuthProvider + useAuth hook"],
      ["backend/app/Models/",       "Eloquent models (User, Recipe, CommunityPost, etc.)"],
      ["backend/app/Http/Controllers/", "REST endpoints grouped by domain"],
      ["backend/app/Http/Middleware/",  "Session, admin, moderator, not-admin guards"],
      ["backend/app/Services/",     "Business logic (NotificationService, RecipeModerationService, PreferenceService)"],
      ["backend/routes/api.php",    "All API routes in one file"],
      ["backend/database/seeders/", "Real cook accounts + 30 recipes + 20 posts seeders"],
    ],
    [3800, 5560]
  ),
];

/* ------------------------------------------------------------------ */
/* 6. DATABASE SCHEMA                                                  */
/* ------------------------------------------------------------------ */
const schema = [
  h1("6. Database Schema"),
  para(
    "MongoDB's flexible document model maps naturally onto the project's domain. Nested arrays (ingredients, " +
    "steps, comments, ratings, liked_by) live directly on parent documents — no joins needed for the typical read."
  ),
  h2("6.1  Collections"),
  table(
    ["Collection", "Document shape (key fields)"],
    [
      ["users",
        "username, email, password (hashed), avatar_url, bio, location, quote, about, " +
        "favorite_tools[], obsessed_with, pantry_ingredients[], saved_recipe_ids[], " +
        "liked_recipe_ids[], following_user_ids[], followers_count, following_count, " +
        "is_admin, is_banned, ban_reason, shadow_banned, mod_notes[], warning_count, last_seen_at"],
      ["recipes",
        "user_id, author_username, author_avatar_url, title, cuisine, category, description, " +
        "servings, prep_time, cook_time, ingredients[{qty, unit, name}], steps[], photos[], " +
        "videos[], video_urls[], tags[], dietary[], difficulty, allergens[], likes_count, " +
        "ratings[{user_id, score}], comments[{author, text, image, user_id, created_at}], " +
        "report_count, moderation_status (active|flagged|hidden|admin_hidden|removed), " +
        "featured, featured_at, pinned"],
      ["community_posts",
        "user_id, author_username, author_avatar_url, kind (post|photo|recipe|quote|poll|repost), " +
        "post {kind-specific payload + comments[] + likes + liked_by[] + reactors[]}"],
      ["collections",
        "user_id, title, description, recipe_ids[], cover_image, is_private, " +
        "followers_count, follower_ids[]"],
      ["stories",
        "user_id, author_username, image, caption, viewers[{user_id, viewed_at}], " +
        "reactions[{user_id, emoji}], expires_at (auto-cleanup after 24h)"],
      ["notifications",
        "user_id, actor_id, actor_username, actor_avatar_url, type (recipe|comment|follow|admin), " +
        "message, link, target_id, read, created_at"],
      ["reports",
        "reporter_id, recipe_id, reason, description, status (pending|dismissed|reviewed|removed), " +
        "reviewed_by, reviewed_at"],
      ["kitchen_tips",
        "body, attribution, active, created_by_admin_id"],
      ["user_preferences",
        "user_id, tag_weights{}, cuisine_weights{}, creator_weights{}, total_weight, last_updated"],
      ["admin_actions",
        "actor_id, action, target_type, target_id, metadata{}, created_at — full audit log"],
    ],
    [2200, 7160]
  ),
  spacer(),
  h2("6.2  Why MongoDB for this project"),
  bullet("Recipes have variable nesting depth (1-15 ingredients, 1-12 steps, 0-N comments). A document model avoids the rigid JOIN gymnastics SQL would require."),
  bullet("Comments and likes live inline on the parent post / recipe — one read fetches the entire object, ideal for the read-heavy feed pattern."),
  bullet("Schema-free fields (favorite_tools, mod_notes, ingredients) evolve without migrations."),
  bullet("Atlas free tier (M0) is enough to ship the project; sharding can be added later if scale demands."),
];

/* ------------------------------------------------------------------ */
/* 7. USER ROLES                                                       */
/* ------------------------------------------------------------------ */
const roles = [
  h1("7. User Roles & Permissions"),
  para(
    "CookBook implements a three-tier role hierarchy. Each role's permissions are enforced at the " +
    "middleware layer; the frontend gates UI but is treated as cosmetic — backend re-verifies on every request."
  ),
  table(
    ["Capability",                        "Regular user", "Moderator", "Admin"],
    [
      ["Browse / search recipes & posts",  "Yes",          "Yes",       "Yes"],
      ["Publish recipes & community posts", "Yes",         "Yes",       "No (admin = read-only on user surface)"],
      ["Like / comment / save",            "Yes",          "Yes",       "No"],
      ["Report content",                   "Yes",          "Yes",       "N/A"],
      ["Resolve reports (dismiss/clear)",  "No",           "Yes",       "Yes"],
      ["Temporarily hide a recipe",        "No",           "Yes",       "Yes"],
      ["Remove a recipe (soft delete)",    "No",           "Yes",       "Yes"],
      ["Ban / shadow-ban a user",          "No",           "No",        "Yes"],
      ["Feature / pin recipes",            "No",           "No",        "Yes"],
      ["Send broadcast notifications",     "No",           "No",        "Yes"],
      ["View audit log",                   "No",           "No",        "Yes"],
      ["Access /admin/* routes",           "No",           "No",        "Yes"],
    ],
    [3760, 1840, 1840, 1920]
  ),
  spacer(),
  bullet("Admins are defined by an ADMIN_EMAILS allowlist in environment config. The is_admin flag on the user document is auto-synced both ways on each login."),
  bullet("Moderators are defined by username in MODERATOR_USERNAMES. The is_moderator flag is computed at request time."),
  bullet("Admin sessions are auto-redirected to /admin if they wander onto user routes (AdminScopeGuard); backend write routes are independently gated with EnsureNotAdmin middleware."),
];

/* ------------------------------------------------------------------ */
/* 8. SECURITY                                                         */
/* ------------------------------------------------------------------ */
const security = [
  h1("8. Security Measures"),
  h2("8.1  Authentication"),
  bullet("Passwords hashed with bcrypt at cost 12 (Laravel default)."),
  bullet("Email-OTP verification before account creation prevents fake-email sign-ups."),
  bullet("Cryptographically random 6-digit codes via PHP's random_int() (CSPRNG)."),
  bullet("OTP rate limiting: 3 send attempts per email per 10 minutes."),
  bullet("Brute-force protection: 5 wrong OTP attempts burns the code; user must request a new one."),
  bullet("Signup tokens are 48-character random strings, one-use, 15-minute TTL."),

  h2("8.2  Authorization"),
  bullet("Layered middleware: session.auth → not-admin → not-banned → role-specific guards (admin, moderator)."),
  bullet("Frontend role checks (isAdmin) are cosmetic; backend independently verifies on every protected route."),
  bullet("Ban / shadow-ban state checked via GuardsAccountAccess trait on every write endpoint."),

  h2("8.3  Input validation"),
  bullet("Laravel form-request validation on every endpoint with explicit allow-lists."),
  bullet("Photo uploads capped at ~2MB per image, max 6 per recipe."),
  bullet("Comment text capped at 1500 chars; descriptions, titles, etc. have explicit max lengths."),
  bullet("Honeypot field on the contact form silently drops bot submissions without burning rate limits."),

  h2("8.4  Session & cookie security"),
  bullet("SameSite=None + Secure=true in production so cross-origin SPA → API requests work safely over HTTPS."),
  bullet("Sanctum stateful domains explicitly listed."),
  bullet("Cookie-based session driver in production — no filesystem dependency on ephemeral container disks."),

  h2("8.5  Secret management"),
  bullet("No secrets in the GitHub repo. .env files are gitignored; .env.example files document required vars with empty placeholders."),
  bullet("Render dashboard stores production secrets encrypted at rest; injected as environment variables at container start."),
  bullet("APP_KEY auto-generated by Render at first deploy via generateValue: true in render.yaml."),

  h2("8.6  Moderation safeguards"),
  bullet("Reports tracked with full audit trail (reporter_id, reviewed_by, reviewed_at)."),
  bullet("Bans audit-logged with reason and timestamp."),
  bullet("Recipes soft-removed (moderation_status = removed) rather than hard-deleted, preserving recovery."),
  bullet("Shadow-banned users see a fake-success response, never a 403 — they can't tell they're restricted."),
];

/* ------------------------------------------------------------------ */
/* 9. DEPLOYMENT                                                       */
/* ------------------------------------------------------------------ */
const deployment = [
  h1("9. Deployment Plan"),
  h2("9.1  Topology"),
  table(
    ["Service",           "Platform",         "Build"],
    [
      ["Frontend (React)", "Render Static Site","npm ci && npm run build → publish dist/"],
      ["Backend (Laravel)","Render Web Service (Docker)","Dockerfile installs PHP 8.2 + mongodb extension"],
      ["Database",         "MongoDB Atlas (free M0)","Cluster + DB user; 0.0.0.0/0 IP allowlist"],
      ["Mail",             "Gmail SMTP (App Password)", "smtp.gmail.com:587 with 16-char app password"],
      ["OAuth",            "Google Cloud OAuth 2.0",    "Authorized redirect URI updated to prod URL"],
    ],
    [2400, 3200, 3760]
  ),
  spacer(),
  h2("9.2  Render Blueprint"),
  para(
    "A render.yaml at the repo root declares both services. After pushing to GitHub, the user creates a " +
    "Blueprint deployment in the Render dashboard which auto-provisions both services in one click."
  ),
  bullet("Secrets are marked sync: false in render.yaml, requiring manual entry in the Render dashboard."),
  bullet("Non-secret config (MAIL_PORT, MAIL_MAILER, BCRYPT_ROUNDS, etc.) baked into the blueprint."),
  bullet("APP_KEY auto-generated by Render on first deploy."),
  bullet("Health check path /up (Laravel 11+ built-in) monitors uptime."),

  h2("9.3  Dockerfile highlights"),
  bullet("Base image: php:8.2-cli-alpine for a small footprint."),
  bullet("Builds the mongodb PHP extension via pecl install mongodb."),
  bullet("Multi-stage composer copy: production install only, then dump-autoload."),
  bullet("Runtime command: php artisan config:cache && route:cache && serve --host=0.0.0.0 --port=$PORT."),

  h2("9.4  Production gotchas addressed"),
  bullet("Session driver switched to cookie (Render free disk is ephemeral; file sessions would log out users every cold start)."),
  bullet("SameSite=None + Secure=true cookies for cross-origin SPA auth."),
  bullet("Vite VITE_LARAVEL_URL set on the frontend service so OAuth redirects point at the live backend."),
  bullet("Google OAuth Authorized Redirect URI must be updated to https://cookbook-api.onrender.com/api/auth/google/callback after first deploy."),

  h2("9.5  Repository"),
  para("Source code is hosted at https://github.com/AyushSharma0216/CookBook with the main branch tracking production. Pushes to main trigger an auto-rebuild on Render."),
];

/* ------------------------------------------------------------------ */
/* 10. FUTURE SCOPE                                                    */
/* ------------------------------------------------------------------ */
const future = [
  h1("10. Future Scope"),
  para("Several enhancements are planned to deepen the product over time:"),
  h3("10.1  Real-time via WebSockets"),
  bullet("Replace the 12-second polling for comments / likes with Laravel Reverb or Pusher channels."),
  bullet("Sub-second delivery and lower request volume."),

  h3("10.2  Editorial features"),
  bullet("Wire up the existing featured flag to a public \"Editor's Picks\" rail on Home."),
  bullet("Weekly cooking challenges with leaderboards."),

  h3("10.3  Recipe scaling & shopping list"),
  bullet("Interactive servings stepper that auto-recalculates ingredient quantities."),
  bullet("Add-to-grocery-list button that aggregates ingredients across saved recipes minus the pantry."),

  h3("10.4  Search & discovery"),
  bullet("Full-text search via Atlas Search or Meilisearch."),
  bullet("Recipe similarity recommendations (\"if you liked X, try Y\")."),

  h3("10.5  Internationalisation"),
  bullet("Multi-language support starting with Hindi and Tamil."),
  bullet("Unit conversion between metric / imperial."),

  h3("10.6  Mobile app"),
  bullet("React Native or Expo client sharing the existing API."),
  bullet("Push notifications for new comments, follower activity, and weekly tip."),

  h3("10.7  Monetisation (optional)"),
  bullet("Tip-the-cook flow (Stripe / Razorpay) for creator support."),
  bullet("Cookbook collections as paid downloadable PDFs."),
];

/* ------------------------------------------------------------------ */
/* 11. CONCLUSION                                                      */
/* ------------------------------------------------------------------ */
const conclusion = [
  h1("11. Conclusion"),
  para(
    "CookBook demonstrates an end-to-end web application built with modern, production-grade tooling. " +
    "The combination of React + Vite for a fast, animated frontend and Laravel 12 + MongoDB for a flexible, " +
    "document-shaped backend lets the project hit the sweet spot between developer ergonomics and feature breadth."
  ),
  para(
    "The platform delivers on every objective set out in Section 2: a personalised recipe library that learns " +
    "from user behaviour, a multi-format community feed with live engagement, trustworthy moderation tools with " +
    "audit logging, and production-grade authentication via email-OTP and Google OAuth."
  ),
  para(
    "Every layer of the stack — from the OAuth flow to the ban modal, from the typeahead search to the recipe " +
    "rail, from the Dockerfile to the Render blueprint — was built with intention. The code is shipped to " +
    "GitHub, the deployment plan is documented, and the future roadmap leaves clear hooks for the next phase."
  ),
  para(
    "CookBook is, in the end, the kind of app the team wanted to use themselves — a home for home cooks, " +
    "by home cooks."
  ),
  spacer(),
  new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 360 },
    children: [new TextRun({ text: "— End of Report —", font: FONT, size: 22, italics: true, color: MUTED })],
  }),
];

/* ------------------------------------------------------------------ */
/* BUILD DOCUMENT                                                      */
/* ------------------------------------------------------------------ */
const doc = new Document({
  creator: "CookBook Team",
  title: "CookBook — Project Report",
  description: "Comprehensive project report for the CookBook web application",
  styles: {
    default: { document: { run: { font: FONT, size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 32, bold: true, color: FOREST },
        paragraph: { spacing: { before: 360, after: 180 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 26, bold: true, color: EMBER },
        paragraph: { spacing: { before: 240, after: 120 }, outlineLevel: 1 } },
      { id: "Heading3", name: "Heading 3", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { font: FONT, size: 23, bold: true, color: BLACK },
        paragraph: { spacing: { before: 180, after: 100 }, outlineLevel: 2 } },
    ],
  },
  numbering: {
    config: [
      { reference: "bullets",
        levels: [
          { level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 540, hanging: 280 } } } },
          { level: 1, format: LevelFormat.BULLET, text: "◦", alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 1080, hanging: 280 } } } },
        ] },
    ],
  },
  sections: [
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840 },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            alignment: AlignmentType.RIGHT,
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "DDE3DC", space: 4 } },
            children: [
              new TextRun({ text: "CookBook · Project Report", font: FONT, size: 18, color: MUTED }),
            ],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            border: { top: { style: BorderStyle.SINGLE, size: 6, color: "DDE3DC", space: 4 } },
            children: [
              new TextRun({ text: "Page ", font: FONT, size: 18, color: MUTED }),
              new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: MUTED }),
              new TextRun({ text: " of ", font: FONT, size: 18, color: MUTED }),
              new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 18, color: MUTED }),
            ],
          })],
        }),
      },
      children: [
        ...cover,
        ...summary,
        ...objectives,
        ...stack,
        ...features,
        ...architecture,
        ...schema,
        ...roles,
        ...security,
        ...deployment,
        ...future,
        ...conclusion,
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync("CookBook-Project-Report.docx", buffer);
  console.log("Report generated: CookBook-Project-Report.docx (" + buffer.length + " bytes)");
});
