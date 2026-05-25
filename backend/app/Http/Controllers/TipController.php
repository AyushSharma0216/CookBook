<?php

namespace App\Http\Controllers;

use App\Models\KitchenTip;
use Illuminate\Http\JsonResponse;

/**
 * Public read for the "Kitchen tip of the day".
 *
 * Returns the single tip currently flagged as `active`. If no tip is
 * active, returns 204 (no content) — the frontend renders nothing in
 * that case so we don't show an empty card.
 */
class TipController extends Controller
{
    public function today(): JsonResponse
    {
        $tip = KitchenTip::where('active', true)
            ->orderByDesc('updated_at')
            ->first();

        if (! $tip) {
            return response()->json(['tip' => null]);
        }

        return response()->json([
            'tip' => [
                'id'          => (string) $tip->getKey(),
                'body'        => $tip->body,
                'attribution' => $tip->attribution,
                'created_at'  => $tip->created_at,
            ],
        ]);
    }
}
