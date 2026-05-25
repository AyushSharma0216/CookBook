import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ChevronLeft,
  Plus,
  X,
  Users,
  Clock,
  GripVertical,
  UploadCloud,
  Sparkles,
  Heart,
  Leaf,
  Search,
  Bell,
  Video,
  Link as LinkIcon,
  Play,
  Star,
  ChefHat,
  AlertTriangle,
} from "lucide-react";
import Logo from "../components/Logo";
import ProfileMenu from "../components/ProfileMenu";
import SearchButton from "../components/SearchButton";
import ThemeToggle from "../components/ThemeToggle";
import { useAuth } from "../lib/auth";
import { api, ApiError } from "../lib/api";

const navLinks = [
  { label: "Home", to: "/home" },
  { label: "Recipes", to: "/recipes", active: true },
  { label: "Community", to: "/community" },
];

const cuisineOptions = [
  "Indian",
  "Italian",
  "Mexican",
  "Chinese",
  "Japanese",
  "Thai",
  "Mediterranean",
  "American",
  "French",
];
const categoryOptions = [
  "Breakfast",
  "Lunch",
  "Dinner",
  "Appetizer",
  "Dessert",
  "Snack",
  "Drink",
  "Side",
];
const unitOptions = ["", "gm", "kg", "ml", "L", "tsp", "tbsp", "cup", "clove", "piece", "pinch"];
const dietaryOptions = [
  { label: "Vegetarian", icon: Heart, color: "ember" },
  { label: "Vegan", icon: Leaf },
  { label: "Gluten-free" },
  { label: "High protein" },
  { label: "Keto" },
  { label: "Nut-free" },
];
const difficultyLevels = [
  { label: "Easy", desc: "Beginner friendly", dots: 1 },
  { label: "Medium", desc: "Some experience helps", dots: 2 },
  { label: "Hard", desc: "Patience required", dots: 3 },
];

const allergenOptions = [
  "Dairy",
  "Eggs",
  "Gluten",
  "Nuts",
  "Peanuts",
  "Soy",
  "Shellfish",
  "Sesame",
];

