<?php

namespace App\Http\Controllers;

use App\Models\Venda;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class VendasController extends Controller
{
    /**
     * List all sales (Admin view or User history).
     */
    public function index(Request $request): JsonResponse
    {
        $query = Venda::with(['item', 'pedido', 'usuario']);

        if ($request->has('usuario_id')) {
            $query->where('usuario_id', $request->usuario_id);
        }

        $vendas = $query->orderBy('created_at', 'desc')->paginate(20);
        return response()->json($vendas);
    }

    /**
     * Update a sale (e.g., Handle Return/Devolução).
     */
    public function update(Request $request, $id): JsonResponse
    {
        $venda = Venda::findOrFail($id);
        
        $request->validate([
            'status' => 'required|in:concluido,devolvido,cancelado'
        ]);

        $newStatus = $request->status;

        // Business Rule: If returning/cancelling, restore stock
        if ($newStatus === 'devolvido' && $venda->status !== 'devolvido') {
            DB::transaction(function () use ($venda, $newStatus) {
                // Restore Stock
                $item = Item::find($venda->item_id);
                if ($item) {
                    $item->increment('estoque', $venda->quantidade);
                }

                $venda->update(['status' => $newStatus]);
            });

            return response()->json(['message' => 'Venda devolvida e estoque restaurado.']);
        }

        $venda->update(['status' => $newStatus]);

        return response()->json(['message' => 'Status da venda atualizado.', 'venda' => $venda]);
    }
}
