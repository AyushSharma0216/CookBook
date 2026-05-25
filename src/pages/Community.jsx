import { useEffect, useState, useRef, useMemo, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Link, useNavigate, useLocation } from "react-router-dom";
import {
  Menu,
  X,
  Star,
  Users,
  Flame,
  Sparkles,
  Zap,
  MoreHorizontal,
  Image as ImageIcon,
  BookOpen,
  BarChart3,
  Heart,
  MessageCircle,
  Globe,
  Quote,
  Trophy,
  Lightbulb,
  ChefHat,
  Clock,
  ChevronRight,
  ArrowRight,
  Plus,
  Trash2,
  UploadCloud,
  Type as TypeIcon,
  Check,
  Repeat2,
} from "lucide-react";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import Footer from "../components/Footer";
import SearchButton from "../components/SearchButton";
import LoadingPizza from "../components/LoadingPizza";
import FabSpeedDial from "../components/FabSpeedDial";
import StoryBar from "../components/StoryBar";
import StoryViewer from "../components/StoryViewer";
import CreateStoryModal from "../components/CreateStoryModal";
import TipOfTheDay from "../components/TipOfTheDay";
import { pickRecipeCover } from "../lib/recipeCover";
import { BasilLeaf, Tomato } from "../components/FoodIllustrations";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";
import RecipeActionsMenu from "../components/RecipeActionsMenu";
import NotificationBell from "../components/NotificationBell";
import ThemeToggle from "../components/ThemeToggle";
import UserAvatar from "../components/UserAvatar";

/* ------------------------------------------------------------------ */
/* Demo data — Community feed isn't backed by the DB yet              */
/* ------------------------------------------------------------------ */
const FILTER_CHIPS = [
  { key: "for-you",    label: "For you",     icon: Star },
  { key: "following",  label: "Following",   icon: Users },
];


const NAV_LINKS = [
  { label: "Home",      to: "/home" },
  { label: "Recipes",   to: "/recipes" },
  { label: "Community", to: "/community", active: true },
  { label: "About",      to: "/about" },
  { label: "Contact us", to: "/contact" },
];

