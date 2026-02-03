import ApiService from '../../Services/ApiService.js';

export default class PdvView {
    constructor() {
        this.api = new ApiService();
        this.carrinho = [];
        this.produtosCache = []; // Cache local para evitar refetch ao filtrar

        this.renderCart = this.renderCart.bind(this);
        this.updateQuantity = this.updateQuantity.bind(this);
        this.removeFromCart = this.removeFromCart.bind(this);
    }

    async render() {
        try {
            const response = await fetch('/src/Renderer_front/Views/Servico/pdv.html');
            const html = await response.text();

            setTimeout(() => {
                this.setupLogic();
                this.loadInitialData();
            }, 0);

            return html;

        } catch (error) {
            console.error(error);
            return `<h1>Erro ao carregar PDV: ${error.message}</h1>`;
        }
    }

    async loadInitialData() {
        // Carregar produtos
        this.loadProducts();
        // Carregar Sidebar
        this.loadSidebar();
        // Carregar Config
        this.loadConfig();
    }

    async loadConfig() {
        try {
            const config = await this.api.buscarConfig();
            if (config.logo_url) {
                const header = document.querySelector('.header');
                // Opcional: Inserir logo ou mudar cores
                // Vamos apenas atualizar o nome da loja se vier diferente
            }
            // Exemplo: Atualizar título se necessário
            // if (config.nome_loja) document.querySelector('.logo-text h1').textContent = config.nome_loja;
        } catch (e) {
            console.error('Erro config', e);
        }
    }

    async loadSidebar() {
        const list = document.querySelector('.categories-list');
        if (!list) return;

        try {
            // Buscando em paralelo
            const [generos, categorias] = await Promise.all([
                this.api.buscarGeneros(),
                this.api.buscarCategorias()
            ]);

            let html = `
             <button class="category-btn active" onclick="window.pdvFilter('todos', this)">
                Todos os Livros <span class="category-count">(-/-)</span>
             </button>
             <div style="padding: 10px 20px; font-weight: bold; color: var(--leather-brown); text-transform: uppercase; font-size: 12px; letter-spacing: 1px;">Gêneros</div>
          `;

            generos.forEach(g => {
                html += `
              <button class="category-btn" onclick="window.pdvFilter('genero:${g.nome_generos}', this)">
                  ${g.nome_generos}
              </button>
              `;
            });

            html += `<div style="padding: 10px 20px; font-weight: bold; color: var(--leather-brown); text-transform: uppercase; font-size: 12px; letter-spacing: 1px; margin-top: 10px;">Categorias</div>`;

            categorias.forEach(c => {
                html += `
              <button class="category-btn" onclick="window.pdvFilter('categoria:${c.nome_categoria}', this)">
                  ${c.nome_categoria}
              </button>
              `;
            });

            list.innerHTML = html;

        } catch (e) {
            console.error('Erro sidebar', e);
            list.innerHTML = '<p style="padding: 20px; color: red;">Erro ao carregar filtros.</p>';
        }
    }

    async loadProducts() {
        try {
            console.log('🔄 loadProducts iniciado...');
            const itens = await this.api.buscarItens();
            console.log('📦 loadProducts recebeu:', itens ? itens.length : 'null/undefined', 'itens');

            if (itens && itens.length > 0) {
                console.log('🔍 Exemplo do primeiro item:', JSON.stringify(itens[0]));
            }

            this.produtosCache = itens || [];
            this.renderProducts(this.produtosCache);
        } catch (error) {
            console.error('❌ Erro ao carregar produtos:', error);
        }
    }

    renderProducts(itens) {
        const grid = document.getElementById('productsGrid');
        if (!grid) return;

        console.log(`🎨 Renderizando ${itens ? itens.length : 0} produtos no grid`);

        if (!itens || itens.length === 0) {
            grid.innerHTML = '<div class="empty-state">Nenhum item encontrado.</div>';
            return;
        }

        try {
            grid.innerHTML = itens.map(item => {
                const imagem = item.caminho_imagem || '../../assets/logo-sebo.jpg';
                const precoVal = parseFloat(item.preco);
                const preco = isNaN(precoVal) ? '0,00' : precoVal.toFixed(2).replace('.', ',');

                const genero = item.nome_genero || '';
                const categoria = item.nome_categoria || '';

                // Escape titulo para evitar erro no onclick
                const tituloEscaped = (item.titulo || '').replace(/'/g, "\\'");

                return `
              <div class="product-card" onclick="window.pdvAddTo('${item.id_item}', '${tituloEscaped}', ${precoVal || 0})">
                  <div class="product-image-container">
                      <img src="${imagem}" alt="${item.titulo}" class="product-image" onerror="this.src='data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'100\' height=\'100\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23ccc\' stroke-width=\'2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3e%3crect x=\'3\' y=\'3\' width=\'18\' height=\'18\' rx=\'2\' ry=\'2\'/%3e%3ccircle cx=\'8.5\' cy=\'8.5\' r=\'1.5\'/%3e%3cpolyline points=\'21 15 16 10 5 21\'/%3e%3c/svg%3e'">
                  </div>
                  <div class="product-info">
                      <div class="product-name" title="${item.titulo}">${item.titulo}</div>
                      <div class="product-price">R$ ${preco}</div>
                  </div>
              </div>
              `;
            }).join('');

            // Update count
            const countEl = document.querySelector('.category-btn.active .category-count');
            if (countEl) countEl.innerText = `(${itens.length})`;

        } catch (error) {
            console.error('Erro ao renderizar grid:', error);
            grid.innerHTML = '<p style="color:red">Erro ao renderizar itens</p>';
        }
    }

    filterProducts(criteria) {
        if (criteria === 'todos') {
            this.renderProducts(this.produtosCache);
            return;
        }

        const [type, value] = criteria.split(':');
        const filtered = this.produtosCache.filter(item => {
            if (type === 'genero') {
                return item.nome_genero === value;
            }
            if (type === 'categoria') {
                return item.nome_categoria === value;
            }
            return true;
        });

        this.renderProducts(filtered);
    }

    setupLogic() {
        // ... (Clock logic same as before)
        const updateClock = () => {
            const el = document.getElementById('clock');
            if (el) {
                const now = new Date();
                el.textContent = now.toLocaleTimeString('pt-BR');
            }
        };
        setInterval(updateClock, 1000);
        updateClock();

        // Expose methods
        window.pdvAddTo = (id, name, price) => this.addToCart(id, name, price);

        window.pdvFilter = (criteria, btn) => {
            // Atualiza UI dos botões
            document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');

            this.filterProducts(criteria);
        };

        // Search
        document.getElementById('searchInput')?.addEventListener('input', (e) => {
            const term = e.target.value.toLowerCase();
            const filtered = this.produtosCache.filter(item => {
                return item.titulo.toLowerCase().includes(term) ||
                    (item.isbn && item.isbn.includes(term));
            });
            this.renderProducts(filtered);
        });

        // Cart Actions
        document.getElementById('finalizeSale')?.addEventListener('click', () => this.finalizeSale());
        document.getElementById('clearCart')?.addEventListener('click', () => this.clearCart());

        window.pdvRemove = this.removeFromCart;
        window.pdvUpdate = this.updateQuantity;
    }

    // ... (Cart Logic same as before)
    addToCart(id, name, price) {
        const existing = this.carrinho.find(item => item.id == id);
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
    }
}
