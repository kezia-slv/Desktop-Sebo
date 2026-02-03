const API_URL = 'http://localhost:8000/api';

let cart = []; // [{id: 1, qt: 2}]

/**
 * Add item to local cart and validate stock with server (optional check)
 */
async function addToCart(itemId) {
    // Ideally check stock via API first or handle at checkout
    const existing = cart.find(i => i.id === itemId);
    if (existing) {
        existing.qt++;
    } else {
        cart.push({ id: itemId, qt: 1 });
    }
    updateCartUI();
}

/**
 * Calculate totals by sending cart to backend for precise discount calculation.
 */
async function updateCartUI() {
    if (cart.length === 0) {
        document.getElementById('cart-total').innerText = 'R$ 0.00';
        return;
    }

    try {
        const response = await fetch(`${API_URL}/cart/calculate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items: cart })
        });

        const data = await response.json();

        if (!response.ok) {
            if (data.messages) {
                // Stock errors or similar
                const errorMsg = data.messages.join('\n');
                document.getElementById('cart-total').innerText = 'Erro';
                alert(`Atenção:\n${errorMsg}`);
                return;
            }
        }

        // Render Cart Items with details from backend (discounts applied)
        const detailsContainer = document.getElementById('cart-details');
        detailsContainer.innerHTML = '';
        data.details.forEach(detail => {
            detailsContainer.innerHTML += `
                <div>
                    ${detail.titulo} x${detail.quantity} 
                    (Desc: ${detail.discount_percent}%) 
                    - R$ ${detail.subtotal.toFixed(2)}
                </div>
            `;
        });

        document.getElementById('cart-total').innerText = `R$ ${data.total.toFixed(2)}`;
    } catch (error) {
        console.error('Error calculating cart:', error);
    }
}

/**
 * Finalize Purchase (Checkout)
 */
async function checkout() {
    const usuarioId = 1; // Retrieve logged user ID from session/storage

    try {
        const response = await fetch(`${API_URL}/pedidos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                items: cart.map(i => ({ id: i.id, quantity: i.qt })),
                usuario_id: usuarioId
            })
        });

        const result = await response.json();

        if (!response.ok) {
            if (result.details) {
                // Validation error details
                const messages = Object.values(result.details).flat().join('\n');
                throw new Error(`Erro na validação:\n${messages}`);
            } else {
                throw new Error(result.error || 'Erro na venda');
            }
        }

        alert(`Venda realizada com sucesso! Pedido #${result.pedido_id}\nTotal: R$ ${parseFloat(result.total).toFixed(2)}`);
        cart = []; // Clear cart
        updateCartUI();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}
