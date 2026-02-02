<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Item;
use Illuminate\Http\JsonResponse;

class CartController extends Controller
{
    /**
     * Calculate total price including discounts based on condition.
     * Expected Request: { "items": [ { "id": 1, "qt": 2 } ] }
     */
    public function calculateTotal(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'items' => 'required|array',
            'items.*.id' => 'required|integer|exists:items,id',
            'items.*.qt' => 'required|integer|min:1'
        ]);

        $inputItems = $validated['items'];
        $total = 0;
        $details = [];
        $errors = [];

        foreach ($inputItems as $cartItem) {
            $item = Item::find($cartItem['id']);
            
            // Stock Check
            if ($item->estoque < $cartItem['qt']) {
                $errors[] = "Item '{$item->titulo}' possui apenas {$item->estoque} unidades em estoque.";
                continue; // Skip calculation for this item or fail entirely? Failsafe: continue but note error.
            }

            $quantity = $cartItem['qt'];
            $price = $item->preco;
            
            // Discount Logic
            $discount = 0;
            if ($item->condicao === 'usado-bom') {
                $discount = 0.20; // 20% discount
            } elseif ($item->condicao === 'usado-regular') {
                $discount = 0.40; // 40% discount
            }

            $discountedPrice = $price * (1 - $discount);
            $subtotal = $discountedPrice * $quantity;
            $total += $subtotal;

            $details[] = [
                'item_id' => $item->id,
                'titulo' => $item->titulo,
                'original_price' => (float)$price,
                'discount_percent' => $discount * 100,
                'final_unit_price' => (float)$discountedPrice,
                'quantity' => $quantity,
                'subtotal' => (float)$subtotal
            ];
        }

        if (!empty($errors)) {
            return response()->json([
                'error' => 'Estoque insuficiente para alguns itens.',
                'messages' => $errors
            ], 422);
        }

        return response()->json([
            'total' => (float)$total,
            'details' => $details
        ]);
    }
}
