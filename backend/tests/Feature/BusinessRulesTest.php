<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Tests\TestCase;
use App\Models\Item;
use App\Models\Usuario;
use App\Models\Pedido;

class BusinessRulesTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Test Product Filtering (ItemController)
     */
    public function test_items_filtering()
    {
        // Setup
        $item1 = Item::factory()->create(['titulo' => 'Livro A', 'preco' => 50, 'condicao' => 'novo']);
        $item2 = Item::factory()->create(['titulo' => 'Livro B', 'preco' => 30, 'condicao' => 'usado-bom']);

        // Test Price Filter
        $response = $this->getJson('/api/items?preco_max=40');
        $response->assertStatus(200)
                 ->assertJsonCount(1, 'data') // Pagination wrapper
                 ->assertJsonFragment(['titulo' => 'Livro B']);

        // Test Condition Filter
        $response = $this->getJson('/api/items?condicao=novo');
        $response->assertStatus(200)
                 ->assertJsonFragment(['titulo' => 'Livro A'])
                 ->assertJsonMissing(['titulo' => 'Livro B']);
    }

    /**
     * Test Cart Logic (CartController)
     */
    public function test_cart_calculation_and_stock_validation()
    {
        $item = Item::factory()->create([
            'preco' => 100,
            'condicao' => 'usado-bom', // Should give 20% discount
            'estoque' => 5
        ]);

        $payload = [
            'items' => [
                ['id' => $item->id, 'qt' => 2]
            ]
        ];

        $response = $this->postJson('/api/cart/calculate', $payload);

        $response->assertStatus(200)
                 ->assertJsonFragment([
                     'original_price' => 100,
                     'discount_percent' => 20,
                     'final_unit_price' => 80,
                     'subtotal' => 160,
                     'total' => 160
                 ]);
        
        // Test Out of Stock
        $payload['items'][0]['qt'] = 10; // Exceeds 5
        $response = $this->postJson('/api/cart/calculate', $payload);
        $response->assertStatus(422)
                 ->assertJsonFragment(['error' => 'Estoque insuficiente para alguns itens.']);
    }

    /**
     * Test Direct Sale Flow (PedidosController)
     */
    public function test_checkout_flow()
    {
        $user = Usuario::factory()->create();
        $item = Item::factory()->create(['preco' => 50, 'estoque' => 10]);

        $payload = [
            'usuario_id' => $user->id,
            'items' => [
                ['id' => $item->id, 'quantity' => 2]
            ]
        ];

        $response = $this->postJson('/api/pedidos', $payload);

        $response->assertStatus(201)
                 ->assertJsonStructure(['message', 'pedido_id', 'total']);

        // Verify Database
        $this->assertDatabaseHas('items', ['id' => $item->id, 'estoque' => 8]); // 10 - 2
        $this->assertDatabaseHas('pedidos', ['usuario_id' => $user->id]);
        $this->assertDatabaseHas('vendas', ['item_id' => $item->id, 'quantidade' => 2]);
    }
}
