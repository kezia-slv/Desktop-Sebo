export default class ApiService {
    constructor() {
        // Configurável - apontando para o servidor PHP local
        // Caso o usuário rode em outra porta/pasta, deve alterar aqui
        this.baseUrl = 'http://localhost:8000/api';
    }

    async buscarItens(termo = '') {
        try {
            let url = `${this.baseUrl}/item`;
            if (termo) {
                // Se tiver busca, a API precisa suportar. 
                // Por enquanto, o PublicApiController retorna tudo ou id especifico.
                // Vamos pegar tudo e filtrar no front se necessário, 
                // ou depois melhorar a API para aceitar ?q=
                // Por simplicidade agora: pega tudo.
            }

            const response = await fetch(url);
            if (!response.ok) {
                throw new Error(`Erro na API: ${response.status}`);
            }

            const json = await response.json();
            if (json.status === 'success') {
                return json.data;
            } else {
                throw new Error(json.message || 'Erro desconhecido na API');
            }

        } catch (error) {
            console.error('Falha ao buscar itens:', error);
            // Retorna array vazio em caso de erro para não quebrar a tela
            return [];
        }
    }

    // Método auxiliar para formatar preço
    // Método auxiliar para formatar preço
    formatarPreco(valor) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(valor);
    }

    async buscarGeneros() {
        return this._fetch('/generos');
    }

    async buscarCategorias() {
        return this._fetch('/categorias');
    }

    async buscarConfig() {
        return this._fetch('/config');
    }

    async _fetch(endpoint) {
        try {
            const response = await fetch(`${this.baseUrl}${endpoint}`);
            if (!response.ok) throw new Error(`Erro na API (${endpoint}): ${response.status}`);
            const json = await response.json();
            return json.status === 'success' ? json.data : [];
        } catch (e) {
            console.error(e);
            return [];
        }
    }
}
