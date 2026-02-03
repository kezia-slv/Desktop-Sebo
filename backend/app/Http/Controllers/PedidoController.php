<?php

namespace App\Http\Controllers;

use App\Models\Item;
use App\Models\Pedido;
use App\Models\Venda;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use App\Http\Requests\StoreVendaRequest;
use Illuminate\Http\JsonResponse;

class PedidoController extends Controller
{
    /**
     * Process a direct sale/order.
     * Validates stock, creates Pedido, creates Vendas, updates Item stock.
     */
    public function store(StoreVendaRequest $request): JsonResponse
    {
        DB::beginTransaction();

        try {
            // Create the main Order (Pedido)
            $pedido = Pedido::create([
                'usuario_id' => $request->usuario_id,
                'data_pedido' => now(),
                'status' => 'pendente', // or 'concluido' for direct sale
                'total_pedido' => 0
            ]);

            $totalPedido = 0;

            foreach ($request->items as $cartItem) {
                // Lock the item row for update to prevent race conditions
                $item = Item::where('id', $cartItem['id'])->lockForUpdate()->first();

                // 1. Validate Stock
                if ($item->estoque < $cartItem['quantity']) {
                    throw new \Exception("Estoque insuficiente para o item: {$item->titulo}");
                }

                // Calculate price (reusing logic or simplified here)
                $price = $item->preco; 
                // Note: ideally call a service to apply same discount logic as CartController
                if ($item->condicao === 'usado-bom') $price *= 0.8; 
                
                $subtotal = $price * $cartItem['quantity'];
                $totalPedido += $subtotal;

                // 2. Create Venda Record (Line Item)
                Venda::create([
                    'pedido_id' => $pedido->id,
                    'usuario_id' => $request->usuario_id,
                    'item_id' => $item->id,
                    'quantidade' => $cartItem['quantity'],
                    'preco_unitario' => $price,
                    'total' => $subtotal,
                    'status' => 'concluido'
                ]);

                // 3. Subtract Stock
                $item->decrement('estoque', $cartItem['quantity']);
            }

            // Update Pedido total
            $pedido->update([
                'total_pedido' => $totalPedido,
                'status' => 'concluido'
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Venda realizada com sucesso!',
                'pedido_id' => $pedido->id,
                'total' => $totalPedido
            ], 201);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => $e->getMessage()], 400);
        }
    }

    /**
     * Handle Item Return (Devolução).
     */
    public function processReturn(Request $request, $vendaId): JsonResponse
    {
        DB::beginTransaction();
        try {
            $venda = Venda::findOrFail($vendaId);
            
            if ($venda->status === 'devolvido') {
                return response()->json(['message' => 'Item já devolvido.'], 400);
            }

            // Update Status
            $venda->update(['status' => 'devolvido']);

            // Restore Stock
            $item = Item::find($venda->item_id);
            $item->increment('estoque', $venda->quantidade);

            // Logic to refund Pedido total could go here

            DB::commit();
            return response()->json(['message' => 'Devolução processada com sucesso.']);

        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }
}
