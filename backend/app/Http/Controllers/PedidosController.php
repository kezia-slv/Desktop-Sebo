<?php

namespace App\Http\Controllers;

use App\Models\Pedido;
use App\Models\Venda;
use App\Models\Item;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;

class PedidosController extends Controller
{
    /**
     * Store a new Order (Direct Sale Flow).
     * Validates stock, creates Order, creates Sales records, subtracts stock.
     */
    public function store(Request $request): JsonResponse
    {
        // 1. Validate Input
        $validator = Validator::make($request->all(), [
            'usuario_id' => 'required|exists:usuarios,id',
            'items' => 'required|array|min:1',
            'items.*.id' => 'required|exists:items,id',
            'items.*.quantity' => 'required|integer|min:1',
        ]);

        if ($validator->fails()) {
            return response()->json(['error' => 'Dados inválidos', 'details' => $validator->errors()], 422);
        }

        $inputItems = $request->input('items');
        $usuarioId = $request->input('usuario_id');

        // 2. Start Transaction
        DB::beginTransaction();

        try {
            $totalPedido = 0;
            $vendasData = [];

            // 3. Process each item (Validate Stock & Calculate Price)
            foreach ($inputItems as $reqItem) {
                $item = Item::lockForUpdate()->find($reqItem['id']); // Lock to prevent race conditions

                if ($item->estoque < $reqItem['quantity']) {
                    throw new \Exception("Estoque insuficiente para o item: {$item->titulo}");
                }

                // Calculate Price per Unit (Apply Discount Logic same as Cart)
                $price = $item->preco;
                $discount = 0;
                if ($item->condicao === 'usado-bom') $discount = 0.20;
                elseif ($item->condicao === 'usado-regular') $discount = 0.40;
                
                $finalUnitPrice = $price * (1 - $discount);
                $subtotal = $finalUnitPrice * $reqItem['quantity'];
                $totalPedido += $subtotal;

                // Prepare Sale Data
                $vendasData[] = [
                    'item' => $item,
                    'quantity' => $reqItem['quantity'],
                    'unit_price' => $finalUnitPrice,
                    'subtotal' => $subtotal
                ];
            }

            // 4. Create Order (Pedido)
            $pedido = Pedido::create([
                'usuario_id' => $usuarioId,
                'total_pedido' => $totalPedido,
                'status' => 'concluido', // Assuming immediate completion for this flow
                'data_pedido' => now()
            ]);

            // 5. Create Sales Records (Vendas) & Update Stock
            foreach ($vendasData as $data) {
                Venda::create([
                    'item_id' => $data['item']->id,
                    'usuario_id' => $usuarioId,
                    'pedido_id' => $pedido->id,
                    'quantidade' => $data['quantity'],
                    'preco_unitario' => $data['unit_price'],
                    'total' => $data['subtotal'],
                    'status' => 'concluido'
                ]);

                // Decrement Stock
                $data['item']->decrement('estoque', $data['quantity']);
            }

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
}