export default function AddRecipe() {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  // /recipes/:id/edit → edit mode; /recipes/new → create mode.
  const { id: editId } = useParams();
  const isEdit = !!editId;
  const [loadingExisting, setLoadingExisting] = useState(isEdit);

  const [form, setForm] = useState({
    title: "",
    cuisine: "",
    category: "",
    description: "",
    servings: 2,
    cookTime: "",
    ingredients: [
      { qty: "", unit: "", name: "" },
      { qty: "", unit: "", name: "" },
    ],
    steps: [""],
    photos: [],            // array of File
    coverIndex: 0,         // which photo is the thumbnail
    videos: [],            // array of File
    videoUrls: [""],       // array of URL strings (one or more)
    tags: [],
    tagInput: "",
    dietary: ["Vegetarian"],
    difficulty: "Easy",
    allergens: [],
    allowComments: true,
    allowSave: true,
  });

  // ----- EDIT MODE: prefill from the existing recipe -----
  useEffect(() => {
    if (!isEdit) return;
    let alive = true;
    setLoadingExisting(true);
    api
      .getRecipe(editId)
      .then((data) => {
        if (!alive) return;
        const r = data?.recipe;
        if (!r) return;
        setForm((f) => ({
          ...f,
          title:         r.title ?? "",
          cuisine:       r.cuisine ?? "",
          category:      r.category ?? "",
          description:   r.description ?? "",
          servings:      r.servings ?? 2,
          cookTime:      r.cook_time ?? "",
          ingredients:
            Array.isArray(r.ingredients) && r.ingredients.length > 0
              ? r.ingredients.map((i) => ({
                  qty: i.qty ?? "",
                  unit: i.unit ?? "",
                  name: i.name ?? "",
                }))
              : f.ingredients,
          steps:
            Array.isArray(r.steps) && r.steps.length > 0
              ? r.steps
              : f.steps,
          videoUrls:
            Array.isArray(r.video_urls) && r.video_urls.length > 0
              ? r.video_urls
              : [""],
          // Existing photos come back as base64 strings — store them
          // directly in form.photos so the user can re-arrange them or
          // delete some without re-uploading the originals.
          photos: Array.isArray(r.photos) ? r.photos : [],
          // Same for uploaded videos.
          videos: Array.isArray(r.videos) ? r.videos : [],
          coverIndex:    r.cover_index ?? 0,
          tags:          Array.isArray(r.tags)      ? r.tags      : [],
          dietary:       Array.isArray(r.dietary)   ? r.dietary   : [],
          difficulty:    r.difficulty ?? "Easy",
          allergens:     Array.isArray(r.allergens) ? r.allergens : [],
          allowComments: r.allow_comments !== false,
          allowSave:     r.allow_save     !== false,
        }));
      })
      .catch(() => {
        if (alive) {
          setPublishError("Couldn't load this recipe — it may have been deleted.");
        }
      })
      .finally(() => alive && setLoadingExisting(false));
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editId]);

  const update = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e?.target ? e.target.value : e }));

  const updateIngredient = (i, key, value) => {
    setForm((f) => ({
      ...f,
      ingredients: f.ingredients.map((row, idx) =>
        idx === i ? { ...row, [key]: value } : row
      ),
    }));
  };
  const addIngredient = () =>
    setForm((f) => ({
      ...f,
      ingredients: [...f.ingredients, { qty: "", unit: "", name: "" }],
    }));
  const removeIngredient = (i) =>
    setForm((f) => ({
      ...f,
      ingredients: f.ingredients.filter((_, idx) => idx !== i),
    }));

  const updateStep = (i, value) => {
    setForm((f) => ({
      ...f,
      steps: f.steps.map((s, idx) => (idx === i ? value : s)),
    }));
  };
  const addStep = () => setForm((f) => ({ ...f, steps: [...f.steps, ""] }));
  const removeStep = (i) =>
    setForm((f) => ({
      ...f,
      steps: f.steps.filter((_, idx) => idx !== i),
    }));

  // ---- photos ----
  const addPhotos = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    setForm((f) => ({ ...f, photos: [...f.photos, ...files] }));
  };
  const removePhoto = (i) =>
    setForm((f) => {
      const next = f.photos.filter((_, idx) => idx !== i);
      let cover = f.coverIndex;
      if (i === cover) cover = 0;
      else if (i < cover) cover = cover - 1;
      return { ...f, photos: next, coverIndex: Math.max(0, Math.min(cover, next.length - 1)) };
    });
  const setCover = (i) => setForm((f) => ({ ...f, coverIndex: i }));

  // ---- videos ----
  // Hard size cap per file. MongoDB documents top out at 16MB and we
  // already eat into that with photos + text, so we restrict each clip
  // to ~6MB raw (≈8MB base64-encoded).
  const VIDEO_MAX_BYTES = 6 * 1024 * 1024;
  const VIDEO_MAX_COUNT = 2;

  const addVideos = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const accepted = [];
    const rejected = [];
    for (const f of files) {
      if (f.size > VIDEO_MAX_BYTES) {
        rejected.push(`${f.name} is too big (${(f.size / 1024 / 1024).toFixed(1)} MB)`);
      } else {
        accepted.push(f);
      }
    }
    setForm((f) => {
      const merged = [...f.videos, ...accepted].slice(0, VIDEO_MAX_COUNT);
      return { ...f, videos: merged };
    });
    if (rejected.length > 0) {
      setPublishError(
        `Skipped ${rejected.length} clip(s): ${rejected.join(", ")}. ` +
          `Max ${(VIDEO_MAX_BYTES / 1024 / 1024).toFixed(0)} MB per file — ` +
          `try a shorter clip, or paste a YouTube link instead.`
      );
    }
  };
  const removeVideo = (i) =>
    setForm((f) => ({ ...f, videos: f.videos.filter((_, idx) => idx !== i) }));

  const updateVideoUrl = (i, value) =>
    setForm((f) => ({
      ...f,
      videoUrls: f.videoUrls.map((u, idx) => (idx === i ? value : u)),
    }));
  const addVideoUrl = () =>
    setForm((f) => ({ ...f, videoUrls: [...f.videoUrls, ""] }));
  const removeVideoUrl = (i) =>
    setForm((f) => ({
      ...f,
      videoUrls: f.videoUrls.length === 1 ? [""] : f.videoUrls.filter((_, idx) => idx !== i),
    }));

  const toggleDietary = (label) => {
    setForm((f) => ({
      ...f,
      dietary: f.dietary.includes(label)
        ? f.dietary.filter((d) => d !== label)
        : [...f.dietary, label],
    }));
  };

  const toggleAllergen = (label) => {
    setForm((f) => ({
      ...f,
      allergens: f.allergens.includes(label)
        ? f.allergens.filter((a) => a !== label)
        : [...f.allergens, label],
    }));
  };

  const addTag = (e) => {
    if (e.key !== "Enter") return;
    e.preventDefault();
    const v = form.tagInput.trim();
    if (!v || form.tags.includes(v)) return;
    setForm((f) => ({ ...f, tags: [...f.tags, v], tagInput: "" }));
  };
  const removeTag = (t) =>
    setForm((f) => ({ ...f, tags: f.tags.filter((x) => x !== t) }));

  const [publishing, setPublishing] = useState(false);
  const [publishError, setPublishError] = useState("");
  // Field-level validation errors, keyed by field name (e.g. "title",
  // "cookTime", "ingredient_0_qty"). Cleared as the user fixes them.
  const [fieldErrors, setFieldErrors] = useState({});

  /**
   * Run all client-side validators on the current form. Returns an
   * object of { fieldKey: errorMessage }; empty when everything is OK.
   */
  function validateForm() {
    const errs = {};
    if (!form.title || form.title.trim().length < 3) {
      errs.title = "Title needs at least 3 characters.";
    }
    if (!form.cuisine) errs.cuisine = "Pick a cuisine.";
    if (!form.category) errs.category = "Pick a category.";
    if (!form.description || form.description.trim().length === 0) {
      errs.description = "Add a short description.";
    }
    if (!(form.servings >= 1 && form.servings <= 99)) {
      errs.servings = "Servings must be 1–99.";
    }
    // Cook time — only validate if the user typed something
    const tv = validateTime(form.cookTime);
    if (!tv.ok) errs.cookTime = tv.error;

    // Ingredient quantities — only validate non-empty rows
    form.ingredients.forEach((ing, i) => {
      if (!ing) return;
      const qv = validateQty(ing.qty);
      if (!qv.ok) errs[`ingredient_${i}_qty`] = qv.error;
    });

    // Need at least one ingredient with a name
    if (form.ingredients.filter((i) => (i.name || "").trim()).length === 0) {
      errs.ingredientsList = "Add at least one ingredient.";
    }
    // And at least one step
    if (form.steps.filter((s) => (s || "").trim()).length === 0) {
      errs.stepsList = "Add at least one cooking step.";
    }
    return errs;
  }

  /** Clear a single field's error as the user starts editing it. */
  function clearError(key) {
    setFieldErrors((errs) => {
      if (!errs[key]) return errs;
      const next = { ...errs };
      delete next[key];
      return next;
    });
  }

  const handlePublish = async (e) => {
    e.preventDefault();

    // Block submission on any client-side validation error. Scroll
    // the first one into view so the user can see what's wrong.
    const errs = validateForm();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      const count = Object.keys(errs).length;
      setPublishError(
        `${count} field${count === 1 ? "" : "s"} need attention — see the highlighted rows.`
      );
      // Give React a tick to paint the error state, then scroll.
      setTimeout(() => {
        const first = document.querySelector("[data-field-error]");
        first?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 50);
      return;
    }
    setFieldErrors({});
    setPublishError("");
    setPublishing(true);
    try {
      // Convert File objects → resized base64 JPEGs. Strings (existing
      // photos from edit mode) pass through unchanged.
      const photosOut = await serializePhotos(form.photos);

      // Same idea for videos — Files get base64-encoded, existing strings
      // (loaded from DB in edit mode) pass through unchanged.
      const videosOut = await serializeVideos(form.videos);

      const payload = {
        title:          form.title,
        cuisine:        form.cuisine,
        category:       form.category,
        description:    form.description,
        servings:       form.servings,
        cook_time:      form.cookTime,
        ingredients:    form.ingredients.filter((i) => (i.name || "").trim()),
        steps:          form.steps.filter((s) => s.trim()),
        photos:         photosOut,
        videos:         videosOut,
        video_urls:     form.videoUrls.filter((u) => u.trim()),
        cover_index:    Math.min(form.coverIndex, Math.max(0, photosOut.length - 1)),
        photo_count:    photosOut.length,
        video_count:    videosOut.length + form.videoUrls.filter((u) => u.trim()).length,
        tags:           form.tags,
        dietary:        form.dietary,
        difficulty:     form.difficulty,
        allergens:      form.allergens,
        allow_comments: form.allowComments,
        allow_save:     form.allowSave,
      };
      if (isEdit) {
        await api.updateRecipe(editId, payload);
        navigate(`/recipes/${editId}`);
      } else {
        await api.createRecipe(payload);
        navigate("/home");
      }
    } catch (err) {
      if (err instanceof ApiError && err.errors) {
        const firstError = Object.values(err.errors)[0]?.[0];
        setPublishError(firstError || err.message);
      } else {
        setPublishError(
          err.message ||
            "Couldn't publish your recipe. Is the API running on port 8000?"
        );
      }
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 text-forest-700">
      {/* ============ NAVBAR ============ */}
      <header className="relative z-30 px-4 sm:px-6 pt-4">
        <nav className="mx-auto max-w-7xl rounded-full bg-cream-50/90 backdrop-blur-md border border-forest-500/10 shadow-soft px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link to="/home">
            <Logo />
          </Link>
          <ul className="hidden lg:flex items-center gap-7 text-[15px]">
            {navLinks.map((l) => (
              <li key={l.label}>
                <Link
                  to={l.to}
                  className={`relative transition-colors ${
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
      </header>

      {/* ============ PAGE ============ */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10">
        <div className="bg-cream-50 rounded-[2rem] border border-forest-500/8 shadow-soft p-6 sm:p-10">
          {/* Header */}
          <div className="flex items-start justify-between gap-6 mb-8">
            <div className="flex items-start gap-5 flex-1 min-w-0">
              <button
                onClick={() => navigate("/home")}
                className="inline-flex items-center gap-1 text-[13px] text-forest-500/70 hover:text-forest-700 mt-3 transition-colors shrink-0"
              >
                <ChevronLeft size={15} />
                Back
              </button>
              <div className="min-w-0">
                <h1 className="font-serif text-3xl sm:text-4xl text-forest-700 leading-tight">
                  {isEdit ? (
                    <>
                      Edit <span className="italic text-ember-500">your</span> recipe
                    </>
                  ) : (
                    <>
                      Share <span className="italic text-ember-500">your</span> recipe
                    </>
                  )}
                </h1>
                <p className="text-[13.5px] text-forest-500/65 mt-1">
                  {isEdit
                    ? loadingExisting
                      ? "Loading the latest version…"
                      : "Tweak anything — your followers will see the update right away."
                    : "Inspire others with your delicious creation ✨"}
                </p>
              </div>
            </div>
            <button className="shrink-0 inline-flex items-center gap-1.5 border border-forest-500/15 hover:border-forest-500/30 rounded-full px-4 py-2 text-[13px] text-forest-700 hover:bg-forest-500/5 transition-all">
              Save as draft
            </button>
          </div>

          {/* Two-column layout */}
          <form onSubmit={handlePublish} className="grid lg:grid-cols-[1fr_360px] gap-8">
            {/* ===================== LEFT — main form ===================== */}
            <div className="space-y-10 min-w-0">
              {/* 1. Basics */}
              <section>
                <h2 className="font-serif text-[1.35rem] text-forest-700 mb-5">
                  1. Add the basics
                </h2>
                <div className="space-y-4">
                  <Field
                    label="Recipe title"
                    required
                    placeholder="e.g. Creamy Garlic Mushroom Pasta"
                    value={form.title}
                    onChange={(e) => {
                      clearError("title");
                      update("title")(e);
                    }}
                    error={fieldErrors.title}
                  />

                  <div className="grid sm:grid-cols-2 gap-4">
                    <SelectField
                      label="Cuisine"
                      required
                      value={form.cuisine}
                      onChange={(e) => {
                        clearError("cuisine");
                        update("cuisine")(e);
                      }}
                      options={cuisineOptions}
                      placeholder="Select cuisine"
                      error={fieldErrors.cuisine}
                    />
                    <SelectField
                      label="Category"
                      required
                      value={form.category}
                      onChange={(e) => {
                        clearError("category");
                        update("category")(e);
                      }}
                      options={categoryOptions}
                      placeholder="Select category"
                      error={fieldErrors.category}
                    />
                  </div>

                  <FieldArea
                    label="Short description"
                    required
                    placeholder="A short and tempting description of your recipe..."
                    value={form.description}
                    onChange={(e) => {
                      clearError("description");
                      update("description")(e);
                    }}
                    maxLength={160}
                    rows={4}
                    error={fieldErrors.description}
                  />

                  <div className="grid sm:grid-cols-2 gap-4 pt-1">
                    <div>
                      <label className="block text-[12.5px] font-medium text-forest-700 mb-1.5 inline-flex items-center gap-1.5">
                        <Users size={13} className="text-forest-500/55" />
                        Servings
                      </label>
                      <Stepper
                        value={form.servings}
                        onChange={(v) => {
                          clearError("servings");
                          setForm((f) => ({ ...f, servings: Math.max(1, v) }));
                        }}
                      />
                      {fieldErrors.servings && (
                        <span className="mt-1 block text-[11.5px] text-ember-600">
                          {fieldErrors.servings}
                        </span>
                      )}
                    </div>
                    <Field
                      label={
                        <span className="inline-flex items-center gap-1.5">
                          <Clock size={13} className="text-forest-500/55" />
                          Cook time
                        </span>
                      }
                      placeholder="e.g. 30 mins or 1 hr 15 min"
                      value={form.cookTime}
                      onChange={(e) => {
                        clearError("cookTime");
                        update("cookTime")(e);
                      }}
                      onBlur={() => {
                        // Live-validate when the user leaves the field
                        // so they catch typos immediately.
                        const v = validateTime(form.cookTime);
                        if (!v.ok) {
                          setFieldErrors((errs) => ({
                            ...errs,
                            cookTime: v.error,
                          }));
                        } else if (v.normalized && v.normalized !== form.cookTime) {
                          // Auto-normalize bare numbers → "X mins"
                          setForm((f) => ({ ...f, cookTime: v.normalized }));
                        }
                      }}
                      error={fieldErrors.cookTime}
                    />
                  </div>
                </div>
              </section>

              {/* 2. Ingredients */}
              <section>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-serif text-[1.35rem] text-forest-700">
                    2. Ingredients
                  </h2>
                  <button
                    type="button"
                    onClick={addIngredient}
                    className="inline-flex items-center gap-1.5 border border-forest-500/15 hover:border-forest-500/30 rounded-full px-3.5 py-1.5 text-[12.5px] text-forest-700 hover:bg-forest-500/5 transition-all"
                  >
                    <Plus size={13} />
                    Add ingredient
                  </button>
                </div>
                <div className="space-y-2.5">
                  {form.ingredients.map((row, i) => {
                    const qtyErr = fieldErrors[`ingredient_${i}_qty`];
                    const qtyBorder = qtyErr
                      ? "border-ember-500 bg-ember-500/5"
                      : "border-forest-500/10 focus:border-ember-500/50 focus:bg-white";
                    return (
                      <div key={i} data-field-error={qtyErr ? "" : undefined}>
                        <div className="flex items-center gap-2">
                          <span className="text-forest-500/40 cursor-grab shrink-0">
                            <GripVertical size={15} />
                          </span>
                          <input
                            type="text"
                            inputMode="decimal"
                            placeholder="Qty"
                            value={row.qty}
                            onChange={(e) => {
                              clearError(`ingredient_${i}_qty`);
                              updateIngredient(i, "qty", e.target.value);
                            }}
                            onBlur={() => {
                              const v = validateQty(row.qty);
                              if (!v.ok) {
                                setFieldErrors((errs) => ({
                                  ...errs,
                                  [`ingredient_${i}_qty`]: v.error,
                                }));
                              }
                            }}
                            aria-invalid={!!qtyErr}
                            className={`w-20 sm:w-24 bg-cream-100 outline-none rounded-full px-3.5 py-2 text-[13px] placeholder:text-forest-500/40 transition-all border ${qtyBorder}`}
                          />
                          <select
                            value={row.unit}
                            onChange={(e) =>
                              updateIngredient(i, "unit", e.target.value)
                            }
                            className="w-24 sm:w-28 bg-cream-100 border border-forest-500/10 focus:border-ember-500/50 focus:bg-white outline-none rounded-full px-3.5 py-2 text-[13px] text-forest-700 transition-all cursor-pointer"
                          >
                            {unitOptions.map((u) => (
                              <option key={u} value={u}>
                                {u || "unit"}
                              </option>
                            ))}
                          </select>
                          <input
                            type="text"
                            placeholder="Ingredient name"
                            value={row.name}
                            onChange={(e) => {
                              clearError("ingredientsList");
                              updateIngredient(i, "name", e.target.value);
                            }}
                            className="flex-1 bg-cream-100 border border-forest-500/10 focus:border-ember-500/50 focus:bg-white outline-none rounded-full px-4 py-2 text-[13px] placeholder:text-forest-500/40 transition-all"
                          />
                          <button
                            type="button"
                            onClick={() => removeIngredient(i)}
                            aria-label="Remove ingredient"
                            className="h-8 w-8 grid place-items-center rounded-full text-forest-500/55 hover:text-ember-500 hover:bg-ember-500/8 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </div>
                        {qtyErr && (
                          <p className="mt-1 ml-7 text-[11.5px] text-ember-600">
                            {qtyErr}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
                {fieldErrors.ingredientsList && (
                  <p
                    className="mt-2 text-[12px] text-ember-600"
                    data-field-error=""
                  >
                    {fieldErrors.ingredientsList}
                  </p>
                )}
                <p className="text-[11.5px] text-forest-500/60 mt-3">
                  Tip: Be specific with measurements for best results.
                </p>
              </section>

              {/* 3. Steps */}
              <section>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-serif text-[1.35rem] text-forest-700">
                    3. Steps
                  </h2>
                  <button
                    type="button"
                    onClick={addStep}
                    className="inline-flex items-center gap-1.5 border border-forest-500/15 hover:border-forest-500/30 rounded-full px-3.5 py-1.5 text-[12.5px] text-forest-700 hover:bg-forest-500/5 transition-all"
                  >
                    <Plus size={13} />
                    Add step
                  </button>
                </div>
                <div className="space-y-2.5">
                  {form.steps.map((step, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <span className="h-8 w-8 grid place-items-center rounded-full bg-cream-100 text-forest-700 text-[12.5px] font-semibold shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <input
                        type="text"
                        placeholder="Describe this step..."
                        value={step}
                        onChange={(e) => {
                          clearError("stepsList");
                          updateStep(i, e.target.value);
                        }}
                        className="flex-1 bg-cream-100 border border-forest-500/10 focus:border-ember-500/50 focus:bg-white outline-none rounded-full px-4 py-2 text-[13px] placeholder:text-forest-500/40 transition-all"
                      />
                      <button
                        type="button"
                        onClick={() => removeStep(i)}
                        aria-label="Remove step"
                        className="h-8 w-8 grid place-items-center rounded-full text-forest-500/55 hover:text-ember-500 hover:bg-ember-500/8 transition-colors mt-0.5"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
                {fieldErrors.stepsList && (
                  <p
                    className="mt-2 text-[12px] text-ember-600"
                    data-field-error=""
                  >
                    {fieldErrors.stepsList}
                  </p>
                )}
                <p className="text-[11.5px] text-forest-500/60 mt-3">
                  Tip: Write clear steps to help others cook with confidence.
                </p>
              </section>

              {/* 4. Photo */}
              <section>
                <div className="flex items-baseline justify-between mb-5">
                  <h2 className="font-serif text-[1.35rem] text-forest-700">
                    4. Add photos
                  </h2>
                  <span className="text-[11.5px] text-forest-500/55">
                    {form.photos.length > 0
                      ? `${form.photos.length} photo${form.photos.length === 1 ? "" : "s"} · star one as the thumbnail`
                      : "First photo becomes the thumbnail"}
                  </span>
                </div>

                {/* Drop / upload zone */}
                <label className="block">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addPhotos(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div className="border-2 border-dashed border-forest-500/15 hover:border-ember-500/40 rounded-2xl p-8 sm:p-10 grid place-items-center text-center bg-cream-100/50 hover:bg-cream-100 transition-all cursor-pointer">
                    <UploadCloud size={28} className="text-forest-500/55 mb-3" />
                    <p className="text-[14px] font-medium text-forest-700">
                      Upload appetizing photos
                    </p>
                    <p className="text-[11.5px] text-forest-500/60 mt-1">
                      PNG, JPG or WEBP · up to 5MB each · pick as many as you like
                    </p>
                    <span className="mt-4 inline-flex items-center bg-forest-700 hover:bg-forest-800 text-cream-50 px-5 py-2 rounded-full text-[12.5px] font-medium transition-colors">
                      Choose files
                    </span>
                  </div>
                </label>

                {/* Photo grid */}
                {form.photos.length > 0 && (
                  <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                    {form.photos.map((file, i) => {
                      const isCover = i === form.coverIndex;
                      // file can be a File object (new upload) OR a base64
                      // string (loaded from DB in edit mode). Both render
                      // identically — we just have to source the src.
                      const isString = typeof file === "string";
                      const src = isString ? file : URL.createObjectURL(file);
                      const key = isString
                        ? `existing-${i}`
                        : `${file.name}-${i}`;
                      const alt = isString ? `Photo ${i + 1}` : file.name;
                      return (
                        <div
                          key={key}
                          className={`relative aspect-square rounded-2xl overflow-hidden bg-cream-200 group border-2 transition-all ${
                            isCover ? "border-ember-500 shadow-soft" : "border-transparent"
                          }`}
                        >
                          <img
                            src={src}
                            alt={alt}
                            className="w-full h-full object-cover"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-black/10 pointer-events-none" />

                          {isCover ? (
                            <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-ember-500 text-cream-50">
                              <Star size={9} fill="currentColor" />
                              Thumbnail
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setCover(i)}
                              aria-label="Set as thumbnail"
                              title="Set as thumbnail"
                              className="absolute top-2 left-2 h-7 w-7 grid place-items-center rounded-full bg-cream-50/90 hover:bg-cream-50 text-forest-700 hover:text-ember-500 transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Star size={12} />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => removePhoto(i)}
                            aria-label="Remove photo"
                            className="absolute top-2 right-2 h-7 w-7 grid place-items-center rounded-full bg-cream-50/90 hover:bg-ember-500 text-forest-700 hover:text-cream-50 transition-colors opacity-0 group-hover:opacity-100"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                <p className="text-[11.5px] text-forest-500/60 mt-3">
                  Tip: Good photos get more love. Hover any photo to set it as the thumbnail.
                </p>
              </section>

              {/* 5. Videos (optional) */}
              <section>
                <div className="flex items-baseline justify-between mb-5">
                  <h2 className="font-serif text-[1.35rem] text-forest-700">
                    5. Add videos
                  </h2>
                  <span className="text-[11.5px] text-forest-500/55">
                    {form.videos.length > 0
                      ? `${form.videos.length} file${form.videos.length === 1 ? "" : "s"} attached`
                      : "Optional"}
                  </span>
                </div>

                {/* Multi-file upload zone */}
                <label className="block">
                  <input
                    type="file"
                    accept="video/mp4,video/quicktime,video/webm"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addVideos(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <div className="border-2 border-dashed border-forest-500/15 hover:border-ember-500/40 rounded-2xl p-7 sm:p-9 grid place-items-center text-center bg-cream-100/50 hover:bg-cream-100 transition-all cursor-pointer">
                    <Video size={26} className="text-forest-500/55 mb-3" />
                    <p className="text-[14px] font-medium text-forest-700">
                      Upload short cooking videos
                    </p>
                    <p className="text-[11.5px] text-forest-500/60 mt-1">
                      MP4, MOV or WebM · up to 6 MB each · short clips work best
                    </p>
                    <span className="mt-4 inline-flex items-center bg-forest-700 hover:bg-forest-800 text-cream-50 px-5 py-2 rounded-full text-[12.5px] font-medium transition-colors">
                      Choose files
                    </span>
                  </div>
                </label>

                {/* List of uploaded videos — entries are either Files
                    (newly added) or base64 strings (loaded from DB in
                    edit mode). Both render here with a name + size. */}
                {form.videos.length > 0 && (
                  <ul className="mt-4 space-y-2">
                    {form.videos.map((v, i) => {
                      const isString = typeof v === "string";
                      const label = isString
                        ? `Existing clip ${i + 1}`
                        : v.name;
                      const sizeMB = isString
                        ? (v.length / (1024 * 1024)).toFixed(1)
                        : (v.size / (1024 * 1024)).toFixed(1);
                      const key = isString ? `existing-${i}` : `${v.name}-${i}`;
                      return (
                        <li
                          key={key}
                          className="bg-cream-100 border border-forest-500/10 rounded-2xl px-4 py-2.5 flex items-center gap-3"
                        >
                          <div className="h-9 w-9 rounded-xl bg-forest-500 grid place-items-center text-cream-50 shrink-0">
                            <Play size={13} className="ml-0.5" fill="currentColor" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[13px] font-medium text-forest-700 truncate">
                              {label}
                            </p>
                            <p className="text-[11px] text-forest-500/60">
                              {sizeMB} MB
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeVideo(i)}
                            aria-label={`Remove ${label}`}
                            className="h-8 w-8 grid place-items-center rounded-full text-forest-500/55 hover:text-ember-500 hover:bg-ember-500/8 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {/* OR divider */}
                <div className="flex items-center gap-4 my-5">
                  <div className="flex-1 h-px bg-forest-500/10" />
                  <span className="text-[11.5px] text-forest-500/55">
                    or paste links
                  </span>
                  <div className="flex-1 h-px bg-forest-500/10" />
                </div>

                {/* Multiple URL fields */}
                <div className="space-y-2">
                  {form.videoUrls.map((url, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <span className="relative flex-1 block">
                        <span className="absolute inset-y-0 left-3.5 grid place-items-center text-forest-500/55">
                          <LinkIcon size={14} />
                        </span>
                        <input
                          type="url"
                          placeholder="YouTube, Vimeo, Instagram Reels…"
                          value={url}
                          onChange={(e) => updateVideoUrl(i, e.target.value)}
                          className="w-full bg-cream-100 border border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white outline-none rounded-full pl-10 pr-4 py-2.5 text-[13.5px] placeholder:text-forest-500/40 transition-all"
                        />
                      </span>
                      <button
                        type="button"
                        onClick={() => removeVideoUrl(i)}
                        aria-label="Remove URL"
                        className="h-8 w-8 grid place-items-center rounded-full text-forest-500/55 hover:text-ember-500 hover:bg-ember-500/8 transition-colors"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={addVideoUrl}
                    className="inline-flex items-center gap-1.5 text-[12.5px] text-ember-500 hover:text-ember-600 transition-colors px-1 py-1"
                  >
                    <Plus size={12} />
                    Add another link
                  </button>
                </div>

                <p className="text-[11.5px] text-forest-500/60 mt-3">
                  Tip: A 30–60 second clip of the tricky parts goes a long way.
                </p>
              </section>

              {/* Bottom action buttons + error banner */}
              <div className="pt-6 border-t border-forest-500/8 space-y-4">
                {publishError && (
                  <div className="rounded-2xl bg-ember-500/10 border border-ember-500/25 text-ember-600 text-[13px] px-4 py-2.5">
                    {publishError}
                  </div>
                )}
                <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={publishing}
                    className="inline-flex items-center justify-center border border-forest-500/15 hover:border-forest-500/30 rounded-full px-7 py-3 text-[13.5px] text-forest-700 hover:bg-forest-500/5 transition-all disabled:opacity-50"
                  >
                    Save as draft
                  </button>
                  <button
                    type="submit"
                    disabled={publishing}
                    className="inline-flex items-center justify-center gap-2 bg-ember-500 hover:bg-ember-600 disabled:bg-ember-500/60 disabled:cursor-not-allowed text-white px-8 py-3 rounded-full text-[13.5px] font-medium transition-all shadow-soft hover:shadow-card hover:-translate-y-0.5"
                  >
                    <Sparkles size={14} />
                    {publishing
                      ? isEdit
                        ? "Saving…"
                        : "Publishing…"
                      : isEdit
                      ? "Save changes"
                      : "Publish recipe"}
                  </button>
                </div>
              </div>
            </div>

            {/* ===================== RIGHT — preview + details ===================== */}
            <aside className="space-y-5 lg:sticky lg:top-24 lg:self-start min-w-0">
              {/* Recipe preview */}
              <div className="bg-cream-100/80 rounded-[1.5rem] p-5 border border-forest-500/8">
                <h3 className="text-[13px] font-medium text-forest-700 mb-3">
                  Recipe preview
                </h3>
                <div className="relative aspect-[5/4] rounded-2xl bg-cream-200 overflow-hidden mb-4">
                  {form.photos.length > 0 ? (
                    (() => {
                      const cover =
                        form.photos[
                          Math.min(form.coverIndex, form.photos.length - 1)
                        ];
                      const src =
                        typeof cover === "string"
                          ? cover
                          : URL.createObjectURL(cover);
                      return (
                        <img
                          src={src}
                          alt="thumbnail preview"
                          className="w-full h-full object-cover"
                        />
                      );
                    })()
                  ) : (
                    <div className="w-full h-full grid place-items-center text-forest-500/30">
                      <UploadCloud size={28} />
                    </div>
                  )}

                  {form.photos.length > 1 && (
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-medium bg-cream-50/95 text-forest-700 shadow-soft">
                      +{form.photos.length - 1} more
                    </span>
                  )}

                  {(form.videos.length > 0 ||
                    form.videoUrls.some((u) => u.trim())) && (
                    <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10.5px] font-medium bg-forest-700/85 backdrop-blur-sm text-cream-50">
                      <Play size={10} fill="currentColor" />
                      With video
                    </span>
                  )}
                </div>
                <h4 className="font-serif text-[1.25rem] text-forest-700 leading-tight">
                  {form.title || "Your recipe title"}
                </h4>
                <div className="mt-2.5 flex items-center gap-3 text-[12px] text-forest-500/70">
                  <span className="inline-flex items-center gap-1">
                    <Users size={12} />
                    {form.servings} servings
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={12} />
                    {form.cookTime || "—"}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <ChefHat size={12} />
                    {form.difficulty}
                  </span>
                </div>
                {(form.cuisine || form.category) && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {form.cuisine && (
                      <span className="inline-flex px-2.5 py-0.5 rounded-full bg-sage-200 text-forest-700 text-[11px]">
                        {form.cuisine}
                      </span>
                    )}
                    {form.category && (
                      <span className="inline-flex px-2.5 py-0.5 rounded-full bg-peach-200 text-forest-700 text-[11px]">
                        {form.category}
                      </span>
                    )}
                  </div>
                )}
                {form.description && (
                  <p className="mt-3 text-[12.5px] text-forest-500/75 leading-relaxed">
                    {form.description}
                  </p>
                )}
                {form.allergens.length > 0 && (
                  <div className="mt-3 inline-flex items-center gap-1.5 bg-ember-500/10 border border-ember-500/25 text-ember-600 rounded-full px-2.5 py-1 text-[11px]">
                    <AlertTriangle size={11} />
                    Contains: {form.allergens.join(", ")}
                  </div>
                )}
              </div>

              {/* Add details */}
              <div className="bg-cream-100/80 rounded-[1.5rem] p-5 border border-forest-500/8 space-y-5">
                <h3 className="text-[13px] font-medium text-forest-700">
                  Add details
                </h3>

                {/* Tags */}
                <div>
                  <label className="block text-[12px] text-forest-700 mb-1.5">
                    Tags
                  </label>
                  <div className="bg-cream-50 border border-forest-500/10 rounded-2xl px-3 py-2 flex flex-wrap gap-1.5 focus-within:border-ember-500/50 transition-all">
                    {form.tags.map((t) => (
                      <span
                        key={t}
                        className="inline-flex items-center gap-1 bg-forest-500 text-cream-50 px-2 py-0.5 rounded-full text-[11px]"
                      >
                        {t}
                        <button
                          type="button"
                          onClick={() => removeTag(t)}
                          aria-label={`Remove ${t}`}
                          className="hover:text-ember-400"
                        >
                          <X size={10} />
                        </button>
                      </span>
                    ))}
                    <input
                      type="text"
                      value={form.tagInput}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, tagInput: e.target.value }))
                      }
                      onKeyDown={addTag}
                      placeholder="Add tags (e.g. quick, comfort food)"
                      className="flex-1 min-w-[120px] bg-transparent outline-none text-[12.5px] py-0.5 placeholder:text-forest-500/40"
                    />
                  </div>
                  <p className="text-[10.5px] text-forest-500/55 mt-1.5">
                    Press Enter to add
                  </p>
                </div>

                {/* Dietary preferences */}
                <div>
                  <label className="block text-[12px] text-forest-700 mb-2">
                    Dietary preferences
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {dietaryOptions.map(({ label, icon: Icon }) => {
                      const on = form.dietary.includes(label);
                      return (
                        <button
                          type="button"
                          key={label}
                          onClick={() => toggleDietary(label)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] border transition-all ${
                            on
                              ? "bg-sage-200 border-sage-400 text-forest-700"
                              : "bg-cream-50 border-forest-500/10 text-forest-500/70 hover:border-forest-500/25"
                          }`}
                        >
                          {Icon && (
                            <Icon
                              size={10}
                              className={on ? "text-ember-500" : ""}
                              fill={on && Icon === Heart ? "currentColor" : "none"}
                            />
                          )}
                          {label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11.5px] text-forest-500/65 hover:text-ember-500 transition-colors"
                    >
                      <Plus size={10} />
                      Add another
                    </button>
                  </div>
                </div>

                {/* Difficulty */}
                <div>
                  <label className="block text-[12px] text-forest-700 mb-2">
                    Difficulty
                  </label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {difficultyLevels.map((d) => {
                      const on = form.difficulty === d.label;
                      return (
                        <button
                          type="button"
                          key={d.label}
                          onClick={() =>
                            setForm((f) => ({ ...f, difficulty: d.label }))
                          }
                          title={d.desc}
                          className={`flex flex-col items-center gap-1 px-1 py-2 rounded-xl border transition-all ${
                            on
                              ? "bg-sage-200 border-sage-400"
                              : "bg-cream-50 border-forest-500/10 hover:border-forest-500/25"
                          }`}
                        >
                          <span className="flex items-center gap-0.5">
                            {[1, 2, 3].map((dot) => (
                              <ChefHat
                                key={dot}
                                size={11}
                                className={
                                  dot <= d.dots
                                    ? on
                                      ? "text-forest-700"
                                      : "text-forest-500/55"
                                    : on
                                      ? "text-forest-500/25"
                                      : "text-forest-500/15"
                                }
                                fill={dot <= d.dots ? "currentColor" : "none"}
                              />
                            ))}
                          </span>
                          <span
                            className={`text-[10.5px] ${
                              on
                                ? "text-forest-700 font-medium"
                                : "text-forest-500/70"
                            }`}
                          >
                            {d.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Allergen warnings */}
                <div>
                  <label className="block text-[12px] text-forest-700 mb-2 inline-flex items-center gap-1.5">
                    <AlertTriangle
                      size={11}
                      className="text-ember-500/80"
                    />
                    Contains allergens
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {allergenOptions.map((a) => {
                      const on = form.allergens.includes(a);
                      return (
                        <button
                          type="button"
                          key={a}
                          onClick={() => toggleAllergen(a)}
                          className={`inline-flex items-center px-2.5 py-1 rounded-full text-[11.5px] border transition-all ${
                            on
                              ? "bg-ember-500/12 border-ember-500/40 text-ember-600"
                              : "bg-cream-50 border-forest-500/10 text-forest-500/70 hover:border-forest-500/25"
                          }`}
                        >
                          {a}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[10.5px] text-forest-500/55 mt-1.5">
                    Helps people with food allergies skip your recipe safely.
                  </p>
                </div>
              </div>

              {/* Sharing options */}
              <div className="bg-cream-100/80 rounded-[1.5rem] p-5 border border-forest-500/8">
                <h3 className="text-[13px] font-medium text-forest-700 mb-3">
                  Sharing options
                </h3>
                <div className="space-y-3">
                  <ToggleRow
                    label="Allow comments"
                    on={form.allowComments}
                    onChange={(v) =>
                      setForm((f) => ({ ...f, allowComments: v }))
                    }
                  />
                  <ToggleRow
                    label="Allow others to save this recipe"
                    on={form.allowSave}
                    onChange={(v) => setForm((f) => ({ ...f, allowSave: v }))}
                  />
                </div>
                <div className="mt-4 bg-sage-200/40 border border-sage-300/50 rounded-xl px-3.5 py-2.5 flex items-start gap-2">
                  <Sparkles size={13} className="text-forest-500/70 mt-0.5 shrink-0" />
                  <p className="text-[11.5px] text-forest-700 leading-snug">
                    You can always edit your recipe after publishing.
                  </p>
                </div>
              </div>
            </aside>
          </form>
        </div>
      </main>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Reusable bits                                                       */
/* ------------------------------------------------------------------ */
function Field({ label, required, placeholder, value, onChange, onBlur, type = "text", error }) {
  const errorBorder = error
    ? "border-ember-500 bg-ember-500/5 focus:border-ember-500"
    : "border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white";
  return (
    <label className="block" data-field-error={error ? "" : undefined}>
      <span className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}
        {required && <span className="text-ember-500 ml-0.5">*</span>}
      </span>
      <input
        type={type}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        required={required}
        placeholder={placeholder}
        aria-invalid={!!error}
        className={`w-full bg-cream-100 outline-none rounded-full px-4 py-2.5 text-[13.5px] placeholder:text-forest-500/40 transition-all border ${errorBorder}`}
      />
      {error && (
        <span className="mt-1 block text-[11.5px] text-ember-600">
          {error}
        </span>
      )}
    </label>
  );
}

function FieldArea({ label, required, value, onChange, placeholder, rows = 4, maxLength, error }) {
  const errorBorder = error
    ? "border-ember-500 bg-ember-500/5 focus:border-ember-500"
    : "border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white";
  return (
    <label className="block" data-field-error={error ? "" : undefined}>
      <span className="flex items-center justify-between text-[12.5px] font-medium text-forest-700 mb-1.5">
        <span>
          {label}
          {required && <span className="text-ember-500 ml-0.5">*</span>}
        </span>
      </span>
      <div className="relative">
        <textarea
          value={value}
          onChange={onChange}
          required={required}
          rows={rows}
          maxLength={maxLength}
          placeholder={placeholder}
          aria-invalid={!!error}
          className={`w-full bg-cream-100 outline-none rounded-2xl px-4 py-3 text-[13.5px] placeholder:text-forest-500/40 transition-all resize-none leading-relaxed border ${errorBorder}`}
        />
        {maxLength && (
          <span className="absolute bottom-2.5 right-4 text-[11px] text-forest-500/50">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
      {error && (
        <span className="mt-1 block text-[11.5px] text-ember-600">
          {error}
        </span>
      )}
    </label>
  );
}

function SelectField({ label, required, value, onChange, options, placeholder, error }) {
  const errorBorder = error
    ? "border-ember-500 bg-ember-500/5 focus:border-ember-500"
    : "border-forest-500/10 hover:border-forest-500/20 focus:border-ember-500/50 focus:bg-white";
  return (
    <label className="block" data-field-error={error ? "" : undefined}>
      <span className="block text-[12.5px] font-medium text-forest-700 mb-1.5">
        {label}
        {required && <span className="text-ember-500 ml-0.5">*</span>}
      </span>
      <div className="relative">
        <select
          value={value}
          onChange={onChange}
          required={required}
          aria-invalid={!!error}
          className={`w-full appearance-none bg-cream-100 outline-none rounded-full px-4 pr-9 py-2.5 text-[13.5px] text-forest-700 transition-all cursor-pointer border ${errorBorder}`}
        >
          <option value="" disabled className="text-forest-500/40">
            {placeholder}
          </option>
          {options.map((o) => (
            <option key={o} value={o}>
              {o}
            </option>
          ))}
        </select>
        <svg
          className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-forest-500/50"
          width="10"
          height="6"
          viewBox="0 0 10 6"
          fill="none"
        >
          <path
            d="M1 1L5 5L9 1"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {error && (
        <span className="mt-1 block text-[11.5px] text-ember-600">
          {error}
        </span>
      )}
    </label>
  );
}

function Stepper({ value, onChange }) {
  return (
    <div className="inline-flex items-center bg-cream-100 border border-forest-500/10 rounded-full overflow-hidden">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        className="h-8 w-8 grid place-items-center text-forest-700 hover:bg-forest-500/8 transition-colors"
        aria-label="Decrease"
      >
        <span className="text-[16px] leading-none">−</span>
      </button>
      <span className="w-7 text-center text-[13.5px] text-forest-700 font-medium">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        className="h-8 w-8 grid place-items-center text-forest-700 hover:bg-forest-500/8 transition-colors"
        aria-label="Increase"
      >
        <span className="text-[16px] leading-none">+</span>
      </button>
    </div>
  );
}

/**
 * Convert the form.photos array (which may contain File objects from
 * fresh uploads AND base64 strings from edit-mode prefill) into a
 * homogeneous array of base64 strings ready to send to the backend.
 *
 * Files get resized to 1200px wide JPEG @ 0.78 quality so the entire
 * recipe document stays well under MongoDB's 16MB ceiling.
 */
async function serializePhotos(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const out = [];
  for (const item of items) {
    if (typeof item === "string") {
      out.push(item); // already a base64 data URL
    } else if (item instanceof File || item instanceof Blob) {
      try {
        out.push(await resizeFileToDataUrl(item, 1200, 0.78));
      } catch {
        // Skip files we can't read — better than failing the whole save.
      }
    }
  }
  return out;
}

function resizeFileToDataUrl(file, maxWidth = 1200, quality = 0.78) {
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
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = reader.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/**
 * Convert the form.videos array (Files + existing base64 strings)
 * into a homogeneous array of base64 data URLs.
 *
 * Unlike photos, we DON'T re-encode videos — there's no in-browser way
 * to compress a video without huge effort. We just read the File raw
 * into a data URL. The size cap on the picker handler keeps everything
 * under MongoDB's 16MB doc limit.
 */
async function serializeVideos(items) {
  if (!Array.isArray(items) || items.length === 0) return [];
  const out = [];
  for (const item of items) {
    if (typeof item === "string") {
      out.push(item);
    } else if (item instanceof File || item instanceof Blob) {
      try {
        out.push(await fileToDataUrl(item));
      } catch {
        // skip on failure
      }
    }
  }
  return out;
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

/* ------------------------------------------------------------------ */
/* Form-level validators                                              */
/* ------------------------------------------------------------------ */

/**
 * Validate cook-time strings. Accepts:
 *   "30", "30m", "30 min", "30 mins", "30 minutes",
 *   "1h", "1 hr", "1 hour", "1 hours",
 *   "1h 30m", "1 hr 30 min", "1 hour 30 minutes",
 *   "1.5 hours"
 *
 * Returns { ok: true, normalized } or { ok: false, error }.
 */
export function validateTime(raw) {
  const s = (raw ?? "").trim();
  if (!s) return { ok: true, normalized: "" };
  const lower = s.toLowerCase();

  // Pure number → assume minutes
  if (/^\d+(\.\d+)?$/.test(lower)) {
    return { ok: true, normalized: `${lower} mins` };
  }

  // "Xh Ym" / "X hr Y min" combinations
  const combo = /^(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\s*(\d+(?:\.\d+)?)\s*(?:m|min|mins|minute|minutes)$/i;
  if (combo.test(lower)) return { ok: true, normalized: lower };

  // Hours only
  if (/^\d+(?:\.\d+)?\s*(?:h|hr|hrs|hour|hours)$/i.test(lower)) {
    return { ok: true, normalized: lower };
  }
  // Minutes only
  if (/^\d+(?:\.\d+)?\s*(?:m|min|mins|minute|minutes)$/i.test(lower)) {
    return { ok: true, normalized: lower };
  }

  return {
    ok: false,
    error: "Use a number or format like '30 mins' / '1 hr 15 min'.",
  };
}

/**
 * Validate ingredient quantity. Accepts numbers, decimals, fractions,
 * and mixed numbers — what people actually type in recipes.
 *   "2", "1.5", "1/2", "1 1/4", ""
 */
export function validateQty(raw) {
  const s = (raw ?? "").trim();
  if (!s) return { ok: true };
  const re = /^(?:\d+(?:\.\d+)?|\d+\s+\d+\/\d+|\d+\/\d+)$/;
  if (!re.test(s)) {
    return {
      ok: false,
      error: "Use a number, decimal, or fraction (e.g. 2, 1.5, 1/2, 1 1/4).",
    };
  }
  return { ok: true };
}

function ToggleRow({ label, on, onChange }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-[13px] text-forest-700 flex-1">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!on)}
        role="switch"
        aria-checked={on}
        className={`relative inline-flex items-center h-6 w-11 rounded-full shrink-0 transition-colors duration-300 ${
          on ? "bg-forest-500" : "bg-forest-500/25"
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-4 w-4 rounded-full bg-cream-50 shadow-md transform transition-transform duration-300 ${
            on ? "translate-x-[24px]" : "translate-x-[4px]"
          }`}
        />
      </button>
    </div>
  );
}
