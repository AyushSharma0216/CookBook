<?php

use App\Http\Controllers\AdminController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\CommunityController;
use App\Http\Controllers\ContactController;
use App\Http\Controllers\GoogleAuthController;
use App\Http\Controllers\CollectionController;
use App\Http\Controllers\ModerationController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\PantryController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\RecipeController;
use App\Http\Controllers\SearchController;
use App\Http\Controllers\StoryController;
use App\Http\Controllers\TipController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::get('google/redirect', [GoogleAuthController::class, 'redirect']);
    Route::get('google/callback', [GoogleAuthController::class, 'callback']);

    // Multi-step signup — send/verify OTP, then finalize register().
    Route::post('signup/send-otp',   [AuthController::class, 'sendSignupOtp']);
    Route::post('signup/verify-otp', [AuthController::class, 'verifySignupOtp']);

    Route::post('register', [AuthController::class, 'register']);
    Route::post('login',    [AuthController::class, 'login']);

    // Admin sessions still need these — keep open.
    Route::middleware('session.auth')->group(function () {
        Route::get('me',     [AuthController::class, 'me']);
        Route::patch('me',   [AuthController::class, 'update']);
        Route::post('logout', [AuthController::class, 'logout']);
    });
});

Route::prefix('recipes')->group(function () {
    // Public reads (feed + single recipe)
    Route::get('/',       [RecipeController::class, 'index']);

    // Personalized "For You" feed — public endpoint, but the response
    // is heavily personalized when the caller is signed in.
    Route::get('for-you', [RecipeController::class, 'forYou']);

    // "Cook from your pantry" — scores recipes by the ingredients the
    // signed-in user already has. Returns empty array for guests.
    Route::get('from-pantry', [RecipeController::class, 'fromPantry']);

    // Public comment list — anyone can read.
    Route::get('{id}/comments', [RecipeController::class, 'listComments']);

    // Authenticated writes / "my own" / saved / engagement
    Route::middleware(['session.auth', 'not-admin'])->group(function () {
        Route::post('/',         [RecipeController::class, 'store']);
        Route::get('mine',       [RecipeController::class, 'mine']);
        Route::get('saved',      [RecipeController::class, 'saved']);
        Route::patch('{id}',     [RecipeController::class, 'update']);
        Route::post('{id}/save', [RecipeController::class, 'toggleSave']);
        Route::post('{id}/like', [RecipeController::class, 'toggleLike']);
        Route::post('{id}/rate', [RecipeController::class, 'rate']);
        Route::post('{id}/comments', [RecipeController::class, 'addComment']);

        Route::get('{id}/report-status', [ReportController::class, 'status']);
        Route::post('{id}/report', [ReportController::class, 'store']);

        // Used by the "Save to collection" modal — tells us which of the
        // user's collections already contain this recipe.
        Route::get('{recipeId}/collections-state', [CollectionController::class, 'forRecipe']);
    });

    // Public single-recipe read — declared last so it doesn't shadow /mine + /saved
    Route::get('{id}',    [RecipeController::class, 'show']);
});

/* -------------------------------------------------------------------- */
/* COLLECTIONS                                                          */
/* -------------------------------------------------------------------- */
Route::prefix('collections')->group(function () {
    // Public/trending feed — anyone can browse.
    Route::get('/', [CollectionController::class, 'index']);

    Route::middleware(['session.auth', 'not-admin'])->group(function () {
        Route::get('mine', [CollectionController::class, 'mine']);
        Route::post('/',   [CollectionController::class, 'store']);
    });

    // Public single-collection — but the controller hides private
    // collections from non-owners.
    Route::get('{id}', [CollectionController::class, 'show']);

    Route::middleware(['session.auth', 'not-admin'])->group(function () {
        Route::patch('{id}',                       [CollectionController::class, 'update']);
        Route::delete('{id}',                      [CollectionController::class, 'destroy']);
        Route::post('{id}/recipes/{recipeId}',     [CollectionController::class, 'addRecipe']);
        Route::delete('{id}/recipes/{recipeId}',   [CollectionController::class, 'removeRecipe']);
        Route::post('{id}/follow',                 [CollectionController::class, 'toggleFollow']);
    });
});

// Public collections by username — used on PublicProfile's Collections tab.
Route::get('users/{username}/collections', [CollectionController::class, 'byUser']);

/* -------------------------------------------------------------------- */
/* STORIES — 24h auto-expiring cooking moments                          */
/* -------------------------------------------------------------------- */
Route::prefix('stories')->group(function () {
    // Public feed (active stories grouped by user). Logged-in users get
    // their `my_view` state populated.
    Route::get('/', [StoryController::class, 'index']);

    Route::middleware(['session.auth', 'not-admin'])->group(function () {
        Route::post('/', [StoryController::class, 'store']);
    });

    Route::get('{id}', [StoryController::class, 'show']);

    Route::middleware(['session.auth', 'not-admin'])->group(function () {
        Route::post('{id}/view', [StoryController::class, 'markViewed']);
        Route::delete('{id}',    [StoryController::class, 'destroy']);
    });
});

// Live-search suggestions — public, MongoDB aggregation only.
Route::get('search/suggest', [SearchController::class, 'suggest']);

