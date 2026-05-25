import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Bell,
  FolderOpen,
  Globe,
  Lock,
  Sparkles,
  ChefHat,
  Heart,
  Flame,
  Plus,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import Footer from "../components/Footer";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import LoadingPizza from "../components/LoadingPizza";
import FabSpeedDial from "../components/FabSpeedDial";
import { useAuth } from "../lib/auth";
import { api } from "../lib/api";

const COVER_FOR_CUISINE = {
  Indian:
    "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&w=400&q=70",
  Italian:
    "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?auto=format&fit=crop&w=400&q=70",
  Mexican:
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=400&q=70",
  Chinese:
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?auto=format&fit=crop&w=400&q=70",
  Japanese:
    "https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=400&q=70",
  Thai:
    "https://images.unsplash.com/photo-1559314809-0d155014e29e?auto=format&fit=crop&w=400&q=70",
  Mediterranean:
    "https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=400&q=70",
  American:
    "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=400&q=70",
  French:
    "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=400&q=70",
};
const FALLBACK_COVER =
  "https://images.unsplash.com/photo-1547308283-b941a015cd5e?auto=format&fit=crop&w=400&q=70";

export default function Collections() {
  const navigate = useNavigate();
  const { user, signOut, loading: authLoading } = useAuth();
  const [tab, setTab] = useState("explore"); // "explore" | "mine"
  const [explore, setExplore] = useState(null);
  const [mine, setMine] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .listCollections()
      .then((res) => setExplore(res?.collections || []))
      .catch((err) => setError(err.message || "Couldn't load collections."));
  }, []);

  useEffect(() => {
    if (!user) {
      setMine([]);
      return;
    }
    api
      .myCollections()
      .then((res) => setMine(res?.collections || []))
      .catch(() => setMine([]));
  }, [user]);

  const trending = (explore || []).slice(0, 3);
  const rest = (explore || []).slice(3);

  if (authLoading) {
    return (
      <div className="min-h-screen bg-cream-100 grid place-items-center">
        <LoadingPizza size={64} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      <CollectionsNavbar user={user} signOut={signOut} />

      {/* HERO BAND */}
      <section className="px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-forest-700 to-forest-500 px-6 sm:px-10 py-10 text-cream-50">
            <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full border-4 border-cream-50/8" />
            <div className="absolute -bottom-12 -left-12 w-56 h-56 rounded-full border-2 border-cream-50/10" />
            <Sparkles
              size={18}
              className="absolute top-6 right-6 text-butter-300 opacity-70"
            />

            <p className="font-hand text-butter-300 text-xl leading-tight">
              ~ curated shelves ~
            </p>
            <h1 className="font-serif text-[2.3rem] sm:text-[3rem] leading-[1.05] tracking-tight mt-1">
              Collections
            </h1>
            <p className="mt-2 text-cream-50/75 text-[14.5px] max-w-md">
              Save, organize and share recipes — like a beautifully curated cookbook shelf.
            </p>
          </div>
        </div>
      </section>

      {/* TABS */}
      <section className="px-4 sm:px-6 pt-6">
        <div className="mx-auto max-w-7xl">
          <div className="inline-flex items-center gap-1.5 bg-cream-50 border border-forest-500/8 rounded-full p-1.5 shadow-soft">
            <TabButton
              active={tab === "explore"}
              onClick={() => setTab("explore")}
              icon={TrendingUp}
              label="Explore"
            />
            {user && (
              <TabButton
                active={tab === "mine"}
                onClick={() => setTab("mine")}
                icon={FolderOpen}
                label="My collections"
              />
            )}
          </div>
        </div>
      </section>

      {/* CONTENT */}
      <section className="px-4 sm:px-6 pt-6 pb-16">
        <div className="mx-auto max-w-7xl">
          {error && (
            <div className="rounded-2xl bg-ember-500/10 border border-ember-500/20 text-ember-600 px-4 py-3 text-[13px] mb-5">
              {error}
            </div>
          )}

          {tab === "explore" && (
            <>
              {/* TRENDING FEATURE ROW */}
              {trending.length > 0 && (
                <>
                  <SectionHeading
                    icon={Flame}
                    iconColor="text-ember-500"
                    title="Trending right now"
                    hint="The most-followed cookbook shelves this week"
                  />
                  <div className="mt-5 grid lg:grid-cols-3 gap-5 mb-12">
                    {trending.map((c) => (
                      <CollectionCardLarge key={c.id} c={c} />
                    ))}
                  </div>
                </>
              )}

              <SectionHeading
                icon={Sparkles}
                iconColor="text-forest-700"
                title="More to browse"
                hint="Cookbooks from the whole community"
              />
              {explore === null && <CardGridShimmer count={8} />}
              {explore !== null && rest.length === 0 && trending.length === 0 && (
                <EmptyState
                  title="No public collections yet"
                  hint="Be the first to share a cookbook with the kitchen."
                  ctaLabel={user ? "Create one" : "Sign in to create"}
                  onCta={() => navigate(user ? "/collections?new" : "/login")}
                />
              )}
              {explore !== null && rest.length > 0 && (
                <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {rest.map((c) => (
                    <CollectionCard key={c.id} c={c} />
                  ))}
                </div>
              )}
            </>
          )}

          {tab === "mine" && user && (
            <>
              <SectionHeading
                icon={FolderOpen}
                iconColor="text-forest-700"
                title="My collections"
                hint="Your private and public shelves"
              />
              {mine === null && <CardGridShimmer count={4} />}
              {mine !== null && mine.length === 0 && (
                <EmptyState
                  title="You haven't created a collection yet"
                  hint="Save your favourite recipes into a shelf for later."
                  ctaLabel="Browse recipes"
                  onCta={() => navigate("/home")}
                />
              )}
              {mine !== null && mine.length > 0 && (
                <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {mine.map((c) => (
                    <CollectionCard key={c.id} c={c} />
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>

      <Footer />
      <FabSpeedDial />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Bits                                                                */
/* ------------------------------------------------------------------ */

function CollectionsNavbar({ user, signOut }) {
  return (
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
        <div className="flex items-center gap-2">
          <SearchButton className="hidden sm:flex h-10 w-10 items-center justify-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all" />
          <ThemeToggle className="hidden sm:grid" />
          <button
            aria-label="Notifications"
            className="relative h-10 w-10 grid place-items-center rounded-full border border-forest-500/15 text-forest-700 hover:bg-forest-500/5 transition-all"
          >
            <Bell size={16} />
            <span className="absolute top-2 right-2.5 h-2 w-2 rounded-full bg-ember-500 ring-2 ring-cream-50" />
          </button>
          {user && <ProfileMenu user={user} onSignOut={signOut} />}
        </div>
      </nav>
    </motion.header>
  );
}

function TabButton({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-[13px] font-medium transition-all whitespace-nowrap ${
        active
          ? "bg-forest-500 text-cream-50 shadow-soft"
          : "text-forest-500/70 hover:text-forest-700"
      }`}
    >
      <Icon size={13} />
      {label}
    </button>
  );
}

function SectionHeading({ icon: Icon, iconColor, title, hint }) {
  return (
    <div className="flex items-end justify-between gap-3">
      <div>
        <div className="inline-flex items-center gap-1.5 mb-1">
          <Icon size={13} className={iconColor} />
          <span className="text-[10.5px] uppercase tracking-[0.14em] text-forest-500/65">
            {title}
          </span>
        </div>
        <p className="text-[12.5px] text-forest-500/65 max-w-md">{hint}</p>
      </div>
    </div>
  );
}

function CardGridShimmer({ count = 6 }) {
  return (
    <div className="mt-5 grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-cream-50 rounded-[1.5rem] border border-forest-500/8 overflow-hidden"
        >
          <div className="aspect-[16/11] bg-cream-200 shimmer" />
          <div className="p-4 space-y-2">
            <div className="h-3 w-2/3 rounded-full bg-cream-200 shimmer" />
            <div className="h-2.5 w-1/3 rounded-full bg-cream-200 shimmer" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ title, hint, ctaLabel, onCta }) {
  return (
    <div className="mt-5 bg-cream-50 rounded-[1.75rem] border border-forest-500/8 p-12 text-center">
      <p className="font-hand text-ember-500 text-2xl mb-2">
        ~ quiet shelf ~
      </p>
      <h3 className="font-serif text-2xl text-forest-700">{title}</h3>
      <p className="text-forest-500/65 text-[13px] mt-2">{hint}</p>
      {ctaLabel && (
        <button
          onClick={onCta}
          className="mt-5 inline-flex items-center gap-2 bg-ember-500 hover:bg-ember-600 text-white px-5 py-2.5 rounded-full text-[13px] font-medium transition-all shadow-soft hover:-translate-y-0.5"
        >
          <Plus size={14} />
          {ctaLabel}
        </button>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Collection cards — large featured + standard tile                   */
/* ------------------------------------------------------------------ */

export function CollectionCardLarge({ c }) {
  const thumbs = useThumbs(c);
  return (
    <Link
      to={`/collections/${c.id}`}
      className="group relative block rounded-[1.75rem] overflow-hidden border border-forest-500/8 shadow-soft hover:shadow-card transition-shadow bg-cream-50"
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        {c.cover_image ? (
          <img
            src={c.cover_image}
            alt=""
            draggable={false}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <CollageGrid thumbs={thumbs} />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-forest-700/85 via-forest-700/30 to-transparent" />
        <div className="absolute top-3 left-3">
          <VisibilityPill visibility={c.visibility} />
        </div>
        <div className="absolute bottom-4 left-5 right-5 text-cream-50">
          <p className="font-hand text-butter-300 text-base leading-tight">
            ~ {c.creator_username || "anonymous chef"} ~
          </p>
          <h3 className="font-serif text-[1.6rem] leading-tight mt-0.5">
            {c.title}
          </h3>
          <div className="mt-2 flex items-center gap-3 text-[11.5px] text-cream-50/85">
            <span className="inline-flex items-center gap-1">
              <ChefHat size={11} />
              {c.recipes_count || 0} recipes
            </span>
            <span>·</span>
            <span className="inline-flex items-center gap-1">
              <Heart size={11} />
              {c.followers_count || 0}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

export function CollectionCard({ c }) {
  const thumbs = useThumbs(c);
  return (
    <Link
      to={`/collections/${c.id}`}
      className="group flex flex-col bg-cream-50 rounded-[1.5rem] border border-forest-500/8 shadow-soft hover:shadow-card transition-all hover:-translate-y-0.5 overflow-hidden"
    >
      <div className="relative aspect-[16/11] overflow-hidden bg-cream-200">
        {c.cover_image ? (
          <img
            src={c.cover_image}
            alt=""
            draggable={false}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <CollageGrid thumbs={thumbs} />
        )}
        <div className="absolute top-2.5 left-2.5">
          <VisibilityPill visibility={c.visibility} />
        </div>
      </div>
      <div className="p-4 flex-1 flex flex-col">
        <h4 className="font-serif text-[1.15rem] text-forest-700 leading-tight">
          {c.title}
        </h4>
        {c.description && (
          <p className="mt-1 text-[12.5px] text-forest-500/70 leading-snug line-clamp-2">
            {c.description}
          </p>
        )}
        <div className="mt-auto pt-3 flex items-center gap-3 text-[11.5px] text-forest-500/65">
          <span className="inline-flex items-center gap-1">
            <ChefHat size={11} />
            {c.recipes_count || 0} recipes
          </span>
          {c.followers_count > 0 && (
            <>
              <span>·</span>
              <span className="inline-flex items-center gap-1">
                <Heart size={11} className="text-ember-500" fill="currentColor" />
                {c.followers_count}
              </span>
            </>
          )}
          {c.creator_username && (
            <span className="ml-auto truncate">@{c.creator_username}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

function VisibilityPill({ visibility }) {
  if (visibility === "private") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-forest-700/85 text-cream-50 text-[10px] font-medium shadow-sm">
        <Lock size={9} />
        Private
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cream-50/95 text-forest-700 text-[10px] font-medium shadow-sm">
      <Globe size={9} />
      Public
    </span>
  );
}

function CollageGrid({ thumbs }) {
  return (
    <div className="absolute inset-0 grid grid-cols-2 gap-0.5">
      {thumbs.map((src, i) => (
        <div key={i} className="overflow-hidden">
          <img
            src={src}
            alt=""
            draggable={false}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </div>
      ))}
    </div>
  );
}

/* Pick 4 thumbnail URLs for a collection that doesn't have a custom
   cover. Uses a deterministic-by-id slice of the cuisine cover map. */
function useThumbs(c) {
  const sources = Object.values(COVER_FOR_CUISINE);
  const seed = (c.id || c.title || "").split("").reduce(
    (s, ch) => (s * 31 + ch.charCodeAt(0)) | 0,
    0
  );
  const start = Math.abs(seed) % sources.length;
  return [0, 1, 2, 3].map((i) => sources[(start + i) % sources.length] || FALLBACK_COVER);
}