/* ------------------------------------------------------------------ */
/* PAGE                                                                */
/* ------------------------------------------------------------------ */
export default function Community() {
  const navigate = useNavigate();
  const { user, signOut, loading } = useAuth();
  const [filter, setFilter] = useState("for-you");
  const [mobileNav, setMobileNav] = useState(false);
  const [composeText, setComposeText] = useState("");

  // The whole feed lives in state so likes/comments/poll votes can
  // mutate posts in place. User-created posts are prepended via setFeed.
  // Persisted to localStorage so likes / new comments / votes / new posts
  // survive a page refresh — this is what makes the data feel "real".
  // Start empty — the real feed comes in from /api/community/feed
  // (and any local optimistic posts ride along in localStorage).
  // Bumped to v2 keys so any cache from the old SEED_FEED era (when the
  // page shipped with hardcoded fake posts) is ignored — we now load a
  // clean empty feed and let the API repopulate it.
  const [feed, setFeed]                 = useState(() => loadLS("feed_v2", []));
  const [liked, setLiked]               = useState(() => loadLS("liked_v2", {}));
  const [saved, setSaved]               = useState(() => loadLS("saved_v2", {}));
  const [voted, setVoted]               = useState(() => loadLS("voted_v2", {}));
  const [openComments, setOpenComments] = useState({});                        // ephemeral, not saved

  const followingSet = useMemo(() => {
    const names = user?.following_usernames || [];
    return new Set(names.map((h) => String(h).toLowerCase()));
  }, [user?.following_usernames]);

  const isFollowedAuthor = useCallback(
    (item) => {
      const h = String(item.handle || item.author || "").toLowerCase();
      return followingSet.has(h);
    },
    [followingSet]
  );

  const displayFeed = useMemo(() => {
    let list = feed;
    if (filter === "following") {
      list = feed.filter(isFollowedAuthor);
    }
    return [...list].sort((a, b) => {
      const af = isFollowedAuthor(a) ? 1 : 0;
      const bf = isFollowedAuthor(b) ? 1 : 0;
      if (bf !== af) return bf - af;
      return 0;
    });
  }, [feed, filter, isFollowedAuthor]);

  // Fetch the community feed from the backend and merge it with whatever
  // is currently in local state. The server is the source of truth for
  // posts it knows about (likes, comments, viewer's `liked` flag); local-
  // only seed posts are preserved underneath.
  //
  // We also preserve any in-flight optimistic comments (id prefixed with
  // `tmp-`) so a poll that lands mid-submit doesn't blink them away.
  const mergeServerFeed = useCallback((apiPosts) => {
    if (!Array.isArray(apiPosts) || apiPosts.length === 0) return;
    setFeed((prev) => {
      const prevById = new Map(prev.map((p) => [p.id, p]));
      const merged = apiPosts.map((server) => {
        const local = prevById.get(server.id);
        if (!local) return server;
        const serverIds = new Set(
          (server.comments || []).map((c) => c.id).filter(Boolean)
        );
        const pendingLocal = (local.comments || []).filter(
          (c) =>
            typeof c.id === "string" &&
            c.id.startsWith("tmp-") &&
            !serverIds.has(c.id)
        );
        return {
          ...server,
          comments: [...(server.comments || []), ...pendingLocal],
        };
      });
      const ids = new Set(apiPosts.map((p) => p.id));
      const rest = prev.filter((p) => !ids.has(p.id));
      return [...merged, ...rest];
    });
    // Reconcile per-viewer like state from the server. We only touch
    // keys the server actually returned so we don't clobber seed posts.
    setLiked((prev) => {
      const next = { ...prev };
      let changed = false;
      for (const p of apiPosts) {
        if (typeof p.liked === "boolean" && next[p.id] !== p.liked) {
          next[p.id] = p.liked;
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  useEffect(() => {
    let alive = true;
    let timer = null;

    async function tick() {
      try {
        const data = await api.communityFeed();
        if (!alive) return;
        mergeServerFeed(data.posts || []);
      } catch {
        /* network blip — try again next tick */
      }
    }

    // Initial load + polling for "live-ish" updates. We pause when the
    // tab isn't visible so we don't burn requests on a hidden tab.
    tick();
    function start() {
      if (timer) return;
      timer = setInterval(tick, 12_000);
    }
    function stop() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }
    function onVisibility() {
      if (document.visibilityState === "visible") {
        tick();
        start();
      } else {
        stop();
      }
    }
    start();
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      alive = false;
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [user?.id, mergeServerFeed]);

  // Persist changes to localStorage. Tiny payload (~50 KB) so this is fine.
  useEffect(() => saveLS("feed_v2",  feed),  [feed]);
  useEffect(() => saveLS("liked_v2", liked), [liked]);
  useEffect(() => saveLS("saved_v2", saved), [saved]);
  useEffect(() => saveLS("voted_v2", voted), [voted]);

  // The modal carries the initial tab so clicking a specific compose
  // action ("Photo" / "Recipe" / "Poll") jumps straight to that type.
  const [createOpen, setCreateOpen] = useState(false);
  const [createTab, setCreateTab]   = useState("post");

  // LinkedIn-style repost. `repostSource` is the item being re-shared
  // (either a community feed item or a synthesized one from a recipe
  // page). null = modal closed.
  const [repostSource, setRepostSource] = useState(null);

  function openRepost(item) {
    if (!user) {
      navigate("/login");
      return;
    }
    setRepostSource(item);
  }

  function handleRepostSubmit(thoughts) {
    if (!repostSource) return;
    // If the source is itself a repost, hop straight to the underlying
    // original so we don't build LinkedIn-style "repost of a repost"
    // matryoshka dolls. We still surface the immediate sharer as a
    // tiny attribution line.
    const original =
      repostSource.kind === "repost" && repostSource.original
        ? repostSource.original
        : repostSource;
    const viaSharer =
      repostSource.kind === "repost"
        ? repostSource.author
        : null;

    const newPost = {
      id: `u-${Date.now()}`,
      kind: "repost",
      author: user?.username || "you",
      handle: user?.username || "you",
      avatar: user?.avatar_url || null,
      when: "just now",
      created_at: new Date().toISOString(),
      thoughts: (thoughts || "").trim() || null,
      original,
      viaSharer,
      likes: 0,
      comments: [],
    };
    setFeed((prev) => [newPost, ...prev]);
    setRepostSource(null);
  }

  // -------- STORIES wiring --------
  const [storyViewerStart, setStoryViewerStart] = useState(null);
  const [createStoryOpen, setCreateStoryOpen]   = useState(false);
  const [storyRefreshKey, setStoryRefreshKey]   = useState(0);
  const [storyBuckets, setStoryBuckets]         = useState([]);

  function handleOpenStoryViewer(idx) {
    setStoryBuckets(window.__cookbookStoryBuckets || []);
    setStoryViewerStart(idx);
  }

  // Listen for the global "open story editor" event the speed-dial
  // dispatches. preventDefault() claims it so the dial doesn't navigate.
  useEffect(() => {
    function onOpenStory(e) {
      e.preventDefault?.();
      setCreateStoryOpen(true);
    }
    window.addEventListener("cookbook:openStory", onOpenStory);
    return () => window.removeEventListener("cookbook:openStory", onOpenStory);
  }, []);

  function openCreate(tab) {
    if (typeof tab === "string") setCreateTab(tab);
    else setCreateTab("post");
    setCreateOpen(true);
  }

  // When the user clicks the speed-dial FAB on another page, we
  // navigate here with location.state.compose = "post" | "story". On
  // arrival we auto-open the right modal, then clear the state so a
  // back-navigation doesn't re-open it.
  const location = useLocation();
  useEffect(() => {
    const compose = location.state?.compose;
    if (compose === "story") {
      setCreateStoryOpen(true);
      window.history.replaceState({}, "", location.pathname);
    } else if (compose) {
      openCreate(compose);
      window.history.replaceState({}, "", location.pathname);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  async function handleNewPost(post) {
    const withId = { ...post, id: post.id || `u-${Date.now()}` };
    setFeed((prev) => [withId, ...prev]);
    setCreateOpen(false);
    if (!user) return;
    try {
      const res = await api.createCommunityPost({
        kind: post.kind,
        post: withId,
      });
      if (res?.post) {
        setFeed((prev) => [
          res.post,
          ...prev.filter((p) => p.id !== withId.id),
        ]);
      }
    } catch {
      /* keep optimistic post */
    }
  }

  /* ---------- interactions ---------- */
  function toggleLike(id) {
    // CRITICAL: don't nest setFeed inside setLiked's updater. React
    // StrictMode invokes state updaters twice in development to catch
    // impure logic — nesting one setter inside the other would then fire
    // twice and bump the like count by 2 per click. We compute the
    // delta from the *current* liked state and dispatch both setters
    // independently.
    const wasLiked = !!liked[id];
    const delta = wasLiked ? -1 : 1;
    setLiked((s) => ({ ...s, [id]: !wasLiked }));
    setFeed((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, likes: Math.max(0, (p.likes || 0) + delta) }
          : p
      )
    );

    // Persist to the backend. The server is the source of truth, so
    // we reconcile both the count and the viewer's `liked` flag when
    // the response comes back. A 404 just means this is a local seed
    // post that doesn't exist server-side — we keep the optimistic
    // update so the UI still feels responsive.
    if (!user) return;
    api
      .togglePostLike(id)
      .then((res) => {
        if (!res) return;
        if (typeof res.liked === "boolean") {
          setLiked((s) => ({ ...s, [id]: res.liked }));
        }
        if (typeof res.likes === "number") {
          setFeed((prev) =>
            prev.map((p) =>
              p.id === id ? { ...p, likes: res.likes } : p
            )
          );
        }
      })
      .catch(() => {
        /* leave the optimistic state in place */
      });
  }

  function toggleSave(id) {
    setSaved((s) => ({ ...s, [id]: !s[id] }));
  }

  function toggleComments(id) {
    setOpenComments((s) => ({ ...s, [id]: !s[id] }));
  }

  function addComment(id, text, image) {
    const trimmed = (text || "").trim();
    if (!trimmed && !image) return;
    // Optimistic append — tagged with a tempId so we can swap in the
    // server's canonical version (with the real id + created_at) once
    // the request resolves.
    const tempId = `tmp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newComment = {
      id: tempId,
      author: user?.username || "you",
      handle: user?.username || "you",
      avatar: user?.avatar_url || null,
      text: trimmed,
      image: image || null,
      when: "just now",
      created_at: new Date().toISOString(),
      mine: true,
    };
    setFeed((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, comments: [...(p.comments || []), newComment] }
          : p
      )
    );

    // Persist to the backend so every viewer sees this comment. We
    // swap our optimistic comment for the server's so the id and
    // timestamp match what other clients will see on their next poll.
    if (!user) return;
    api
      .addPostComment(id, { text: trimmed, image: image || null })
      .then((res) => {
        if (!res?.comment) return;
        const serverComment = { ...res.comment, mine: true };
        setFeed((prev) =>
          prev.map((p) => {
            if (p.id !== id) return p;
            const existing = p.comments || [];
            // If polling raced ahead and already brought in our server
            // comment, just drop the optimistic placeholder so we don't
            // end up with the same comment twice.
            const alreadyHasServer = existing.some(
              (c) => c.id && c.id === serverComment.id
            );
            const list = alreadyHasServer
              ? existing.filter((c) => c.id !== tempId)
              : existing.map((c) => (c.id === tempId ? serverComment : c));
            return { ...p, comments: list };
          })
        );
      })
      .catch(() => {
        /* keep the optimistic comment so the user's text isn't lost */
      });
  }

  function votePoll(id, optionIdx) {
    if (voted[id] != null) return; // already voted — locked
    setVoted((v) => ({ ...v, [id]: optionIdx }));
    setFeed((prev) =>
      prev.map((p) => {
        if (p.id !== id || p.kind !== "poll") return p;
        // Reconstruct integer vote counts from the original (pct, total),
        // bump the picked option by one, recompute new percentages.
        const oldTotal = p.totalVotes || 0;
        const counts = p.options.map((o) =>
          Math.round(((o.pct || 0) / 100) * oldTotal)
        );
        counts[optionIdx] += 1;
        const newTotal = oldTotal + 1;
        const rawPcts = counts.map((c) => (c / newTotal) * 100);
        const floored = rawPcts.map((x) => Math.floor(x));
        let diff = 100 - floored.reduce((s, x) => s + x, 0);
        // Distribute the rounding remainder to the largest remainders first.
        const order = rawPcts
          .map((x, i) => [x - Math.floor(x), i])
          .sort((a, b) => b[0] - a[0])
          .map((p) => p[1]);
        for (let k = 0; k < diff; k++) floored[order[k % order.length]] += 1;
        return {
          ...p,
          totalVotes: newTotal,
          options: p.options.map((o, i) => ({ ...o, pct: floored[i] })),
        };
      })
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <div className="flex flex-col items-center gap-3">
          <LoadingPizza size={64} />
          <p className="text-forest-500/65 font-hand text-lg">
            Gathering the kitchen…
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      {/* ---------- NAVBAR ---------- */}
      <motion.header
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="sticky top-4 z-40 px-4 sm:px-6"
      >
        <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to="/home" className="shrink-0">
            <Logo />
          </Link>

          <ul className="hidden lg:flex items-center gap-7 text-[15px]">
            {NAV_LINKS.map((l) => (
              <li key={l.label}>
                <Link
                  to={l.to}
                  className={`relative transition-colors duration-300 ${
                    l.active
                      ? "text-ember-500"
                      : "text-forest-700 hover:text-ember-500"
                  }`}
                >
                  {l.label}
                  {l.active && (
                    <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 h-[2px] w-5 bg-ember-500 rounded-full" />
                  )}
                </Link>
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2">
            <SearchButton
              variant="pill"
              className="hidden md:inline-flex items-center gap-2 h-10 px-4 rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all text-[12.5px] min-w-[220px]"
            />
            <SearchButton className="md:hidden h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all" />
            <ThemeToggle />
            {user ? <NotificationBell /> : null}
            {user ? (
              <ProfileMenu user={user} onSignOut={signOut} />
            ) : (
              <button
                onClick={() => navigate("/login")}
                className="hidden sm:inline-flex bg-ember-500 hover:bg-ember-600 text-white px-5 py-2.5 rounded-full text-sm font-medium transition-all shadow-soft hover:-translate-y-0.5"
              >
                Sign in
              </button>
            )}
            <button
              aria-label="Menu"
              onClick={() => setMobileNav((o) => !o)}
              className="lg:hidden h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700"
            >
              {mobileNav ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </motion.header>

      {/* ---------- HERO BANNER ---------- */}
      <section className="painted-hero px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl">
          <CommunityBanner />
        </div>
      </section>

      {/* ---------- STORY BAR ---------- */}
      <StoryBar
        onOpenViewer={handleOpenStoryViewer}
        onOpenCreate={() => setCreateStoryOpen(true)}
        refreshKey={storyRefreshKey}
      />

      {/* ---------- FILTER CHIPS ---------- */}
      <section className="px-4 sm:px-6 pt-7">
        <div className="mx-auto max-w-7xl flex items-center gap-2 sm:gap-2.5 overflow-x-auto pb-1 scrollbar-thin">
          {FILTER_CHIPS.map((c) => (
            <FilterChip
              key={c.key}
              chip={c}
              active={filter === c.key}
              onClick={() => setFilter(c.key)}
            />
          ))}
        </div>
      </section>

      {/* ---------- FEED + SIDEBAR ---------- */}
      <section className="px-4 sm:px-6 pt-6 pb-16">
        <div className="mx-auto max-w-7xl grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
          {/* LEFT — FEED */}
          <div className="space-y-5 min-w-0">
            <ComposeBox
              user={user}
              value={composeText}
              onChange={setComposeText}
              onOpenCreate={openCreate}
            />

            {displayFeed.map((item) => (
              <FeedItem
                key={item.id}
                item={item}
                liked={!!liked[item.id]}
                saved={!!saved[item.id]}
                commentsOpen={!!openComments[item.id]}
                pollVote={voted[item.id]}
                currentUser={user}
                onLike={() => toggleLike(item.id)}
                onSave={() => toggleSave(item.id)}
                onToggleComments={() => toggleComments(item.id)}
                onAddComment={(text, image) => addComment(item.id, text, image)}
                onVote={(idx) => votePoll(item.id, idx)}
                onRepost={() => openRepost(item)}
              />
            ))}
          </div>

          {/* RIGHT — STICKY SIDEBAR
              Powered by real data — no hardcoded recipes/creators.
              The previous "Trending recipes / This week's challenge /
              Creators to follow" widgets were all fake fixtures and
              have been replaced by:
                - <TipOfTheDay /> : admin-curated, live
                - <HotThisWeekCard /> : top-liked recipes from /api/recipes
                - <QuickActionsCard /> : working CTAs into the rest
                  of the app (works for signed-in users only) */}
          <aside className="space-y-5 lg:sticky lg:top-24 self-start">
            <TipOfTheDay />
            <HotThisWeekCard />
            {user && <QuickActionsCard onAddStory={() => setCreateStoryOpen(true)} />}
          </aside>
        </div>
      </section>

      {/* ---------- FLORAL FOOTER DIVIDER ---------- */}
      <FloralBottomBand />

      <Footer />

      {/* ---------- FLOATING "+" SPEED DIAL ---------- */}
      {user && (
        <FabSpeedDial
          onAddRecipe={() => navigate("/recipes/new")}
          onAddPost={() => openCreate("post")}
          onAddStory={() => setCreateStoryOpen(true)}
        />
      )}

      {/* ---------- CREATE-POST MODAL ---------- */}
      <AnimatePresence>
        {createOpen && (
          <CreatePostModal
            user={user}
            initialTab={createTab}
            onClose={() => setCreateOpen(false)}
            onSubmit={handleNewPost}
          />
        )}
      </AnimatePresence>

      {/* ---------- STORY VIEWER + CREATOR ---------- */}
      <AnimatePresence>
        {storyViewerStart !== null && (
          <StoryViewer
            buckets={storyBuckets}
            startBucket={storyViewerStart}
            currentUser={user}
            onClose={() => setStoryViewerStart(null)}
            onChange={() => setStoryRefreshKey((k) => k + 1)}
          />
        )}
      </AnimatePresence>
      <CreateStoryModal
        open={createStoryOpen}
        user={user}
        onClose={() => setCreateStoryOpen(false)}
        onCreated={() => {
          setCreateStoryOpen(false);
          setStoryRefreshKey((k) => k + 1);
        }}
      />

      {/* ---------- REPOST MODAL ---------- */}
      <RepostModal
        source={repostSource}
        currentUser={user}
        onClose={() => setRepostSource(null)}
        onSubmit={handleRepostSubmit}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Hero banner — wavy painted forest band with title                  */
/* ------------------------------------------------------------------ */
function CommunityBanner() {
  return (
    <div className="relative overflow-hidden rounded-[2rem]">
      <div className="relative min-h-[260px] sm:min-h-[280px]">
        {/* painted matte forest background with wavy edges */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none select-none"
          viewBox="0 0 1500 320"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="cb-green" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%"   style={{ stopColor: "var(--hero-grad-from)" }} />
              <stop offset="100%" style={{ stopColor: "var(--hero-grad-to)" }} />
            </linearGradient>
            <filter id="cb-grain" x="0" y="0" width="100%" height="100%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.9"
                numOctaves="2"
                seed="21"
              />
              <feColorMatrix
                values="0 0 0 0 0.06
                        0 0 0 0 0.14
                        0 0 0 0 0.11
                        0 0 0 0.55 0"
              />
              <feComposite in2="SourceGraphic" operator="in" />
            </filter>
            <clipPath id="cb-clip" clipPathUnits="userSpaceOnUse">
              <path
                d="
                  M 0,28 C 140,4 290,68 430,30
                  C 580,4 730,70 880,28
                  C 1030,4 1180,60 1320,22
                  C 1400,4 1450,28 1500,16
                  L 1500,300
                  C 1380,322 1240,278 1080,308
                  C 940,328 800,278 640,318
                  C 500,338 360,278 220,318
                  C 110,332 50,302 0,328 Z"
              />
            </clipPath>
          </defs>
          <g clipPath="url(#cb-clip)">
            <rect width="1500" height="320" fill="url(#cb-green)" />
            <rect
              width="1500"
              height="320"
              fill="#243C32"
              filter="url(#cb-grain)"
              opacity="0.7"
            />
          </g>
        </svg>

        {/* left + right decorative food photos */}
        <div className="hidden sm:block absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 w-32 sm:w-44 h-32 sm:h-44 rounded-full overflow-hidden shadow-float ring-2 ring-cream-50/15 z-10">
          <img
            src="https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=400&q=80"
            alt=""
            draggable={false}
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>
        <div className="hidden sm:block absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 w-32 sm:w-44 h-32 sm:h-44 rounded-full overflow-hidden shadow-float ring-2 ring-cream-50/15 z-10">
          <img
            src="https://images.unsplash.com/photo-1556910103-1c02745aae4d?auto=format&fit=crop&w=400&q=80"
            alt=""
            draggable={false}
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>

        {/* basil + tomato floats */}
        <motion.div
          animate={{ y: [0, -8, 0], rotate: [0, 6, 0] }}
          transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
          className="absolute top-6 left-1/2 -translate-x-[170px] sm:-translate-x-[260px] w-9 opacity-80 z-10 hidden sm:block"
        >
          <BasilLeaf />
        </motion.div>
        <motion.div
          animate={{ y: [0, 8, 0], rotate: [0, -8, 0] }}
          transition={{ repeat: Infinity, duration: 7, ease: "easeInOut" }}
          className="absolute bottom-7 left-1/2 translate-x-[140px] sm:translate-x-[240px] w-8 opacity-80 z-10 hidden sm:block"
        >
          <Tomato />
        </motion.div>

        {/* title */}
        <div className="relative z-20 grid place-items-center text-center px-6 py-12 sm:py-14">
          <h1 className="font-serif text-cream-50 text-[2.3rem] sm:text-[3.2rem] leading-[1.05] tracking-tight">
            Community Kitchen
          </h1>
          <p className="mt-3 text-cream-50/75 text-[14.5px] max-w-md">
            See what everyone's cooking tonight.
          </p>
          <svg
            className="mt-3"
            width="120"
            height="18"
            viewBox="0 0 120 18"
            fill="none"
          >
            <path
              d="M 4 10 Q 22 2 42 9 Q 60 18 82 8 Q 102 0 116 10"
              stroke="#EFC34A"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Filter chip                                                         */
/* ------------------------------------------------------------------ */
function FilterChip({ chip, active, onClick }) {
  const Icon = chip.icon;
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 px-4 sm:px-5 h-11 rounded-full text-[13px] font-medium transition-all whitespace-nowrap shrink-0 ${
        active
          ? "bg-forest-700 text-cream-50 shadow-soft"
          : "bg-cream-50 text-forest-700 border border-forest-500/10 hover:border-forest-500/25"
      }`}
    >
      <Icon size={13} className={active ? "text-butter-300" : "text-ember-500"} />
      {chip.label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Compose box                                                         */
/* ------------------------------------------------------------------ */
function ComposeBox({ user, value, onChange, onOpenCreate }) {
  const initial = (user?.username?.[0] || "?").toUpperCase();
  return (
    <div className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 shadow-soft p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="h-11 w-11 rounded-full overflow-hidden shrink-0 ring-1 ring-forest-500/8">
          {user?.avatar_url ? (
            <img
              src={user.avatar_url}
              alt=""
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover pointer-events-none"
            />
          ) : (
            <div className="w-full h-full grid place-items-center bg-gradient-to-br from-ember-400 to-forest-500 text-cream-50 font-serif text-lg">
              {initial}
            </div>
          )}
        </div>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => onOpenCreate?.()}
          placeholder="What's cooking in your kitchen?"
          className="flex-1 h-11 bg-transparent outline-none text-[14px] text-forest-700 placeholder:text-forest-500/55"
        />
      </div>
      <div className="mt-3 flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-1.5">
          <ComposeAction
            icon={ImageIcon}
            label="Photo"
            onClick={() => onOpenCreate?.("photo")}
          />
          <ComposeAction
            icon={BookOpen}
            label="Recipe"
            onClick={() => onOpenCreate?.("recipe")}
          />
          <ComposeAction
            icon={BarChart3}
            label="Poll"
            onClick={() => onOpenCreate?.("poll")}
          />
        </div>
        <button
          onClick={() => onOpenCreate?.()}
          className="px-5 h-10 rounded-full text-[13px] font-medium transition-all bg-forest-700 hover:bg-forest-500 text-cream-50 shadow-soft"
        >
          Post
        </button>
      </div>
    </div>
  );
}

function ComposeAction({ icon: Icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-3 h-9 rounded-full text-[12.5px] text-forest-500/75 hover:bg-cream-100 hover:text-forest-700 transition-colors"
    >
      <Icon size={13} className="text-forest-500/65" />
      {label}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Feed item dispatcher                                                */
/* ------------------------------------------------------------------ */
function FeedItem(props) {
  const { item } = props;
  if (item.kind === "milestone") return <MilestoneCard item={item} />;
  if (item.kind === "post")      return <TextPost {...props} />;
  if (item.kind === "photo")     return <PhotoPost {...props} />;
  if (item.kind === "recipe")    return <RecipeSharePost {...props} />;
  if (item.kind === "quote")     return <QuotePost {...props} />;
  if (item.kind === "poll")      return <PollPost {...props} />;
  if (item.kind === "repost")    return <RepostPost {...props} />;
  return null;
}

/* ------------------------------------------------------------------ */
/* Plain text post (no media)                                         */
/* ------------------------------------------------------------------ */
function TextPost({
  item,
  liked,
  saved,
  commentsOpen,
  currentUser,
  onLike,
  onSave,
  onToggleComments,
  onAddComment,
  onRepost,
}) {
  const commentCount = (item.comments || []).length;
  return (
    <article className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 shadow-soft overflow-hidden">
      <PostHeader item={item} />
      <p className="px-5 sm:px-6 pb-2 text-[14px] text-forest-700 leading-relaxed whitespace-pre-wrap">
        {item.caption}
      </p>
      <PostActionRow
        likes={item.likes}
        liked={liked}
        saved={saved}
        commentCount={commentCount}
        onLike={onLike}
        onSave={onSave}
        onToggleComments={onToggleComments}
        onRepost={onRepost}
      />
      <CommentsThread
        open={commentsOpen}
        comments={item.comments}
        currentUser={currentUser}
        onAddComment={onAddComment}
      />
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Photo post                                                          */
/* ------------------------------------------------------------------ */
function PhotoPost({
  item,
  liked,
  saved,
  commentsOpen,
  currentUser,
  onLike,
  onSave,
  onToggleComments,
  onAddComment,
  onRepost,
}) {
  const baseReactors = item.reactors || [];
  const commentCount = (item.comments || []).length;

  // When YOU like the post your avatar joins the reactor stack at the
  // front. We use a marker entry `{ mine: true, ... }` instead of
  // mutating the underlying reactors array — that way liking & unliking
  // never tangles up the seeded reactor list.
  const reactorEntries = liked
    ? [
        {
          mine: true,
          avatar: currentUser?.avatar_url || null,
          initial: (currentUser?.username?.[0] || "?").toUpperCase(),
        },
        ...baseReactors.slice(0, 3).map((avatar) => ({ avatar })),
      ]
    : baseReactors.slice(0, 4).map((avatar) => ({ avatar }));

  // If you've liked we surface a "Liked by you" hint and bump extras by
  // however many seeded avatars got displaced from the visible stack.
  const displaced = liked ? Math.max(0, baseReactors.length - 3) : 0;
  const extra = (item.extraReactors || 0) + displaced;
  const hasReactors = reactorEntries.length > 0 || extra > 0;
  return (
    <article className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 shadow-soft overflow-hidden">
      <PostHeader item={item} />
      {item.caption && (
        <p className="px-5 sm:px-6 text-[14px] text-forest-700">
          {item.caption}
        </p>
      )}
      {item.image && (
        <div className="mt-4 mx-4 sm:mx-5 rounded-2xl overflow-hidden aspect-[16/10] bg-cream-200">
          <img
            src={item.image}
            alt=""
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>
      )}
      <PostActionRow
        likes={item.likes}
        liked={liked}
        saved={saved}
        commentCount={commentCount}
        onLike={onLike}
        onSave={onSave}
        onToggleComments={onToggleComments}
        onRepost={onRepost}
        trailing={
          hasReactors && (
            <div className="inline-flex items-center -space-x-2">
              {reactorEntries.map((r, i) =>
                r.mine ? (
                  <ReactorTile key="mine" entry={r} ringClass="ring-ember-500" />
                ) : (
                  <ReactorTile key={i} entry={r} />
                )
              )}
              {extra > 0 && (
                <span className="!ml-2 text-[11.5px] text-forest-500/65">
                  +{extra}
                </span>
              )}
            </div>
          )
        }
      />
      {liked && (
        <p className="px-5 sm:px-6 -mt-2 pb-3 text-[11.5px] text-forest-500/65">
          Liked by{" "}
          <span className="text-forest-700 font-medium">you</span>
          {item.likes > 1 && (
            <>
              {" "}and{" "}
              <span className="text-forest-700 font-medium">
                {formatCount((item.likes || 1) - 1)} others
              </span>
            </>
          )}
        </p>
      )}
      <CommentsThread
        open={commentsOpen}
        comments={item.comments}
        currentUser={currentUser}
        onAddComment={onAddComment}
      />
    </article>
  );
}

function ReactorTile({ entry, ringClass = "ring-cream-50" }) {
  if (entry.avatar) {
    return (
      <img
        src={entry.avatar}
        alt=""
        draggable={false}
        loading="lazy"
        referrerPolicy="no-referrer"
        className={`h-7 w-7 rounded-full ring-2 ${ringClass} object-cover pointer-events-none`}
      />
    );
  }
  return (
    <div
      className={`h-7 w-7 rounded-full ring-2 ${ringClass} grid place-items-center bg-gradient-to-br from-ember-400 to-forest-500 text-cream-50 text-[10px] font-serif`}
    >
      {entry.initial || "?"}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Shared action row + comments thread                                */
/* ------------------------------------------------------------------ */
function PostActionRow({
  likes,
  liked,
  commentCount,
  onLike,
  onToggleComments,
  onRepost,
  trailing,
}) {
  return (
    <div className="px-5 sm:px-6 py-4 flex items-center gap-5">
      <ActionButton
        icon={Heart}
        label={formatCount(likes || 0)}
        active={liked}
        activeColor="text-ember-500"
        onClick={onLike}
        fillWhenActive
      />
      <ActionButton
        icon={MessageCircle}
        label={commentCount > 0 ? formatCount(commentCount) : "Comment"}
        onClick={onToggleComments}
      />
      {onRepost && (
        <ActionButton
          icon={Repeat2}
          label="Repost"
          onClick={onRepost}
        />
      )}
      {trailing && <div className="ml-auto">{trailing}</div>}
    </div>
  );
}

function CommentsThread({ open, comments = [], currentUser, onAddComment }) {
  const [text, setText] = useState("");
  const [photo, setPhoto] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  if (!open) return null;

  async function handlePhotoSelect(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const dataUrl = await resizeImage(file, 1200, 0.82);
      setPhoto(dataUrl);
    } catch {
      // Drop silently — user can pick another file.
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!text.trim() && !photo) return;
    onAddComment(text, photo);
    setText("");
    setPhoto(null);
  }

  return (
    <motion.div
      initial={{ height: 0, opacity: 0 }}
      animate={{ height: "auto", opacity: 1 }}
      exit={{ height: 0, opacity: 0 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="overflow-hidden border-t border-forest-500/8 bg-cream-100/50"
    >
      <div className="px-5 sm:px-6 py-4">
        {comments.length === 0 ? (
          <p className="text-[12.5px] text-forest-500/55 italic mb-3">
            Be the first to comment.
          </p>
        ) : (
          <ul className="space-y-3 mb-4 max-h-80 overflow-y-auto pr-1">
            {comments.map((c, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <AuthorAvatar
                  item={c}
                  size="h-8 w-8"
                  textSize="text-[12px]"
                />
                <div className="flex-1 min-w-0">
                  <div className="bg-cream-50 rounded-2xl px-3 py-2 border border-forest-500/6">
                    <div className="text-[12.5px] text-forest-700 font-medium">
                      <AuthorName item={c} />
                      {c.mine && (
                        <span className="ml-1.5 text-[10px] text-ember-500 font-normal">
                          you
                        </span>
                      )}
                    </div>
                    {c.text && (
                      <p className="text-[13px] text-forest-700 leading-snug mt-0.5 whitespace-pre-wrap break-words">
                        {c.text}
                      </p>
                    )}
                    {c.image && (
                      <img
                        src={c.image}
                        alt=""
                        loading="lazy"
                        className="mt-2 rounded-xl max-h-64 w-auto object-cover border border-forest-500/8"
                      />
                    )}
                  </div>
                  <div className="mt-1 text-[10.5px] text-forest-500/55 px-1">
                    <span>{timeAgo(c.created_at) || c.when}</span>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}

        {currentUser ? (
          <form onSubmit={handleSubmit} className="flex items-start gap-2.5">
            <AuthorAvatar
              item={{
                author: currentUser.username,
                handle: currentUser.username,
                avatar: currentUser.avatar_url,
              }}
              size="h-8 w-8"
              textSize="text-[12px]"
            />
            <div className="flex-1 min-w-0 bg-cream-50 rounded-2xl border border-forest-500/10 focus-within:border-ember-500/40 transition-colors">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Add a comment…"
                rows={1}
                className="w-full bg-transparent px-3 py-2 text-[13px] text-forest-700 placeholder:text-forest-500/45 resize-none focus:outline-none"
              />
              {photo && (
                <div className="relative inline-block ml-3 mb-2">
                  <img
                    src={photo}
                    alt=""
                    className="rounded-xl max-h-40 w-auto object-cover border border-forest-500/8"
                  />
                  <button
                    type="button"
                    aria-label="Remove photo"
                    onClick={() => setPhoto(null)}
                    className="absolute -top-2 -right-2 h-6 w-6 grid place-items-center rounded-full bg-forest-700 text-cream-50 shadow-soft hover:bg-forest-500"
                  >
                    <X size={12} />
                  </button>
                </div>
              )}
              <div className="flex items-center justify-between px-2 py-1.5 border-t border-forest-500/8">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[11.5px] text-forest-500 hover:text-ember-500 hover:bg-ember-500/5 transition-colors disabled:opacity-50"
                >
                  <ImageIcon size={13} />
                  {uploading ? "Uploading…" : "Photo"}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
                <button
                  type="submit"
                  disabled={(!text.trim() && !photo) || uploading}
                  className="inline-flex items-center px-3.5 py-1 rounded-full text-[11.5px] font-medium bg-ember-500 text-cream-50 hover:bg-ember-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Post
                </button>
              </div>
            </div>
          </form>
        ) : (
          <p className="text-[12px] text-forest-500/55 italic">
            Sign in to leave a comment.
          </p>
        )}
      </div>
    </motion.div>
  );
}

function profileUsername(item) {
  const raw = item?.handle || item?.author_username || item?.author;
  if (!raw) return null;
  return String(raw).replace(/^@/, "").trim();
}

function profilePath(item) {
  const u = profileUsername(item);
  return u ? `/users/${encodeURIComponent(u)}` : null;
}

function AuthorAvatar({ item, size = "h-11 w-11", textSize = "text-lg" }) {
  const username = profileUsername(item);
  return (
    <UserAvatar
      src={item.avatar || item.avatar_url}
      name={item.author}
      username={username}
      size={size}
      textSize={textSize}
      to={profilePath(item)}
    />
  );
}

function AuthorName({ item, className = "" }) {
  const to = profilePath(item);
  const label = item.author || profileUsername(item) || "Chef";
  if (to) {
    return (
      <Link
        to={to}
        className={`hover:text-ember-500 transition-colors ${className}`}
      >
        {label}
      </Link>
    );
  }
  return <span className={className}>{label}</span>;
}

function PostHeader({ item, nameSuffix = null, trailing = null }) {
  return (
    <div className="px-5 sm:px-6 pt-5 pb-3 flex items-center gap-3">
      <AuthorAvatar item={item} />
      <div className="flex-1 min-w-0 leading-tight">
        <div className="text-[13.5px] text-forest-700 font-medium truncate inline-flex items-center gap-1.5 flex-wrap">
          <AuthorName item={item} />
          {nameSuffix}
          {item.isStory && (
            <span className="inline-flex items-center gap-1 bg-gradient-to-r from-ember-500/15 to-butter-300/30 text-forest-700 px-1.5 py-0.5 rounded-full text-[9.5px] uppercase tracking-wider font-medium ring-1 ring-ember-500/20">
              <Sparkles size={8} className="text-ember-500" />
              story
            </span>
          )}
        </div>
        <div className="mt-0.5 text-[11.5px] text-forest-500/65 inline-flex items-center gap-1.5">
          {timeAgo(item.created_at) || item.when}
          <Globe size={10} className="text-forest-500/55" />
        </div>
      </div>
      {trailing ?? (
        <button
          aria-label="More"
          className="h-8 w-8 grid place-items-center rounded-full text-forest-500/55 hover:text-forest-700 hover:bg-cream-100 transition-all"
        >
          <MoreHorizontal size={15} />
        </button>
      )}
    </div>
  );
}

function ActionButton({
  icon: Icon,
  label,
  active = false,
  activeColor = "text-ember-500",
  onClick,
  fillWhenActive = false,
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 text-[12.5px] transition-colors ${
        active ? activeColor : "text-forest-500/70 hover:text-forest-700"
      }`}
    >
      <Icon size={14} fill={active && fillWhenActive ? "currentColor" : "none"} />
      <span>{label}</span>
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Milestone "X people cooked Y tonight" banner                       */
/* ------------------------------------------------------------------ */
function MilestoneCard({ item }) {
  return (
    <button className="w-full bg-cream-50 rounded-full border border-forest-500/10 shadow-soft px-4 sm:px-5 py-3 flex items-center gap-3 group hover:border-forest-500/25 transition-colors text-left">
      <div className="h-10 w-10 rounded-full overflow-hidden ring-1 ring-forest-500/8 shrink-0">
        <img
          src="https://images.unsplash.com/photo-1551183053-bf91a1d81141?auto=format&fit=crop&w=120&q=80"
          alt=""
          draggable={false}
          loading="lazy"
          className="w-full h-full object-cover pointer-events-none"
        />
      </div>
      <div className="flex-1 min-w-0 text-[13.5px] text-forest-700">
        {item.countLabel}{" "}
        <span className="font-medium">{item.boldLabel}</span>{" "}
        {item.suffix}
      </div>
      <div className="hidden sm:inline-flex items-center -space-x-2 shrink-0">
        {item.avatars.map((src, i) => (
          <img
            key={i}
            src={src}
            alt=""
            draggable={false}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-7 w-7 rounded-full ring-2 ring-cream-50 object-cover pointer-events-none"
          />
        ))}
      </div>
      <ChevronRight
        size={14}
        className="text-forest-500/55 group-hover:translate-x-0.5 transition-transform shrink-0"
      />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Recipe-share post                                                   */
/* ------------------------------------------------------------------ */
function RecipeSharePost({
  item,
  liked,
  saved,
  commentsOpen,
  currentUser,
  onLike,
  onSave,
  onToggleComments,
  onAddComment,
  onRepost,
}) {
  const r = item.recipe;
  const commentCount = (item.comments || []).length;
  const username = profileUsername(item);
  return (
    <article className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 shadow-soft overflow-hidden">
      <PostHeader
        item={item}
        nameSuffix={
          <span className="text-forest-500/65 font-normal"> shared a recipe</span>
        }
        trailing={
          <RecipeActionsMenu
            recipe={{
              id: r.id,
              title: r.title,
              author_username: username,
              author: item.author,
              image: r.image,
              cuisine: r.cuisine,
            }}
          />
        }
      />

      {/* Optional caption from the chef — sits between the header and
          the embedded recipe card so it reads like a sharing note. */}
      {item.caption && (
        <p className="px-5 sm:px-6 -mt-1 mb-3 text-[14px] text-forest-700 leading-relaxed whitespace-pre-wrap">
          {item.caption}
        </p>
      )}

      <div className="mx-4 sm:mx-5 mb-4 rounded-2xl border border-forest-500/8 overflow-hidden grid grid-cols-[1fr_1.4fr] bg-cream-100/50">
        <div className="aspect-square bg-cream-200">
          <img
            src={r.image}
            alt=""
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>
        <div className="p-4 sm:p-5 flex flex-col">
          <h3 className="font-serif text-[1.25rem] text-forest-700 leading-tight">
            {r.title}
          </h3>
          <div className="mt-1.5 text-[11.5px] text-forest-500/65 inline-flex items-center gap-2">
            <span className="inline-flex items-center gap-1">
              <Clock size={10} /> {r.cookTime}
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <ChefHat size={10} /> {r.difficulty}
            </span>
            <span>·</span>
            <span>{r.cuisine}</span>
          </div>
          <p className="mt-2 text-[12.5px] text-forest-500/80 leading-snug">
            {r.description}
          </p>
          <div className="mt-auto pt-3 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-3 text-[12px] text-forest-500/70">
              <ActionButton
                icon={Heart}
                label={formatCount(item.likes || 0)}
                active={liked}
                onClick={onLike}
                fillWhenActive
              />
              <ActionButton
                icon={MessageCircle}
                label={commentCount > 0 ? commentCount : "Comment"}
                onClick={onToggleComments}
              />
              {onRepost && (
                <ActionButton
                  icon={Repeat2}
                  label="Repost"
                  onClick={onRepost}
                />
              )}
            </div>
            <ViewRecipeButton recipe={r} />
          </div>
        </div>
      </div>
      <CommentsThread
        open={commentsOpen}
        comments={item.comments}
        currentUser={currentUser}
        onAddComment={onAddComment}
      />
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Repost — LinkedIn-style. The reposter adds an optional caption on   */
/* top of the original post which is embedded as a compact card.       */
/* ------------------------------------------------------------------ */
function RepostPost({
  item,
  liked,
  saved,
  commentsOpen,
  currentUser,
  onLike,
  onSave,
  onToggleComments,
  onAddComment,
  onRepost,
}) {
  const commentCount = (item.comments || []).length;
  const original = item.original || {};

  return (
    <article className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 shadow-soft overflow-hidden">
      {/* Reposter header — "you reposted" superscript above the name. */}
      <div className="px-5 sm:px-6 pt-3 -mb-1 text-[11.5px] text-forest-500/65 inline-flex items-center gap-1.5">
        <Repeat2 size={12} className="text-ember-500" />
        <span>
          <span className="font-medium text-forest-700">@{item.handle || item.author}</span>{" "}
          reposted{item.viaSharer ? ` · via @${item.viaSharer}` : ""}
        </span>
      </div>
      <PostHeader item={item} />

      {/* Reposter's added thoughts (optional) */}
      {item.thoughts && (
        <p className="px-5 sm:px-6 pb-3 text-[14px] text-forest-700 leading-relaxed whitespace-pre-wrap">
          {item.thoughts}
        </p>
      )}

      {/* Embedded original — bordered card, compact rendering per kind */}
      <div className="mx-4 sm:mx-5 mb-4 rounded-2xl border border-forest-500/12 bg-cream-100/60 overflow-hidden">
        <EmbeddedOriginal original={original} />
      </div>

      <PostActionRow
        likes={item.likes}
        liked={liked}
        saved={saved}
        commentCount={commentCount}
        onLike={onLike}
        onSave={onSave}
        onToggleComments={onToggleComments}
        onRepost={onRepost}
      />
      <CommentsThread
        open={commentsOpen}
        comments={item.comments}
        currentUser={currentUser}
        onAddComment={onAddComment}
      />
    </article>
  );
}

/**
 * Compact rendering of whatever the user reposted. Renders just enough
 * to make the original recognizable inside the bordered card — author
 * line + the main payload (caption / photo thumb / recipe tile / etc.)
 */
function EmbeddedOriginal({ original }) {
  if (!original || !original.kind) {
    return (
      <div className="p-5 text-[13px] text-forest-500/60 italic">
        (original post unavailable)
      </div>
    );
  }

  return (
    <>
      {/* Tiny author row */}
      <div className="flex items-center gap-2.5 px-4 pt-3 pb-2">
        <AuthorAvatar item={original} size="h-8 w-8" textSize="text-[12px]" />
        <div className="min-w-0">
          <AuthorName item={original} className="text-[12.5px] font-medium text-forest-700" />
          <div className="text-[10.5px] text-forest-500/55">
            @{original.handle || profileUsername(original)} · {timeAgo(original.created_at) || original.when || "earlier"}
          </div>
        </div>
      </div>

      {/* Kind-specific payload */}
      {original.kind === "recipe" && original.recipe && (
        <div className="px-4 pb-3 grid grid-cols-[1fr_1.4fr] gap-3 items-stretch">
          <div className="aspect-square rounded-xl overflow-hidden bg-cream-200">
            <img
              src={original.recipe.image}
              alt=""
              loading="lazy"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex flex-col min-w-0">
            <h4 className="font-serif text-[1.05rem] text-forest-700 leading-tight">
              {original.recipe.title}
            </h4>
            <div className="mt-1 text-[11px] text-forest-500/65 inline-flex items-center gap-1.5 flex-wrap">
              <span>{original.recipe.cuisine}</span>
              {original.recipe.cookTime && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={10} /> {original.recipe.cookTime}
                  </span>
                </>
              )}
            </div>
            {original.caption && (
              <p className="mt-1.5 text-[12px] text-forest-500/75 line-clamp-2">
                {original.caption}
              </p>
            )}
          </div>
        </div>
      )}

      {original.kind === "photo" && (
        <>
          {original.image && (
            <div className="aspect-[4/3] bg-cream-200 overflow-hidden">
              <img
                src={original.image}
                alt=""
                loading="lazy"
                className="w-full h-full object-cover"
              />
            </div>
          )}
          {original.caption && (
            <p className="px-4 py-3 text-[13px] text-forest-700 leading-relaxed whitespace-pre-wrap">
              {original.caption}
            </p>
          )}
        </>
      )}

      {original.kind === "post" && (
        <p className="px-4 pb-4 text-[13px] text-forest-700 leading-relaxed whitespace-pre-wrap">
          {original.caption}
        </p>
      )}

      {original.kind === "quote" && (
        <div className="px-5 pb-4 pt-2 relative">
          <Quote size={16} className="text-ember-500/50 mb-1" />
          <p className="font-serif text-[1rem] text-forest-700 leading-snug italic">
            "{original.text || original.caption}"
          </p>
          {original.attribution && (
            <p className="mt-1 text-[11.5px] text-forest-500/65">— {original.attribution}</p>
          )}
        </div>
      )}

      {original.kind === "poll" && (
        <div className="px-4 pb-4">
          <p className="text-[13px] font-medium text-forest-700">
            {original.question || original.caption}
          </p>
          {Array.isArray(original.options) && (
            <ul className="mt-2 space-y-1">
              {original.options.slice(0, 3).map((o, i) => (
                <li
                  key={i}
                  className="text-[12px] text-forest-500/75 px-3 py-1.5 rounded-full bg-cream-50 border border-forest-500/8"
                >
                  {typeof o === "string" ? o : o.label}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {original.kind === "milestone" && (
        <p className="px-4 pb-4 text-[13px] text-forest-700">
          {original.caption || original.title}
        </p>
      )}
    </>
  );
}

/**
 * "View Recipe" button. Three cases:
 *  1. Recipe was picked from the user's own recipes — it carries a real
 *     Mongo `id`, we route directly with <Link>.
 *  2. Recipe came from a seeded community post (Creamy Miso Pasta etc.)
 *     and has no id — on click we hit the search endpoint, look for the
 *     best matching real recipe in the DB by title + cuisine, and
 *     navigate there.
 *  3. No backend match exists — fall back to the home feed so the user
 *     still ends up somewhere useful.
 */
function ViewRecipeButton({ recipe }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);

  if (recipe.id) {
    return (
      <Link
        to={`/recipes/${recipe.id}`}
        className="inline-flex items-center gap-1 bg-forest-700 hover:bg-forest-500 text-cream-50 px-3.5 h-9 rounded-full text-[12.5px] font-medium shadow-soft transition-colors"
      >
        View Recipe
        <ArrowRight size={12} />
      </Link>
    );
  }

  async function handleClick() {
    if (loading) return;
    setLoading(true);
    try {
      const res = await api.suggest(recipe.title || "");
      const list = res?.recipes || [];
      // Prefer a match that also has the same cuisine, otherwise fall
      // back to the top hit.
      const sameCuisine =
        recipe.cuisine &&
        list.find(
          (r) =>
            (r.cuisine || "").toLowerCase() ===
            (recipe.cuisine || "").toLowerCase()
        );
      const target = sameCuisine || list[0];
      if (target?.id) {
        navigate(`/recipes/${target.id}`);
      } else {
        // No real recipe matches — at least surface the home feed.
        navigate("/home");
      }
    } catch {
      navigate("/home");
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={loading}
      className="inline-flex items-center gap-1 bg-forest-700 hover:bg-forest-500 text-cream-50 px-3.5 h-9 rounded-full text-[12.5px] font-medium shadow-soft transition-colors disabled:opacity-70 disabled:cursor-wait"
    >
      {loading ? "Opening…" : "View Recipe"}
      {!loading && <ArrowRight size={12} />}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* Quote post                                                          */
/* ------------------------------------------------------------------ */
function QuotePost({
  item,
  liked,
  saved,
  commentsOpen,
  currentUser,
  onLike,
  onSave,
  onToggleComments,
  onAddComment,
}) {
  const commentCount = (item.comments || []).length;
  return (
    <article className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 shadow-soft overflow-hidden">
      <PostHeader item={item} />
      <div className="mx-4 sm:mx-5 mb-3 rounded-2xl bg-butter-300/15 border border-butter-300/30 px-6 sm:px-8 py-7 relative overflow-hidden">
        <Quote
          size={22}
          className="absolute top-3 left-3 text-ember-500/60"
          fill="currentColor"
        />
        <p className="font-serif italic text-[1.4rem] sm:text-[1.55rem] text-forest-700 leading-snug text-center">
          {item.quote}
        </p>
        <Heart
          size={16}
          className="absolute right-4 bottom-3 text-ember-500"
          fill="currentColor"
        />
      </div>
      <PostActionRow
        likes={item.likes}
        liked={liked}
        saved={saved}
        commentCount={commentCount}
        onLike={onLike}
        onSave={onSave}
        onToggleComments={onToggleComments}
      />
      <CommentsThread
        open={commentsOpen}
        comments={item.comments}
        currentUser={currentUser}
        onAddComment={onAddComment}
      />
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Poll post — real voting that locks in and recomputes percentages   */
/* ------------------------------------------------------------------ */
function PollPost({
  item,
  liked,
  saved,
  commentsOpen,
  pollVote,
  currentUser,
  onLike,
  onSave,
  onToggleComments,
  onAddComment,
  onVote,
}) {
  const voted = pollVote != null;
  const commentCount = (item.comments || []).length;

  return (
    <article className="bg-cream-50 rounded-[1.75rem] border border-forest-500/8 shadow-soft overflow-hidden">
      <PostHeader item={item} />
      <div className="px-5 sm:px-6 pb-1 grid grid-cols-1 sm:grid-cols-[1.4fr_1fr] gap-5">
        <div>
          <h3 className="font-serif text-[1.15rem] text-forest-700 leading-tight">
            {item.question}
          </h3>
          <ul className="mt-3.5 space-y-2">
            {item.options.map((opt, i) => {
              const isPicked = pollVote === i;
              return (
                <li key={opt.label}>
                  <button
                    onClick={() => onVote?.(i)}
                    disabled={voted}
                    className={`w-full relative overflow-hidden rounded-xl border text-left transition-colors ${
                      voted
                        ? "border-forest-500/10 bg-cream-100/80 cursor-default"
                        : "border-forest-500/10 bg-cream-100/80 hover:border-forest-500/25"
                    }`}
                  >
                    <div
                      className={`absolute inset-y-0 left-0 transition-all duration-500 ${
                        isPicked
                          ? "bg-forest-500/35"
                          : voted
                          ? "bg-sage-300/30"
                          : "bg-sage-300/40"
                      }`}
                      style={{ width: `${opt.pct}%` }}
                    />
                    <div className="relative z-10 px-3.5 py-2 flex items-center gap-2.5 text-[12.5px]">
                      <span
                        className={`h-4 w-4 rounded-full grid place-items-center border ${
                          isPicked
                            ? "bg-forest-700 border-forest-700"
                            : "border-forest-500/35"
                        }`}
                      >
                        {isPicked && (
                          <span className="h-1.5 w-1.5 rounded-full bg-cream-50" />
                        )}
                      </span>
                      <span className="text-forest-700">
                        {opt.label}
                        {isPicked && (
                          <span className="ml-1.5 text-[10px] text-ember-500 font-medium">
                            · your vote
                          </span>
                        )}
                      </span>
                      <span className="ml-auto text-forest-500/70 font-medium">
                        {opt.pct}%
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="mt-3 text-[11.5px] text-forest-500/65 inline-flex items-center gap-2">
            <span>{formatCount(item.totalVotes)} votes</span>
            <span>·</span>
            <span>{voted ? "thanks for voting" : "Vote now"}</span>
          </div>
        </div>
        <div className="hidden sm:block rounded-2xl overflow-hidden bg-cream-200">
          <img
            src={item.image}
            alt=""
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover pointer-events-none"
          />
        </div>
      </div>
      <PostActionRow
        likes={item.likes}
        liked={liked}
        saved={saved}
        commentCount={commentCount}
        onLike={onLike}
        onSave={onSave}
        onToggleComments={onToggleComments}
      />
      <CommentsThread
        open={commentsOpen}
        comments={item.comments}
        currentUser={currentUser}
        onAddComment={onAddComment}
      />
    </article>
  );
}

/* ------------------------------------------------------------------ */
/* Sidebar widgets — all driven by real platform data                  */
/* ------------------------------------------------------------------ */

/**
 * "Hot this week" — top-liked recipes from the last 7 days, fetched
 * from /api/recipes. Falls back to all-time top-liked when the week
 * is quiet so the card never goes empty.
 */
function HotThisWeekCard() {
  const [items, setItems] = useState(null);

  useEffect(() => {
    let alive = true;
    api
      .listRecipes()
      .then((res) => {
        if (!alive) return;
        const all = Array.isArray(res?.recipes) ? res.recipes : res || [];
        const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
        const inWeek = all.filter((r) => {
          const t = r.created_at ? new Date(r.created_at).getTime() : 0;
          return t >= weekAgo;
        });
        const pool = (inWeek.length >= 3 ? inWeek : all)
          .slice()
          .sort((a, b) => (b.likes_count || 0) - (a.likes_count || 0));
        setItems(pool.slice(0, 4));
      })
      .catch(() => alive && setItems([]));
    return () => { alive = false; };
  }, []);

  return (
    <section className="bg-cream-50 rounded-[1.5rem] border border-forest-500/8 shadow-soft p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="inline-flex items-center gap-1.5">
          <Flame size={14} className="text-ember-500" />
          <h3 className="text-[13.5px] text-forest-700 font-medium">
            Hot this week
          </h3>
        </div>
        <Link
          to="/home"
          className="text-[11.5px] text-forest-500/65 hover:text-forest-700 transition-colors"
        >
          View all
        </Link>
      </div>

      {items === null ? (
        <ul className="space-y-3">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-3">
              <div className="h-14 w-14 rounded-2xl bg-cream-200 shimmer shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3 w-3/4 rounded-full bg-cream-200 shimmer" />
                <div className="h-2.5 w-1/2 rounded-full bg-cream-200 shimmer" />
              </div>
            </li>
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className="text-[12.5px] text-forest-500/65 italic py-3">
          No recipes yet — be the first to share one.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((r, i) => {
            const cover = pickRecipeCover(r, {}, "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=240&q=80");
            return (
              <li key={r.id || r._id || r.title}>
                <Link
                  to={`/recipes/${r.id || r._id}`}
                  className="flex items-center gap-3 group"
                >
                  <div className="relative h-14 w-14 rounded-2xl overflow-hidden shrink-0 bg-cream-200">
                    <img
                      src={cover}
                      alt=""
                      draggable={false}
                      loading="lazy"
                      className="w-full h-full object-cover pointer-events-none transition-transform duration-500 group-hover:scale-[1.06]"
                    />
                    <span className="absolute top-1 left-1 h-5 w-5 grid place-items-center rounded-full bg-cream-50/90 text-[10px] font-semibold text-forest-700 shadow-soft">
                      {i + 1}
                    </span>
                  </div>
                  <div className="flex-1 min-w-0 leading-tight">
                    <div className="text-[13.5px] text-forest-700 truncate group-hover:text-ember-500 transition-colors">
                      {r.title}
                    </div>
                    <div className="text-[11px] text-forest-500/65 inline-flex items-center gap-1.5 mt-0.5">
                      <Clock size={10} />
                      {r.cook_time || "—"}
                      {r.cuisine && (
                        <>
                          <span className="text-forest-500/40">·</span>
                          <span className="truncate">{r.cuisine}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11.5px] text-forest-500/65 shrink-0">
                    <Heart
                      size={11}
                      className="text-ember-500"
                      fill="currentColor"
                    />
                    {r.likes_count || 0}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/**
 * "Quick actions" — three working CTAs into the rest of the app for
 * signed-in users. Replaces the old hardcoded "challenge" card.
 */
function QuickActionsCard({ onAddStory }) {
  const navigate = useNavigate();
  const actions = [
    {
      label: "Share a recipe",
      hint: "Write yours",
      icon: ChefHat,
      onClick: () => navigate("/recipes/new"),
      tone: "ember",
    },
    {
      label: "Post a moment",
      hint: "24-hour story",
      icon: ImageIcon,
      onClick: () => onAddStory?.(),
      tone: "butter",
    },
    {
      label: "Cook from pantry",
      hint: "Use what you have",
      icon: Sparkles,
      onClick: () => navigate("/pantry"),
      tone: "sage",
    },
  ];
  const TONES = {
    ember:  "bg-ember-500/10 text-ember-500",
    butter: "bg-butter-400/20 text-forest-700",
    sage:   "bg-sage-300/30 text-forest-700",
  };
  return (
    <section className="bg-cream-50 rounded-[1.5rem] border border-forest-500/8 shadow-soft p-5">
      <div className="inline-flex items-center gap-1.5 mb-4">
        <Zap size={14} className="text-ember-500" />
        <h3 className="text-[13.5px] text-forest-700 font-medium">
          Quick actions
        </h3>
      </div>
      <ul className="space-y-1.5">
        {actions.map((a) => {
          const Icon = a.icon;
          return (
            <li key={a.label}>
              <button
                type="button"
                onClick={a.onClick}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl hover:bg-cream-100 transition-colors text-left group"
              >
                <span className={`h-9 w-9 rounded-xl grid place-items-center shrink-0 ${TONES[a.tone]}`}>
                  <Icon size={15} />
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-forest-700 group-hover:text-ember-500 transition-colors">
                    {a.label}
                  </div>
                  <div className="text-[11px] text-forest-500/65">
                    {a.hint}
                  </div>
                </div>
                <ChevronRight
                  size={13}
                  className="text-forest-500/35 group-hover:translate-x-0.5 group-hover:text-ember-500 transition-all"
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Decorative floral band at the bottom                               */
/* ------------------------------------------------------------------ */
function FloralBottomBand() {
  return (
    <div className="relative h-24 opacity-50 pointer-events-none select-none -mb-6">
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1200 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <defs>
          <pattern
            id="floral-petals"
            patternUnits="userSpaceOnUse"
            width="80"
            height="80"
          >
            <g fill="none" stroke="#C39745" strokeWidth="0.8" opacity="0.6">
              <path d="M 40 36 q -8 -10 -16 -6 q 8 4 16 6 z" />
              <path d="M 40 36 q 8 -10 16 -6 q -8 4 -16 6 z" />
              <path d="M 40 36 q -10 8 -6 16 q 4 -8 6 -16 z" />
              <path d="M 40 36 q 10 8 6 16 q -4 -8 -6 -16 z" />
              <circle cx="40" cy="36" r="2" fill="#C39745" stroke="none" />
            </g>
          </pattern>
        </defs>
        <rect width="1200" height="80" fill="url(#floral-petals)" />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Helpers                                                             */
/* ------------------------------------------------------------------ */
function formatCount(n) {
  if (n == null) return "0";
  if (n >= 1000) return (n / 1000).toFixed(n % 1000 === 0 ? 0 : 1) + "k";
  return String(n);
}

/* localStorage namespaced by `community:` so it doesn't collide with
   anything else the app stores. Safe in environments where localStorage
   is disabled (SSR, private browsing) — we just fall back to the seed.
   We also include a SCHEMA tag in the key so we can bump it later if
   the post shape changes and we need to invalidate old caches.        */
const LS_NS = "cookbook:community:v1";

function loadLS(key, fallback) {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(`${LS_NS}:${key}`);
    if (raw == null) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function saveLS(key, value) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${LS_NS}:${key}`, JSON.stringify(value));
  } catch {
    // Quota exceeded or storage disabled — silently no-op.
  }
}

/* ================================================================== */
/* CREATE POST MODAL                                                    */
/* ================================================================== */
/**
 * One modal, five flavors of community post:
 *   - post   : plain text status
 *   - photo  : caption + image
 *   - recipe : pick one of the signed-in user's own recipes to share
 *   - quote  : italic editorial quote card
 *   - poll   : question + 2–4 options with progress fills
 *
 * Everything stays on the client for now — community posts aren't backed
 * by the DB yet. The submitted object plugs straight into the existing
 * FeedItem dispatcher because it uses the same { kind, ... } shape as
 * the seeded FEED entries.
 */

const POST_TABS = [
  { key: "post",   label: "Post",   icon: TypeIcon,  hint: "A quick thought from the kitchen" },
  { key: "photo",  label: "Photo",  icon: ImageIcon, hint: "Caption + an image" },
  { key: "recipe", label: "Recipe", icon: BookOpen,  hint: "Share one of your recipes" },
  { key: "quote",  label: "Quote",  icon: Quote,     hint: "A line worth framing" },
  { key: "poll",   label: "Poll",   icon: BarChart3, hint: "Ask the kitchen a question" },
  { key: "story",  label: "Story",  icon: Sparkles,  hint: "A snap from your kitchen · 24h" },
];

/* ------------------------------------------------------------------ */
/* RepostModal — LinkedIn-style. Shows the source post as a preview,    */
/* lets the user add an optional caption on top, hits Repost.           */
/* ------------------------------------------------------------------ */
function RepostModal({ source, currentUser, onClose, onSubmit }) {
  const [thoughts, setThoughts] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // If we're reposting a repost, jump to the underlying original so the
  // preview reflects what will actually be embedded.
  const original =
    source?.kind === "repost" && source.original ? source.original : source;
  const via = source?.kind === "repost" ? source.author : null;

  // Close on Escape
  useEffect(() => {
    if (!source) return;
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [source, onClose]);

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    // Give the spinner a beat so the click feels acknowledged even on
    // instant local-state submits.
    await new Promise((r) => setTimeout(r, 250));
    onSubmit(thoughts);
    setSubmitting(false);
    setThoughts("");
  };

  return (
    <AnimatePresence>
      {source && (
        <motion.div
          key="repost-scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] grid place-items-center bg-forest-800/55 backdrop-blur-sm px-4 py-6 overflow-y-auto"
        >
          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.97 }}
            transition={{ duration: 0.22 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl bg-cream-50 rounded-[1.75rem] shadow-float border border-forest-500/10 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center gap-2 px-5 py-3.5 border-b border-forest-500/8">
              <Repeat2 size={14} className="text-ember-500" />
              <h3 className="font-serif text-lg text-forest-700">Repost</h3>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="ml-auto h-8 w-8 grid place-items-center rounded-full text-forest-500/70 hover:bg-cream-100 transition-colors"
              >
                <X size={14} />
              </button>
            </div>

            <div className="p-5">
              {/* You-as-reposter row */}
              <div className="flex items-center gap-2.5 mb-3">
                <span className="h-9 w-9 rounded-full overflow-hidden bg-gradient-to-br from-ember-400 to-forest-500 grid place-items-center text-cream-50 text-[12.5px] font-semibold shrink-0">
                  {currentUser?.avatar_url ? (
                    <img src={currentUser.avatar_url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  ) : (
                    (currentUser?.username?.[0] || "?").toUpperCase()
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-medium text-forest-700 truncate">
                    {currentUser?.username || "you"}
                  </div>
                  <div className="text-[11px] text-forest-500/55">posting publicly to the community feed</div>
                </div>
              </div>

              {/* Caption textarea */}
              <textarea
                value={thoughts}
                onChange={(e) => setThoughts(e.target.value.slice(0, 600))}
                rows={3}
                placeholder="Add your thoughts on this… (optional)"
                className="w-full px-4 py-3 rounded-2xl bg-cream-100 border border-forest-500/10 focus:border-ember-500/40 focus:bg-cream-50 outline-none text-[14px] text-forest-700 placeholder:text-forest-500/45 resize-none transition-all"
                autoFocus
              />
              <div className="mt-1.5 text-right text-[11.5px] text-forest-500/55">
                {thoughts.length}/600
              </div>

              {/* Embedded original preview */}
              <div className="mt-3 rounded-2xl border border-forest-500/12 bg-cream-100/60 overflow-hidden max-h-[300px] overflow-y-auto">
                <EmbeddedOriginal original={original} />
              </div>

              {via && (
                <p className="mt-2 text-[11.5px] text-forest-500/65 italic">
                  Reposting via @{via}.
                </p>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-forest-500/8 bg-cream-100/40">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="px-4 py-2.5 rounded-full text-[13px] font-medium text-forest-700 hover:bg-cream-100 transition-colors disabled:opacity-60"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={submitting}
                className="inline-flex items-center gap-1.5 bg-ember-500 hover:bg-ember-600 disabled:opacity-60 text-white px-5 py-2.5 rounded-full text-[13px] font-medium shadow-soft hover:shadow-card transition-all"
              >
                {submitting ? (
                  <>
                    <motion.span
                      animate={{ rotate: 360 }}
                      transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
                      className="h-3.5 w-3.5 rounded-full border-2 border-white/40 border-t-white"
                    />
                    Reposting…
                  </>
                ) : (
                  <>
                    <Repeat2 size={13} />
                    Repost
                  </>
                )}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function CreatePostModal({ user, initialTab = "post", onClose, onSubmit }) {
  const [tab, setTab] = useState(initialTab);

  // Shared fields per type
  const [text, setText]         = useState("");      // post / photo / quote caption
  const [image, setImage]       = useState("");      // photo data URL
  const [question, setQuestion] = useState("");      // poll question
  const [options, setOptions]   = useState(["", ""]);// poll options
  const [pickedRecipe, setPickedRecipe] = useState(null);
  const [myRecipes, setMyRecipes] = useState(null);
  const [recipesError, setRecipesError] = useState("");

  // Lock scroll on body, esc closes
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(e) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  // Lazy-load my recipes only when we're on the recipe tab
  useEffect(() => {
    if (tab !== "recipe" || myRecipes !== null) return;
    api
      .myRecipes()
      .then((res) => setMyRecipes(res?.recipes || []))
      .catch((err) => {
        setRecipesError(err?.message || "Couldn't load your recipes.");
        setMyRecipes([]);
      });
  }, [tab, myRecipes]);

  /* ------- image upload (base64, resized to 1200px wide JPEG) ------ */
  const fileInputRef = useRef(null);

  async function pickImage(file) {
    if (!file) return;
    if (file.size > 6 * 1024 * 1024) {
      alert("Image must be under 6 MB.");
      return;
    }
    try {
      const dataUrl = await resizeImage(file, 1200, 0.82);
      setImage(dataUrl);
    } catch {
      alert("Couldn't read that image.");
    }
  }

  /* ------- validity gate per tab ----------------------------------- */
  const canSubmit = (() => {
    if (tab === "post")   return text.trim().length > 0;
    if (tab === "photo")  return text.trim().length > 0 || image;
    if (tab === "story")  return !!image;
    if (tab === "recipe") return !!pickedRecipe;
    if (tab === "quote")  return text.trim().length > 0;
    if (tab === "poll")
      return (
        question.trim().length > 0 &&
        options.filter((o) => o.trim().length > 0).length >= 2
      );
    return false;
  })();

  /* ------- submit -------------------------------------------------- */
  function submit() {
    if (!canSubmit) return;

    const base = {
      author: user?.username || "you",
      handle: user?.username || "you",
      avatar: user?.avatar_url || null,
      when: "just now",
      created_at: new Date().toISOString(),
    };

    if (tab === "post") {
      onSubmit({ kind: "post", ...base, caption: text.trim(), likes: 0, comments: [] });
    } else if (tab === "photo") {
      onSubmit({
        kind: "photo",
        ...base,
        caption: text.trim() || "",
        image: image || null,
        likes: 0,
        comments: [],
        reactors: [],
        extraReactors: 0,
      });
    } else if (tab === "story") {
      // Stories render through the photo card with an extra `isStory`
      // flag so a "Story" badge shows up in the header.
      onSubmit({
        kind: "photo",
        ...base,
        isStory: true,
        caption: text.trim() || "",
        image: image || null,
        likes: 0,
        comments: [],
        reactors: [],
        extraReactors: 0,
      });
    } else if (tab === "recipe") {
      const r = pickedRecipe;
      onSubmit({
        kind: "recipe",
        ...base,
        caption: text.trim() || null,
        likes: r.likes_count || 0,
        comments: [],
        recipe: {
          id: r.id,
          title: r.title,
          image: recipeCover(r.cuisine),
          cookTime: r.cook_time || "—",
          difficulty: r.difficulty || "Easy",
          cuisine: r.cuisine || "—",
          description: r.description || "",
          likes: r.likes_count || 0,
          comments: 0,
        },
      });
    } else if (tab === "quote") {
      onSubmit({ kind: "quote", ...base, quote: text.trim(), likes: 0, comments: [] });
    } else if (tab === "poll") {
      const filled = options.filter((o) => o.trim().length > 0).map((o) => o.trim());
      // Start brand-new polls at 0 votes — clicking an option becomes the
      // first vote, percentages are computed from there.
      onSubmit({
        kind: "poll",
        ...base,
        question: question.trim(),
        image:
          "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=600&q=80",
        options: filled.map((label) => ({ label, pct: 0 })),
        totalVotes: 0,
        likes: 0,
        comments: [],
      });
    }
  }

  /* ------- avatar helpers ------------------------------------------ */
  const initial = (user?.username?.[0] || "?").toUpperCase();

  return (
    <motion.div
      key="create-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-[90] bg-forest-700/45 backdrop-blur-[6px] flex items-start justify-center pt-[6vh] px-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: -18, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -8, scale: 0.99 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-2xl bg-cream-100 rounded-[24px] shadow-float border border-forest-500/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Create a new community post"
      >
        {/* Header */}
        <div className="px-5 sm:px-6 py-4 border-b border-forest-500/8 bg-cream-50 flex items-center gap-3">
          <h2 className="font-serif text-[1.3rem] text-forest-700 leading-tight">
            Share something
          </h2>
          <span className="text-[12px] text-forest-500/55 mt-1">
            with the kitchen
          </span>
          <button
            onClick={onClose}
            className="ml-auto h-9 w-9 grid place-items-center rounded-full text-forest-500/55 hover:text-forest-700 hover:bg-cream-100 transition-all"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-3 sm:px-4 pt-3 pb-2 border-b border-forest-500/8 bg-cream-50 flex items-center gap-1 overflow-x-auto scrollbar-thin">
          {POST_TABS.map((t) => {
            const Icon = t.icon;
            const active = tab === t.key;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? "bg-forest-700 text-cream-50 shadow-soft"
                    : "text-forest-500/75 hover:bg-cream-100 hover:text-forest-700"
                }`}
              >
                <Icon size={12} className={active ? "text-butter-300" : "text-ember-500"} />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="px-5 sm:px-6 py-5 max-h-[60vh] overflow-y-auto">
          {/* Author chip */}
          <div className="flex items-center gap-2.5 mb-4">
            <div className="h-10 w-10 rounded-full overflow-hidden ring-1 ring-forest-500/8 shrink-0">
              {user?.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt=""
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover pointer-events-none"
                />
              ) : (
                <div className="w-full h-full grid place-items-center bg-gradient-to-br from-ember-400 to-forest-500 text-cream-50 font-serif text-base">
                  {initial}
                </div>
              )}
            </div>
            <div className="leading-tight">
              <div className="text-[13px] text-forest-700 font-medium">
                {user?.username || "guest"}
              </div>
              <div className="text-[11px] text-forest-500/65 inline-flex items-center gap-1">
                <Globe size={10} /> Public
              </div>
            </div>
            <p className="ml-auto text-[11.5px] text-forest-500/55 hidden sm:block">
              {POST_TABS.find((t) => t.key === tab)?.hint}
            </p>
          </div>

          {/* Type-specific bodies */}
          {tab === "post" && (
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              autoFocus
              rows={5}
              placeholder="What's cooking in your kitchen?"
              className="w-full resize-none bg-cream-50 border border-forest-500/10 rounded-2xl px-4 py-3 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
            />
          )}

          {tab === "photo" && (
            <div className="space-y-3">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                placeholder="Say something about it…"
                className="w-full resize-none bg-cream-50 border border-forest-500/10 rounded-2xl px-4 py-3 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
              />
              {image ? (
                <div className="relative rounded-2xl overflow-hidden aspect-[16/10] bg-cream-200">
                  <img
                    src={image}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                  <button
                    onClick={() => setImage("")}
                    className="absolute top-2 right-2 h-8 w-8 grid place-items-center rounded-full bg-forest-700/80 text-cream-50 backdrop-blur-sm hover:bg-forest-700"
                    aria-label="Remove image"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-[16/8] rounded-2xl border-2 border-dashed border-forest-500/15 bg-cream-50 hover:bg-cream-100 hover:border-forest-500/30 transition-colors flex flex-col items-center justify-center gap-2 text-forest-500/65"
                >
                  <UploadCloud size={26} className="text-ember-500" />
                  <span className="text-[13px] text-forest-700 font-medium">
                    Upload a photo
                  </span>
                  <span className="text-[11.5px]">
                    JPG / PNG · up to 6 MB
                  </span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => pickImage(e.target.files?.[0])}
              />
            </div>
          )}

          {tab === "story" && (
            <div className="space-y-3">
              <div className="rounded-2xl bg-gradient-to-r from-ember-500/8 to-butter-300/15 border border-ember-500/15 px-4 py-3 flex items-center gap-2.5">
                <Sparkles size={14} className="text-ember-500 shrink-0" />
                <p className="text-[12.5px] text-forest-700 leading-tight">
                  Stories are quick snaps from your kitchen.{" "}
                  <span className="text-forest-500/65">
                    They disappear after 24 hours.
                  </span>
                </p>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={2}
                placeholder="Add a quick note (optional)…"
                className="w-full resize-none bg-cream-50 border border-forest-500/10 rounded-2xl px-4 py-3 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
              />
              {image ? (
                <div className="relative rounded-2xl overflow-hidden aspect-[4/5] max-h-[360px] mx-auto bg-cream-200 ring-2 ring-ember-500/40">
                  <img
                    src={image}
                    alt=""
                    draggable={false}
                    className="absolute inset-0 w-full h-full object-cover pointer-events-none"
                  />
                  <span className="absolute top-2 left-2 inline-flex items-center gap-1 bg-cream-50/95 px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider font-medium text-forest-700">
                    <Sparkles size={9} className="text-ember-500" />
                    story
                  </span>
                  <button
                    onClick={() => setImage("")}
                    className="absolute top-2 right-2 h-8 w-8 grid place-items-center rounded-full bg-forest-700/80 text-cream-50 backdrop-blur-sm hover:bg-forest-700"
                    aria-label="Remove image"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full aspect-[4/5] max-h-[320px] mx-auto rounded-2xl border-2 border-dashed border-ember-500/25 bg-gradient-to-br from-cream-50 to-butter-300/10 hover:border-ember-500/45 transition-colors flex flex-col items-center justify-center gap-2 text-forest-500/65"
                >
                  <Sparkles size={28} className="text-ember-500" />
                  <span className="text-[13px] text-forest-700 font-medium">
                    Snap a story
                  </span>
                  <span className="text-[11.5px]">
                    JPG / PNG · vertical works best
                  </span>
                </button>
              )}
            </div>
          )}

          {tab === "recipe" && (
            <div className="space-y-3">
              <p className="text-[12.5px] text-forest-500/70">
                Pick one of your published recipes to share with the community.
              </p>

              {/* Optional caption — a note from the chef that sits ABOVE
                  the embedded recipe card. Common pattern: "Cooked this
                  for my dad's birthday — bringing it back!" */}
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={2}
                maxLength={500}
                placeholder="Say something about it (optional)…"
                className="w-full resize-none bg-cream-50 border border-forest-500/10 rounded-2xl px-4 py-3 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
              />
              <div className="text-right -mt-1 mb-1">
                <span className="text-[10.5px] text-forest-500/55 tabular-nums">
                  {text.length}/500
                </span>
              </div>
              {myRecipes === null && (
                <div className="space-y-2">
                  {[0, 1, 2].map((i) => (
                    <div
                      key={i}
                      className="h-16 rounded-2xl bg-cream-100 border border-forest-500/6 animate-pulse"
                    />
                  ))}
                </div>
              )}
              {myRecipes && myRecipes.length === 0 && (
                <div className="rounded-2xl border border-forest-500/8 bg-cream-50 p-5 text-center">
                  <p className="font-hand text-ember-500 text-base">
                    ~ no recipes yet ~
                  </p>
                  <p className="text-[12.5px] text-forest-500/65 mt-1">
                    {recipesError ||
                      "Publish a recipe first, then come back to share it here."}
                  </p>
                </div>
              )}
              {myRecipes && myRecipes.length > 0 && (
                <ul className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {myRecipes.map((r) => {
                    const active = pickedRecipe?.id === r.id;
                    return (
                      <li key={r.id}>
                        <button
                          onClick={() => setPickedRecipe(r)}
                          className={`w-full flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all ${
                            active
                              ? "border-forest-500/40 bg-forest-500/8"
                              : "border-forest-500/8 bg-cream-50 hover:border-forest-500/20"
                          }`}
                        >
                          <div className="h-12 w-12 rounded-xl overflow-hidden bg-cream-200 shrink-0">
                            <img
                              src={recipeCover(r.cuisine)}
                              alt=""
                              draggable={false}
                              loading="lazy"
                              className="w-full h-full object-cover pointer-events-none"
                            />
                          </div>
                          <div className="flex-1 min-w-0 leading-tight">
                            <div className="text-[13.5px] text-forest-700 truncate">
                              {r.title}
                            </div>
                            <div className="text-[11px] text-forest-500/65 inline-flex items-center gap-1.5 mt-0.5">
                              {r.cuisine && (
                                <>
                                  <span>{r.cuisine}</span>
                                  <span>·</span>
                                </>
                              )}
                              {r.cook_time && (
                                <span className="inline-flex items-center gap-1">
                                  <Clock size={10} />
                                  {r.cook_time}
                                </span>
                              )}
                            </div>
                          </div>
                          {active && (
                            <span className="h-7 w-7 rounded-full bg-forest-700 text-cream-50 grid place-items-center shrink-0">
                              <Check size={12} />
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}

          {tab === "quote" && (
            <div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                autoFocus
                rows={3}
                placeholder="A line worth framing…"
                className="w-full resize-none bg-cream-50 border border-forest-500/10 rounded-2xl px-4 py-3 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
              />
              {text.trim() && (
                <div className="mt-4 rounded-2xl bg-butter-300/15 border border-butter-300/30 px-6 py-6 relative">
                  <Quote
                    size={18}
                    className="absolute top-3 left-3 text-ember-500/60"
                    fill="currentColor"
                  />
                  <p className="font-serif italic text-[1.3rem] text-forest-700 leading-snug text-center">
                    {text.trim()}
                  </p>
                </div>
              )}
            </div>
          )}

          {tab === "poll" && (
            <div className="space-y-3">
              <input
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                autoFocus
                placeholder="Ask the kitchen a question…"
                className="w-full bg-cream-50 border border-forest-500/10 rounded-2xl px-4 h-11 text-[14px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
              />
              <ul className="space-y-2">
                {options.map((opt, i) => (
                  <li key={i} className="flex items-center gap-2">
                    <span className="h-7 w-7 rounded-full bg-cream-100 border border-forest-500/8 grid place-items-center text-[11px] text-forest-500/65 shrink-0">
                      {i + 1}
                    </span>
                    <input
                      value={opt}
                      onChange={(e) => {
                        const next = [...options];
                        next[i] = e.target.value;
                        setOptions(next);
                      }}
                      placeholder={`Option ${i + 1}`}
                      className="flex-1 bg-cream-50 border border-forest-500/10 rounded-xl px-3 h-10 text-[13.5px] text-forest-700 placeholder:text-forest-500/55 outline-none focus:border-forest-500/30 transition-colors"
                    />
                    {options.length > 2 && (
                      <button
                        onClick={() =>
                          setOptions(options.filter((_, idx) => idx !== i))
                        }
                        className="h-8 w-8 grid place-items-center rounded-full text-forest-500/55 hover:text-ember-500 hover:bg-ember-500/8 transition-all"
                        aria-label="Remove option"
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
              {options.length < 4 && (
                <button
                  onClick={() => setOptions([...options, ""])}
                  className="inline-flex items-center gap-1.5 text-[12.5px] text-forest-500/75 hover:text-forest-700 transition-colors"
                >
                  <Plus size={12} />
                  Add option
                </button>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-3.5 border-t border-forest-500/8 bg-cream-50 flex items-center gap-3">
          <span className="text-[11.5px] text-forest-500/55">
            {tab === "poll"
              ? "Polls stay open for 24 hours."
              : tab === "recipe"
              ? "Your recipe will be embedded with a link."
              : tab === "story"
              ? "Stories disappear after 24 hours."
              : "Posts are public to the kitchen."}
          </span>
          <button
            onClick={onClose}
            className="ml-auto px-4 h-10 rounded-full text-[13px] text-forest-500/75 hover:bg-cream-100 hover:text-forest-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={submit}
            disabled={!canSubmit}
            className={`px-5 h-10 rounded-full text-[13px] font-medium transition-all inline-flex items-center gap-1.5 ${
              canSubmit
                ? "bg-ember-500 hover:bg-ember-600 text-white shadow-soft hover:-translate-y-0.5"
                : "bg-cream-200 text-forest-500/40 cursor-not-allowed"
            }`}
          >
            <Sparkles size={12} />
            Share
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* ------------------------------------------------------------------ */
/* Time helpers                                                        */
/* ------------------------------------------------------------------ */
/**
 * Instagram-style compact relative time:
 *   < 1 min   → "just now"
 *   < 1 hr    → "Nm"
 *   < 24 hr   → "Nh"
 *   < 7 d     → "Nd"
 *   < 4 w     → "Nw"
 *   else      → actual date (e.g. "Mar 5")
 *
 * Returns null when given anything that isn't a parseable timestamp so
 * callers can fall back to a server-rendered string.
 */
function timeAgo(input) {
  if (!input) return null;
  const ms = typeof input === "number" ? input : Date.parse(input);
  if (!Number.isFinite(ms)) return null;
  const diff = Math.max(0, Date.now() - ms);
  const sec = Math.floor(diff / 1000);
  if (sec < 60) return "just now";
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h`;
  const day = Math.floor(hr / 24);
  if (day < 7) return `${day}d`;
  const week = Math.floor(day / 7);
  if (week < 4) return `${week}w`;
  return new Date(ms).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}

/* ------------------------------------------------------------------ */
/* Image helpers                                                       */
/* ------------------------------------------------------------------ */
function resizeImage(file, maxWidth = 1200, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function recipeCover(cuisine) {
  const map = {
    Indian:
      "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=600&q=80",
    Italian:
      "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=600&q=80",
    Mexican:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=600&q=80",
    Chinese:
      "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=600&q=80",
    Japanese:
      "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=600&q=80",
    Thai:
      "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=600&q=80",
    Mediterranean:
      "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80",
    American:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80",
    French:
      "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=80",
  };
  return (
    map[cuisine] ||
    "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=600&q=80"
  );
}

function randomPercents(n) {
  // Generate n positive ints that sum to 100. Demo-only, no rigor.
  const raws = Array.from({ length: n }, () => Math.random() + 0.3);
  const sum = raws.reduce((s, x) => s + x, 0);
  const pcts = raws.map((x) => Math.floor((x / sum) * 100));
  const diff = 100 - pcts.reduce((s, x) => s + x, 0);
  pcts[0] += diff;
  return pcts;
}
