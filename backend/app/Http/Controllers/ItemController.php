<?php

namespace App\Http\Controllers;

use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class ItemController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        // Validation for filtering parameters
        $validated = $request->validate([
            'autor' => 'nullable|string',
            'categoria' => 'nullable|string',
            'genero' => 'nullable|string',
            'condicao' => 'nullable|in:novo,usado-bom,usado-regular',
            'preco_min' => 'nullable|numeric|min:0',
            'preco_max' => 'nullable|numeric|min:0',
        ]);

        $query = Item::with(['autor', 'categoria', 'genero']);

        // Filtering based on validated request parameters
        if (!empty($validated['autor'])) {
            $query->whereHas('autor', function ($q) use ($validated) {
                $q->where('nome', 'like', '%' . $validated['autor'] . '%');
            });
        }

        if (!empty($validated['categoria'])) {
            $query->whereHas('categoria', function ($q) use ($validated) {
                $q->where('nome', $validated['categoria']);
            });
        }

        if (!empty($validated['genero'])) {
            $query->whereHas('genero', function ($q) use ($validated) {
                $q->where('nome', $validated['genero']);
            });
        }

        // Using Scopes defined in Item model if parameters exist
        if (!empty($validated['condicao'])) {
            $query->condicao($validated['condicao']);
        }
        
        if (!empty($validated['preco_min'])) {
            $query->precoMin($validated['preco_min']);
        }
        
        if (!empty($validated['preco_max'])) {
            $query->precoMax($validated['preco_max']);
        }

        // Business Rule: Only show items with stock > 0 for general listing
        // $query->where('estoque', '>', 0);

        $items = $query->paginate(20);

        return response()->json($items);
    }

    public function show($id): JsonResponse
    {
        $item = Item::with(['autor', 'categoria', 'genero'])->findOrFail($id);
        return response()->json($item);
    }
}
