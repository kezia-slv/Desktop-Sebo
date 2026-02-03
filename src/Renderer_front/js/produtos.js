const API_URL = 'http://localhost:8000/api';

/**
 * Filter products based on UI inputs.
 */
async function filterProducts() {
    const autor = document.getElementById('filter-autor').value;
    const categoria = document.getElementById('filter-categoria').value;
    const genero = document.getElementById('filter-genero').value;
    const minPrice = document.getElementById('filter-min-price').value;
    const maxPrice = document.getElementById('filter-max-price').value;
    const condicao = document.getElementById('filter-condicao').value;

    const params = new URLSearchParams();
    if (autor) params.append('autor', autor);
    if (categoria) params.append('categoria', categoria);
    if (genero) params.append('genero', genero);
    if (minPrice) params.append('preco_min', minPrice);
    if (maxPrice) params.append('preco_max', maxPrice);
    if (condicao) params.append('condicao', condicao);

    try {
        const response = await fetch(`${API_URL}/items?${params.toString()}`);
        if (!response.ok) throw new Error('Failed to fetch items');

        const result = await response.json();
        // Adjust depending on if Laravel returns { data: [...] } (Pagination) or just [...]
        const items = result.data ? result.data : result;
        renderProducts(items);
    } catch (error) {
        console.error('Error filtering products:', error);
        alert('Erro ao carregar produtos.');
    }
}

function renderProducts(items) {
    const container = document.getElementById('produtos-container');
    container.innerHTML = '';

    items.forEach(item => {
        const productEl = document.createElement('div');
        productEl.className = 'product-card';
        productEl.innerHTML = `
            <h3>${item.titulo}</h3>
            <p>Preço: R$ ${parseFloat(item.preco).toFixed(2)}</p>
            <p>Condição: ${item.condicao}</p>
            <button onclick="addToCart(${item.id})">Adicionar ao Carrinho</button>
        `;
        container.appendChild(productEl);
    });
}