// Contact form — public POST. Rate-limited per IP inside the controller.
Route::post('contact', [ContactController::class, 'store']);

// Public read for the "Kitchen tip of the day" — surfaces on Home.
Route::get('tips/today', [TipController::class, 'today']);

/* -------------------------------------------------------------------- */
/* COMMUNITY + NOTIFICATIONS                                            */
/* -------------------------------------------------------------------- */
Route::prefix('community')->group(function () {
    Route::get('feed', [CommunityController::class, 'feed']);

    Route::middleware(['session.auth', 'not-admin'])->group(function () {
        Route::get('following-preview', [CommunityController::class, 'followingPreview']);
        Route::post('posts', [CommunityController::class, 'store']);
        Route::post('posts/{id}/like',     [CommunityController::class, 'toggleLike']);
        Route::post('posts/{id}/comments', [CommunityController::class, 'addComment']);
    });
});

Route::prefix('notifications')->middleware('session.auth')->group(function () {
    Route::get('/', [NotificationController::class, 'index']);
    Route::post('read-all', [NotificationController::class, 'markAllRead']);
    Route::patch('{id}/read', [NotificationController::class, 'markRead']);
});

Route::prefix('pantry')->middleware(['session.auth', 'not-admin'])->group(function () {
    Route::get('/',          [PantryController::class, 'index']);
    Route::post('/',         [PantryController::class, 'store']);
    Route::delete('{ingredient}', [PantryController::class, 'destroy']);
});

/* -------------------------------------------------------------------- */
/* MODERATION (admins / moderators only)                                */
/* -------------------------------------------------------------------- */
Route::prefix('moderation')->middleware(['session.auth', 'moderator'])->group(function () {
    Route::get('recipes', [ModerationController::class, 'recipes']);
    Route::post('reports/{reportId}/dismiss', [ModerationController::class, 'dismissReport']);
    Route::post('reports/{reportId}/reviewed', [ModerationController::class, 'markReviewed']);
    Route::post('recipes/{id}/dismiss-all', [ModerationController::class, 'dismissAllForRecipe']);
    Route::post('recipes/{id}/remove',      [ModerationController::class, 'removeRecipe']);
    Route::post('recipes/{id}/hide',        [ModerationController::class, 'hideRecipe']);
    Route::post('recipes/{id}/restore',     [ModerationController::class, 'restoreRecipe']);
});

/* -------------------------------------------------------------------- */
/* ADMIN — gated by EnsureAdmin (config('admin.emails') + is_admin)     */
/* -------------------------------------------------------------------- */
Route::prefix('admin')->middleware(['session.auth', 'admin'])->group(function () {
    Route::get('stats',    [AdminController::class, 'stats']);
    Route::get('activity', [AdminController::class, 'activity']);
    Route::post('announce', [AdminController::class, 'announce']);

    Route::prefix('recipes')->group(function () {
        Route::get('/',                      [AdminController::class, 'recipes']);
        Route::post('bulk-delete',           [AdminController::class, 'bulkDeleteRecipes']);
        Route::delete('{id}',                [AdminController::class, 'deleteRecipe']);
        Route::post('{id}/feature',          [AdminController::class, 'toggleFeature']);
        Route::post('{id}/pin',              [AdminController::class, 'togglePin']);
    });

    Route::prefix('users')->group(function () {
        Route::get('/',                      [AdminController::class, 'users']);
        Route::delete('{id}',                [AdminController::class, 'deleteUser']);
        Route::post('{id}/ban',              [AdminController::class, 'banUser']);
        Route::post('{id}/unban',            [AdminController::class, 'unbanUser']);
        Route::post('{id}/shadow-ban',       [AdminController::class, 'toggleShadowBan']);
        Route::post('{id}/flag',             [AdminController::class, 'toggleFlag']);
        Route::post('{id}/warn',             [AdminController::class, 'warnUser']);
        Route::post('{id}/note',             [AdminController::class, 'addNote']);
        Route::post('{id}/notify',           [AdminController::class, 'notifyUser']);
    });

    Route::prefix('community')->group(function () {
        Route::get('posts',           [AdminController::class, 'communityPosts']);
        Route::delete('posts/{id}',   [AdminController::class, 'deleteCommunityPost']);
        Route::get('stories',         [AdminController::class, 'stories']);
        Route::delete('stories/{id}', [AdminController::class, 'deleteStory']);
    });

    Route::prefix('tips')->group(function () {
        Route::get('/',                    [AdminController::class, 'listTips']);
        Route::post('/',                   [AdminController::class, 'createTip']);
        Route::patch('{id}',               [AdminController::class, 'updateTip']);
        Route::post('{id}/activate',       [AdminController::class, 'activateTip']);
        Route::post('{id}/deactivate',     [AdminController::class, 'deactivateTip']);
        Route::delete('{id}',              [AdminController::class, 'deleteTip']);
    });

    Route::get('reports', [AdminController::class, 'reports']);
});

Route::prefix('users')->group(function () {
    // Public profile (works for signed-out viewers too)
    Route::get('{username}', [UserController::class, 'show']);

    // Follow / unfollow needs a signed-in viewer
    Route::middleware(['session.auth', 'not-admin'])->group(function () {
        Route::post('{username}/follow', [UserController::class, 'toggleFollow']);
    });
});
