// API Service - Comunicação com o backend
// Usa URL relativa para funcionar tanto localmente quanto na Vercel
const API_BASE = '/api';

// Definir ApiService no escopo global
window.ApiService = {
    async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const config = {
            headers: {
                'Content-Type': 'application/json',
            },
            ...options
        };

        if (options.body) {
            config.body = JSON.stringify(options.body);
        }

        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.message || 'Erro na requisição');
            }
            
            return data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    // Auth
    async login(username, password) {
        return this.request('/auth/login', {
            method: 'POST',
            body: { username, password }
        });
    },

    // Pacientes
    async getPacientes() {
        return this.request('/pacientes');
    },

    async getProximaSenha() {
        return this.request('/pacientes/proxima-senha');
    },

    async createPaciente(pacienteData) {
        return this.request('/pacientes', {
            method: 'POST',
            body: pacienteData
        });
    },

    async updatePacienteSetor(id, setor, usuario, observacoes) {
        return this.request(`/pacientes/${id}/setor`, {
            method: 'PUT',
            body: { setor, usuario, observacoes }
        });
    },

    async updateTriagemPaciente(id, triagemData) {
        return this.request(`/pacientes/${id}/triagem`, {
            method: 'PUT',
            body: triagemData
        });
    },

    async registrarEvolucao(id, evolucaoData) {
        return this.request(`/pacientes/${id}/evolucao`, {
            method: 'POST',
            body: evolucaoData
        });
    },

    async getEvolucoesPaciente(id) {
        return this.request(`/pacientes/${id}/evolucoes`);
    },

    async chamarProximo(setor, usuario) {
        return this.request('/pacientes/chamar-proximo', {
            method: 'POST',
            body: { setor, usuario }
        });
    },

    async getHistoricoChamadas() {
        return this.request('/pacientes/historico/chamadas');
    },

    async getDashboardContadores() {
        return this.request('/pacientes/dashboard/contadores');
    },

    // Dar alta (excluir paciente)
    async darAlta(pacienteId) {
        return this.request(`/pacientes/${pacienteId}`, {
            method: 'DELETE'
        });
    },

    // Atendimentos (para compatibilidade)
    async registrarAtendimento(atendimentoData) {
        return this.request('/atendimentos', {
            method: 'POST',
            body: atendimentoData
        });
    }
};