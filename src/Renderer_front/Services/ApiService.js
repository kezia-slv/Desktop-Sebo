export default class ApiService {
    constructor() {
        // Verifica se temos acesso à API remota via IPC (Electron)
        this.useIPC = typeof window !== 'undefined' && window.api && window.api.remote;

        // Fallback para API HTTP (se precisar)
        this.baseUrl = 'http://localhost:8000/api';

        if (this.useIPC) {
            console.log('✅ ApiService usando IPC (MySQL remoto direto)');
        } else {
            console.log('⚠️  ApiService usando HTTP fallback');
        }
    }

    async buscarItens(termo = '') {
        try {
            // Usa IPC se disponível
            if (this.useIPC) {
                const filtros = termo ? { termo } : {};
                return await window.api.remote.buscarItens(filtros);
            }

            // Fallback HTTP
            let url = `${this.baseUrl}/item`;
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
            return [];
        }
    }

    // Método auxiliar para formatar preço
    formatarPreco(valor) {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(valor);
    }

    async buscarGeneros() {
        if (this.useIPC) {
            return await window.api.remote.buscarGeneros();
        }
        return this._fetch('/generos');
    }

    async buscarCategorias() {
        if (this.useIPC) {
            return await window.api.remote.buscarCategorias();
        }
        return this._fetch('/categorias');
    }

    async buscarConfig() {
        if (this.useIPC) {
            return await window.api.remote.buscarConfig();
        }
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
