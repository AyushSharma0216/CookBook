<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Pantry endpoints.
 *
 *   GET     /api/pantry              — list the signed-in user's pantry
 *   POST    /api/pantry              — add ingredients (one or many)
 *   DELETE  /api/pantry/{ingredient} — remove a single ingredient
 *
 * All ingredient names are normalized (lowercase + trimmed + collapsed
 * whitespace) before storage so "Paneer", "paneer", and " Paneer "
 * dedupe to the same entry.
 */
class PantryController extends Controller
{
    /** Normalize an ingredient name for storage / matching. */
    public static function normalize(string $name): string
    {
        $name = strtolower(trim($name));
        $name = preg_replace('/\s+/', ' ', $name);
        return $name;
    }

    public function index(Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);
        return response()->json([
            'pantry' => array_values($user?->pantry_ingredients ?? []),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'ingredients'   => ['required', 'array'],
            'ingredients.*' => ['string', 'max:80'],
        ]);

        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $existing = $user->pantry_ingredients ?? [];
        $merged   = $existing;
        foreach ($data['ingredients'] as $raw) {
            $norm = self::normalize((string) $raw);
            if ($norm === '') continue;
            if (! in_array($norm, $merged, true)) {
                $merged[] = $norm;
            }
        }
        // Soft cap so a runaway POST can't blow up the doc.
        $merged = array_slice($merged, 0, 200);
        $user->pantry_ingredients = array_values($merged);
        $user->save();

        return response()->json(['pantry' => array_values($merged)]);
    }

    public function destroy(string $ingredient, Request $request): JsonResponse
    {
        $userId = $request->session()->get('user_id');
        $user   = User::find($userId);
        if (! $user) {
            return response()->json(['message' => 'Unauthenticated.'], 401);
        }

        $target = self::normalize(urldecode($ingredient));
        $next   = array_values(array_filter(
            $user->pantry_ingredients ?? [],
            fn ($x) => self::normalize((string) $x) !== $target
        ));
        $user->pantry_ingredients = $next;
        $user->save();

        return response()->json(['pantry' => $next]);
    }
}
