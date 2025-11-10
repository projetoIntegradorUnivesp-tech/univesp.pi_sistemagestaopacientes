// Variáveis globais
let currentTicket = null;
let lastCalledTicket = null;

// Configuração do painel
const CONFIG = {
    refreshInterval: 3000, // 3 segundos
    soundEnabled: true
};

document.addEventListener('DOMContentLoaded', function() {
    initializePainel();
    startAutoRefresh();
});

function initializePainel() {
    updateCurrentTime();
    setInterval(updateCurrentTime, 1000);
    loadPainelData();
}

function updateCurrentTime() {
    const now = new Date();
    const timeString = now.toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    const dateString = now.toLocaleDateString('pt-BR', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric'
    });
    
    document.getElementById('currentTime').innerHTML = `
        ${dateString}<br>
        <strong>${timeString}</strong>
    `;
}

async function loadPainelData() {
    try {
        // Carregar histórico de CHAMADAS
        const response = await fetch('http://localhost:3000/api/pacientes/historico/chamadas');
        const result = await response.json();
        
        if (result.success) {
            processChamadasData(result.data);
        }
        
        // Carregar próximas senhas
        const pacientesResponse = await fetch('http://localhost:3000/api/pacientes');
        const pacientesResult = await pacientesResponse.json();
        
        if (pacientesResult.success) {
            updateNextTickets(pacientesResult.data);
        }
        
    } catch (error) {
        console.error('Erro ao carregar dados do painel:', error);
    }
}

function processChamadasData(chamadas) {
    if (chamadas.length > 0) {
        const latestCall = chamadas[0]; // Mais recente
        
        // Verificar se é uma nova chamada
        if (!lastCalledTicket || latestCall.id !== lastCalledTicket.id) {
            // NOVA CHAMADA DETECTADA!
            updateCurrentTicket(latestCall);
            lastCalledTicket = latestCall;
            
            // Tocar som de chamada
            if (CONFIG.soundEnabled) {
                playCallSound();
            }
            
            // Efeito visual
            highlightCurrentTicket();
        }
    } else {
        // Nenhuma chamada - estado de espera
        updateCurrentTicket(null);
    }
}

function updateCurrentTicket(callData) {
    const ticketDisplay = document.getElementById('currentTicketDisplay');
    const ticketNumber = document.getElementById('ticketNumberLarge');
    const patientName = document.getElementById('patientNameLarge');
    const sectorDisplay = document.getElementById('sectorDisplay');
    const sectorIndicator = document.getElementById('currentSectorIndicator');
    
    if (callData) {
        // ATUALIZAR COM NOVA CHAMADA
        ticketNumber.textContent = callData.ticket_number;
        patientName.textContent = callData.patient_name;
        
        const setor = callData.setor_destino;
        const setorNome = getSetorNome(setor);
        
        sectorDisplay.textContent = `DIRIJA-SE PARA: ${setorNome}`;
        sectorDisplay.className = `sector-display sector-${setor}`;
        
        sectorIndicator.textContent = setorNome;
        sectorIndicator.className = `sector-indicator sector-${setor}`;
        
        // Animação da senha
        ticketNumber.classList.add('new-call');
        setTimeout(() => {
            ticketNumber.classList.remove('new-call');
        }, 3000);
        
    } else {
        // ESTADO DE ESPERA
        ticketNumber.textContent = '---';
        patientName.textContent = 'Aguardando chamada...';
        sectorDisplay.textContent = '---';
        sectorDisplay.className = 'sector-display';
        sectorIndicator.textContent = 'AGUARDANDO';
        sectorIndicator.className = 'sector-indicator';
    }
}

function getSetorNome(setor) {
    const setores = {
        'triagem': 'TRIAGEM',
        'atendimento': 'ATENDIMENTO MÉDICO',
        'exames': 'EXAMES',
        'medicacao': 'MEDICAÇÃO',
        'emergencia': 'EMERGÊNCIA'
    };
    return setores[setor] || setor.toUpperCase();
}

function updateNextTickets(pacientes) {
    const nextTicketsList = document.getElementById('nextTicketsList');
    
    if (!pacientes || pacientes.length === 0) {
        nextTicketsList.innerHTML = `
            <div class="next-ticket-item">---</div>
            <div class="next-ticket-item">---</div>
            <div class="next-ticket-item">---</div>
        `;
        return;
    }
    
    // Ordenar pacientes por risco e tempo de espera
    const sortedPacientes = [...pacientes]
        .filter(p => !p.current_sector.includes('alta'))
        .sort((a, b) => {
            const riskOrder = { 'vermelho': 1, 'laranja': 2, 'amarelo': 3, 'verde': 4, 'azul': 5 };
            return riskOrder[a.risk_level] - riskOrder[b.risk_level] || 
                   new Date(a.created_at) - new Date(b.created_at);
        });
    
    // Pegar as próximas 3 senhas
    const nextTickets = sortedPacientes.slice(0, 3);
    
    nextTicketsList.innerHTML = nextTickets.map(paciente => 
        `<div class="next-ticket-item">${paciente.ticket_number}</div>`
    ).join('');
    
    // Completar com placeholders se necessário
    while (nextTicketsList.children.length < 3) {
        const placeholder = document.createElement('div');
        placeholder.className = 'next-ticket-item';
        placeholder.textContent = '---';
        nextTicketsList.appendChild(placeholder);
    }
}

function highlightCurrentTicket() {
    const ticketDisplay = document.getElementById('currentTicketDisplay');
    
    // Remover animação anterior
    ticketDisplay.classList.remove('highlight');
    
    // Forçar reflow
    void ticketDisplay.offsetWidth;
    
    // Adicionar nova animação
    ticketDisplay.classList.add('highlight');
    
    // Remover animação após terminar
    setTimeout(() => {
        ticketDisplay.classList.remove('highlight');
    }, 5000);
}

function playCallSound() {
    const audio = document.getElementById('callSound');
    if (audio) {
        audio.currentTime = 0;
        audio.play().catch(e => console.log('Audio play failed:', e));
    }
}

function startAutoRefresh() {
    setInterval(loadPainelData, CONFIG.refreshInterval);
}

// Inicializar imediatamente
loadPainelData();