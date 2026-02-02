import ApiService from '../../Services/ApiService.js';

export default class PdvView {
    constructor() {
        this.api = new ApiService();
        this.carrinho = [];
        this.renderCart = this.renderCart.bind(this);
        this.updateQuantity = this.updateQuantity.bind(this);
        this.removeFromCart = this.removeFromCart.bind(this);
    }

    async render() {
        try {
            // 1. Carregar Template HTML
            const response = await fetch('/src/Renderer_front/Views/Servico/pdv.html');
            const html = await response.text();

            // Precisamos manipular o DOM após a inserção (ou agora se usarmos DOMParser)
            // Como o router injeta esse HTML no #app, precisamos esperar a injeção ou usar um artifício.
            // O router chama render() e espera uma string. 
            // Então retornamos a string, mas precisamos ativar os listeners DEPOIS.
            // Solução: Retornar a string e usar um setTimeout(0) para rodar o setupLogic()

            setTimeout(() => {
                this.setupLogic();
                this.loadProducts();
            }, 0);

            return html;

        } catch (error) {
            console.error(error);
            return `<h1>Erro ao carregar PDV: ${error.message}</h1>`;
        }
    }

    async loadProducts() {
        const grid = document.getElementById('productsGrid');
        if (!grid) return;

        try {
            const itens = await this.api.buscarItens();

            if (itens.length === 0) {
                grid.innerHTML = '<p style="grid-column: 1/-1; text-align: center;">Nenhum item encontrado.</p>';
                return;
            }

            grid.innerHTML = itens.map(item => {
                // Ajuste de imagem
                let imagem = ''; // Se tiver imagem, podemos adicionar
                // O layout vintage não destaca imagem no card exemplo, mas tem a propriedade.
                // Vamos seguir o layout do user que mostra: Title, Código, Preço.

                // Código generator (falso se não tiver)
                const codigo = item.isbn || `789123456${item.id_item.toString().padStart(4, '0')}`;

                return `
              <div class="product-card" onclick="window.pdvAddTo('${item.id_item}', '${item.titulo.replace(/'/g, "\\'")}', ${item.preco})">
                  <div class="product-name">${item.titulo}</div>
                  <div class="product-code">Código: ${codigo}</div>
                  <div class="product-price">${this.api.formatarPreco(item.preco)}</div>
              </div>
              `;
            }).join('');

        } catch (error) {
            grid.innerHTML = `<p style="grid-column: 1/-1; text-align: center; color: red;">Erro ao buscar itens: ${error.message}</p>`;
        }
    }

    setupLogic() {
        // Clock
        const updateClock = () => {
            const el = document.getElementById('clock');
            if (el) {
                const now = new Date();
                el.textContent = now.toLocaleTimeString('pt-BR');
            }
        };
        setInterval(updateClock, 1000);
        updateClock();

        // Expose methods to global scope for inline onclicks (User's layout style adaptation)
        window.pdvAddTo = (id, name, price) => {
            this.addToCart(id, name, price);
        };

        // Bind Listeners
        document.getElementById('finalizeSale')?.addEventListener('click', () => this.finalizeSale());
        document.getElementById('clearCart')?.addEventListener('click', () => this.clearCart());

        // Search
        document.getElementById('searchInput')?.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            document.querySelectorAll('.product-card').forEach(card => {
                const name = card.querySelector('.product-name').textContent.toLowerCase();
                const code = card.querySelector('.product-code').textContent.toLowerCase();
                card.style.display = (name.includes(term) || code.includes(term)) ? 'block' : 'none';
            });
        });
    }

    addToCart(id, name, price) {
        const existing = this.carrinho.find(item => item.id == id); // == para aceitar string/int
        if (existing) {
            existing.quantity++;
        } else {
            this.carrinho.push({ id, name, price, quantity: 1 });
        }
        this.renderCart();
    }

    updateQuantity(id, delta) {
        const item = this.carrinho.find(i => i.id == id);
        if (item) {
            item.quantity += delta;
            if (item.quantity <= 0) {
                this.removeFromCart(id);
            } else {
                this.renderCart();
            }
        }
    }

    removeFromCart(id) {
        this.carrinho = this.carrinho.filter(i => i.id != id);
        this.renderCart();
    }

    clearCart() {
        if (confirm('Limpar carrinho?')) {
            this.carrinho = [];
            this.renderCart();
        }
    }

    finalizeSale() {
        if (this.carrinho.length === 0) return alert('Carrinho vazio!');
        const total = this.carrinho.reduce((acc, i) => acc + (i.price * i.quantity), 0);
        alert(`Venda Finalizada!\nTotal: ${this.api.formatarPreco(total)}`);
        this.carrinho = [];
        this.renderCart();
    }

    renderCart() {
        const container = document.getElementById('cartItems');
        if (!container) return;

        if (this.carrinho.length === 0) {
            container.innerHTML = `
              <div class="cart-empty">
                  <div class="cart-empty-icon">🛒</div>
                  <div class="cart-empty-text">Carrinho vazio<br>Adicione livros</div>
              </div>
          `;
        } else {
            container.innerHTML = this.carrinho.map(item => `
              <div class="cart-item">
                  <div class="cart-item-header">
                      <div class="cart-item-name">${item.name}</div>
                      <button class="cart-item-remove" onclick="window.pdvRemove('${item.id}')">×</button>
                  </div>
                  <div class="cart-item-details">
                      <div class="quantity-control">
                          <button class="qty-btn" onclick="window.pdvUpdate('${item.id}', -1)">−</button>
                          <span class="qty-value">${item.quantity}</span>
                          <button class="qty-btn" onclick="window.pdvUpdate('${item.id}', 1)">+</button>
                      </div>
                      <div class="item-subtotal">${this.api.formatarPreco(item.price * item.quantity)}</div>
                  </div>
              </div>
          `).join('');
        }

        // Update Summary
        const subtotal = this.carrinho.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const count = this.carrinho.reduce((sum, item) => sum + item.quantity, 0);

        document.getElementById('subtotal').textContent = this.api.formatarPreco(subtotal);
        document.getElementById('totalValue').textContent = this.api.formatarPreco(subtotal);
        document.getElementById('itemCount').textContent = count;

        // Expose helpers for inline clicks
        window.pdvRemove = this.removeFromCart;
        window.pdvUpdate = this.updateQuantity;
    }
}
