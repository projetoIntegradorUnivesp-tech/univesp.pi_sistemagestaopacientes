// Variáveis globais
let pacientes = [];
let pacienteParaMover = null;

document.addEventListener('DOMContentLoaded', function() {
    // Verificar autenticação
    if (!localStorage.getItem('userToken')) {
        window.location.href = 'login.html';
        return;
    }
    
    // Inicializar elementos
    initializeDashboard();
    
    // Event listeners
    setupEventListeners();
    
    // Carregar dados iniciais
    loadDashboardData();
    
    // Atualizar a cada 5 segundos
    setInterval(loadDashboardData, 5000);
});

function initializeDashboard() {
    // Configurar informações do usuário
    document.getElementById('usernameDisplay').textContent = localStorage.getItem('userName') || 'Usuário';
    document.getElementById('userRole').textContent = localStorage.getItem('userRole') || 'usuario';
}

function setupEventListeners() {
    // Botões principais
    document.getElementById('logoutBtn').addEventListener('click', logout);
    document.getElementById('newPatientBtn').addEventListener('click', showNewPatientModal);
    document.getElementById('callNextBtn').addEventListener('click', chamarProximoPaciente);
    
    // Modais
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            const modalId = this.getAttribute('data-modal');
            closeModal(modalId);
        });
    });
    
    // Formulários
    document.getElementById('patientForm').addEventListener('submit', cadastrarPaciente);
    document.getElementById('triagemForm').addEventListener('submit', salvarTriagem);
    document.getElementById('evolucaoForm').addEventListener('submit', salvarEvolucao);
    document.getElementById('movePatientForm').addEventListener('submit', moverPaciente);
    
    // Fechar modais ao clicar fora
    window.addEventListener('click', function(event) {
        if (event.target.classList.contains('modal')) {
            event.target.style.display = 'none';
        }
    });
    
    // Alterar setor atual
    document.getElementById('currentSector').addEventListener('change', function() {
        loadDashboardData();
    });
}

function logout() {
    localStorage.removeItem('userToken');
    localStorage.removeItem('userName');
    localStorage.removeItem('userRole');
    localStorage.removeItem('username');
    window.location.href = 'login.html';
}

function showNewPatientModal() {
    console.log('Abrindo modal novo paciente');
    document.getElementById('patientModal').style.display = 'block';
    document.getElementById('patientForm').reset();
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

function closeModals() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
    pacienteParaMover = null;
}

async function loadDashboardData() {
    try {
        // Carregar contadores
        const contadoresResult = await ApiService.getDashboardContadores();
        if (contadoresResult.success) {
            updateStatusCards(contadoresResult.data);
        }
        
        // Carregar pacientes
        const pacientesResult = await ApiService.getPacientes();
        if (pacientesResult.success) {
            pacientes = pacientesResult.data;
            updateQueueLists(pacientes);
        }
    } catch (error) {
        console.error('Erro ao carregar dados:', error);
        showNotification('Erro ao carregar dados do sistema', 'error');
    }
}

function updateStatusCards(contadores) {
    document.querySelector('#emergencia .queue-count').textContent = contadores.emergencia || 0;
    document.querySelector('#triagem .queue-count').textContent = contadores.triagem || 0;
    document.querySelector('#atendimento .queue-count').textContent = contadores.atendimento || 0;
    document.querySelector('#exames .queue-count').textContent = contadores.exames || 0;
    document.querySelector('#medicacao .queue-count').textContent = contadores.medicacao || 0;
}

function updateQueueLists(pacientes) {
    const queues = {
        emergencyQueue: pacientes.filter(p => p.current_sector === 'emergencia'),
        triageQueue: pacientes.filter(p => p.current_sector === 'triagem'),
        medicalQueue: pacientes.filter(p => p.current_sector === 'atendimento'),
        examsQueue: pacientes.filter(p => p.current_sector === 'exames'),
        medicationQueue: pacientes.filter(p => p.current_sector === 'medicacao')
    };
    
    // Ordenar por risco e depois por chegada
    Object.values(queues).forEach(queue => {
        queue.sort((a, b) => {
            const riskOrder = { 'vermelho': 1, 'laranja': 2, 'amarelo': 3, 'verde': 4, 'azul': 5 };
            return riskOrder[a.risk_level] - riskOrder[b.risk_level] || 
                   new Date(a.created_at) - new Date(b.created_at);
        });
    });
    
    // Atualizar cada lista
    for (const [queueId, queuePatients] of Object.entries(queues)) {
        const queueElement = document.getElementById(queueId);
        queueElement.innerHTML = '';
        
        if (queuePatients.length === 0) {
            queueElement.innerHTML = '<div class="queue-empty">Nenhum paciente</div>';
            continue;
        }
        
        queuePatients.forEach(paciente => {
            const queueItem = createQueueItem(paciente);
            queueElement.appendChild(queueItem);
        });
    }
}

function createQueueItem(paciente) {
    const queueItem = document.createElement('div');
    queueItem.className = `queue-item risk-${paciente.risk_level}`;
    queueItem.setAttribute('data-paciente-id', paciente.id);
    
    const riskColors = {
        'vermelho': '🔴',
        'laranja': '🟠', 
        'amarelo': '🟡',
        'verde': '🟢',
        'azul': '🔵'
    };
    
    const riskNames = {
        'vermelho': 'Vermelho - Emergência',
        'laranja': 'Laranja - Muito Urgente',
        'amarelo': 'Amarelo - Urgente',
        'verde': 'Verde - Pouco Urgente',
        'azul': 'Azul - Não Urgente'
    };
    
    queueItem.innerHTML = `
        <div class="ticket-number">
            ${riskColors[paciente.risk_level] || '⚪'} Senha: ${paciente.ticket_number}
        </div>
        <div class="patient-name">${paciente.name}</div>
        <div class="patient-info">
            ${paciente.age ? paciente.age + ' anos' : 'Idade não informada'} | 
            ${paciente.risk_level ? `Risco: ${riskNames[paciente.risk_level] || paciente.risk_level}` : 'Sem triagem'}
        </div>
        ${paciente.symptoms ? `<div class="patient-symptoms">${paciente.symptoms}</div>` : ''}
    `;
    
    // Adicionar botões de ação - AGORA TODOS PODEM VER TODOS OS BOTÕES
    const actionsDiv = document.createElement('div');
    actionsDiv.className = 'patient-actions';
    actionsDiv.innerHTML = createActionButtons(paciente);
    queueItem.appendChild(actionsDiv);
    
    // Click para mover paciente
    queueItem.addEventListener('click', (e) => {
        if (!e.target.closest('.patient-actions')) {
            showMovePatientModal(paciente);
        }
    });
    
    return queueItem;
}

function createActionButtons(paciente) {
    const currentSector = document.getElementById('currentSector').value;
    const userRole = localStorage.getItem('userRole');
    
    let buttons = '';
    
    // Botão de chamar (apenas no setor atual do usuário)
    if (paciente.current_sector === currentSector) {
        buttons += `<button class="btn-small" onclick="chamarPaciente(${paciente.id})">📢 Chamar</button>`;
    }
    
    // BOTÃO DE TRIAGEM - TODOS podem ver/consultar, mas só triagem/admin podem editar se não feita
    if (paciente.current_sector === 'triagem') {
        if (!paciente.symptoms && (userRole === 'triagem' || userRole === 'admin')) {
            // Triagem pendente - só triagem/admin pode fazer
            buttons += `<button class="btn-small btn-info" onclick="showTriagemModal(${paciente.id})">📋 Fazer Triagem</button>`;
        } else if (paciente.symptoms) {
            // Triagem já feita - TODOS podem consultar
            buttons += `<button class="btn-small btn-info" onclick="showTriagemModal(${paciente.id})">📋 Ver Triagem</button>`;
        }
    }
    
    // BOTÃO DE EVOLUÇÃO - TODOS podem ver o histórico, mas só profissionais podem adicionar
    if (paciente.current_sector === currentSector || 
        (userRole === 'medico' || userRole === 'enfermeiro' || userRole === 'admin')) {
        
        let buttonText = '📝 Evolução';
        if (userRole === 'medico' || userRole === 'enfermeiro' || userRole === 'admin') {
            buttonText = '📝 + Evolução';
        }
        
        buttons += `<button class="btn-small btn-warning" onclick="showEvolucaoModal(${paciente.id}, '${paciente.current_sector}')">${buttonText}</button>`;
    }
    
    // BOTÃO DE PRESCRIÇÕES - TODOS podem ver prescrições
    buttons += `<button class="btn-small btn-prescricao" onclick="showPrescricoesModal(${paciente.id})">💊 Prescrições</button>`;
    
    // Botões de movimento baseados no setor atual e permissões
    const canMovePatients = userRole === 'admin' || 
                          userRole === 'medico' || 
                          userRole === 'enfermeiro' || 
                          userRole === 'triagem';
    
    if (canMovePatients) {
        switch(paciente.current_sector) {
            case 'triagem':
                buttons += `
                    <button class="btn-small btn-default" onclick="moverParaSetor(${paciente.id}, 'atendimento')">→ Atendimento</button>
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'emergencia')">→ Emergência</button>
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'exames')">→ Exames</button>
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'medicacao')">→ Medicação</button>
                `;
                break;
                
            case 'atendimento':
                buttons += `
                    <button class="btn-small btn-default" onclick="moverParaSetor(${paciente.id}, 'medicacao')">→ Medicação</button>
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'exames')">→ Exames</button>
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'triagem')">→ Re-triagem</button>
                `;
                break;
                
            case 'exames':
                buttons += `
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'atendimento')">→ Reavaliar</button>
                    <button class="btn-small btn-default" onclick="moverParaSetor(${paciente.id}, 'medicacao')">→ Medicação</button>
                `;
                break;
                
            case 'medicacao':
                buttons += `
                    <button class="btn-small btn-success" onclick="darAltaPaciente(${paciente.id})">✅ Alta</button>
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'atendimento')">→ Reavaliar</button>
                `;
                break;
                
            case 'emergencia':
                buttons += `
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'triagem')">→ Triagem</button>
                    <button class="btn-small" onclick="moverParaSetor(${paciente.id}, 'atendimento')">→ Atendimento</button>
                `;
                break;
        }
    }
    
    return buttons;
}

async function cadastrarPaciente(e) {
    e.preventDefault();
    console.log('Cadastrando paciente...');
    
    const formData = new FormData(e.target);
    
    const pacienteData = {
        name: formData.get('patientName'),
        cpf: formData.get('patientCpf'),
        age: formData.get('patientAge'),
        birth_date: formData.get('patientBirthDate')
    };
    
    try {
        const result = await ApiService.createPaciente(pacienteData);
        
        if (result.success) {
            showNotification(`Paciente cadastrado! Senha: ${result.data.ticket_number} - Encaminhado para Triagem`, 'success');
            closeModal('patientModal');
            loadDashboardData();
        }
    } catch (error) {
        showNotification('Erro ao cadastrar paciente: ' + error.message, 'error');
    }
}

async function chamarProximoPaciente() {
    const currentSector = document.getElementById('currentSector').value;
    const usuario = localStorage.getItem('userName');
    
    try {
        const result = await ApiService.chamarProximo(currentSector, usuario);
        
        if (result.success) {
            showNotification(`🎉 ${result.message}`, 'success');
            
            // Efeito visual na senha chamada
            const pacienteElement = document.querySelector(`[data-paciente-id="${result.data.id}"]`);
            if (pacienteElement) {
                pacienteElement.style.animation = 'pulse 1s infinite';
                setTimeout(() => {
                    pacienteElement.style.animation = '';
                }, 3000);
            }
        } else {
            showNotification(result.message, 'info');
        }
    } catch (error) {
        showNotification('Erro ao chamar paciente: ' + error.message, 'error');
    }
}

async function chamarPaciente(pacienteId) {
    const paciente = pacientes.find(p => p.id === pacienteId);
    if (paciente) {
        showNotification(`📢 Chamando senha ${paciente.ticket_number} - ${paciente.name}`, 'success');
        
        // Registrar chamada no histórico
        const usuario = localStorage.getItem('userName');
        try {
            await fetch(`http://localhost:3000/api/pacientes/chamar-proximo`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ 
                    setor: paciente.current_sector, 
                    usuario: usuario 
                })
            });
        } catch (error) {
            console.error('Erro ao registrar chamada:', error);
        }
        
        // Efeito visual
        const pacienteElement = document.querySelector(`[data-paciente-id="${pacienteId}"]`);
        if (pacienteElement) {
            pacienteElement.style.animation = 'pulse 1s infinite';
            setTimeout(() => {
                pacienteElement.style.animation = '';
            }, 3000);
        }
    }
}

async function moverParaSetor(pacienteId, novoSector) {
    const usuario = localStorage.getItem('userName');
    const observacoes = `Movimento automático para ${novoSector}`;
    
    try {
        await ApiService.updatePacienteSetor(pacienteId, novoSector, usuario, observacoes);
        showNotification(`Paciente movido para ${novoSector}`, 'success');
        loadDashboardData();
    } catch (error) {
        showNotification('Erro ao mover paciente: ' + error.message, 'error');
    }
}

function showMovePatientModal(paciente) {
    pacienteParaMover = paciente;
    
    document.getElementById('movePatientInfo').innerHTML = `
        <div class="patient-info-move">
            <strong>Senha:</strong> ${paciente.ticket_number}<br>
            <strong>Paciente:</strong> ${paciente.name}<br>
            <strong>Setor atual:</strong> ${paciente.current_sector}<br>
            <strong>Risco:</strong> ${paciente.risk_level || 'Não avaliado'}
        </div>
    `;
    
    document.getElementById('movePatientModal').style.display = 'block';
}

async function moverPaciente(e) {
    e.preventDefault();
    
    if (!pacienteParaMover) return;
    
    const novoSector = document.getElementById('newSector').value;
    const observacoes = document.getElementById('moveObservations').value;
    const usuario = localStorage.getItem('userName');
    
    try {
        await ApiService.updatePacienteSetor(pacienteParaMover.id, novoSector, usuario, observacoes);
        showNotification(`Paciente movido para ${novoSector}`, 'success');
        closeModal('movePatientModal');
        loadDashboardData();
    } catch (error) {
        showNotification('Erro ao mover paciente: ' + error.message, 'error');
    }
}

// FUNÇÕES DE TRIAGEM - MODIFICADAS PARA CONSULTA PÚBLICA
function showTriagemModal(pacienteId) {
    const paciente = pacientes.find(p => p.id === pacienteId);
    if (!paciente) return;
    
    document.getElementById('triagemPacienteId').value = pacienteId;
    document.getElementById('triagemPatientInfo').innerHTML = `
        <div class="patient-info-triagem">
            <strong>Senha:</strong> ${paciente.ticket_number}<br>
            <strong>Paciente:</strong> ${paciente.name}<br>
            <strong>Idade:</strong> ${paciente.age || 'Não informada'}<br>
            <strong>Setor:</strong> ${paciente.current_sector}
        </div>
    `;
    
    // Preencher dados existentes se houver triagem
    if (paciente.symptoms) {
        document.getElementById('triagemSymptoms').value = paciente.symptoms;
        document.getElementById('triagemBloodPressure').value = paciente.blood_pressure || '';
        document.getElementById('triagemHeartRate').value = paciente.heart_rate || '';
        document.getElementById('triagemTemperature').value = paciente.temperature || '';
        document.getElementById('triagemOxygenSaturation').value = paciente.oxygen_saturation || '';
        document.getElementById('triagemRespiratoryRate').value = paciente.respiratory_rate || '';
        document.getElementById('triagemPainLevel').value = paciente.pain_level || '';
        
        // Mostrar classificação de risco atual
        const riskPreview = document.getElementById('triagemRiskPreview');
        const riskNames = {
            'vermelho': 'Vermelho - Emergência (Atendimento Imediato)',
            'laranja': 'Laranja - Muito Urgente (Até 10 minutos)',
            'amarelo': 'Amarelo - Urgente (Até 60 minutos)',
            'verde': 'Verde - Pouco Urgente (Até 120 minutos)',
            'azul': 'Azul - Não Urgente'
        };
        
        riskPreview.textContent = `Classificação Atual: ${riskNames[paciente.risk_level] || paciente.risk_level}`;
        riskPreview.className = `risk-preview ${paciente.risk_level}`;
        riskPreview.style.display = 'block';
    } else {
        document.getElementById('triagemForm').reset();
        document.getElementById('triagemRiskPreview').style.display = 'none';
    }
    
    // Controlar edição baseado nas permissões
    const userRole = localStorage.getItem('userRole');
    const canEditTriagem = !paciente.symptoms && (userRole === 'triagem' || userRole === 'admin');
    
    document.querySelectorAll('#triagemForm input, #triagemForm textarea, #triagemForm button').forEach(element => {
        if (element.type !== 'button' && element.type !== 'submit') {
            element.disabled = !canEditTriagem;
        }
    });
    
    // Mostrar/ocultar botões baseado nas permissões
    document.querySelector('#triagemForm .btn-primary').style.display = canEditTriagem ? 'block' : 'none';
    document.querySelector('#triagemForm .btn-secondary').style.display = canEditTriagem ? 'block' : 'none';
    
    document.getElementById('triagemModal').style.display = 'block';
}

function calcularRiscoTriagem() {
    const heart_rate = parseInt(document.getElementById('triagemHeartRate').value) || 0;
    const blood_pressure = document.getElementById('triagemBloodPressure').value;
    const temperature = parseFloat(document.getElementById('triagemTemperature').value) || 0;
    const oxygen_saturation = parseInt(document.getElementById('triagemOxygenSaturation').value) || 0;
    const respiratory_rate = parseInt(document.getElementById('triagemRespiratoryRate').value) || 0;
    const pain_level = parseInt(document.getElementById('triagemPainLevel').value) || 0;
    
    let risco = 'azul';
    let descricao = 'Não Urgente';
    
    if (oxygen_saturation < 90 || heart_rate > 140 || heart_rate < 40 || respiratory_rate > 30) {
        risco = 'vermelho';
        descricao = 'Vermelho - Emergência (Atendimento Imediato)';
    } else if (pain_level >= 7 || heart_rate > 120 || temperature > 39) {
        risco = 'laranja';
        descricao = 'Laranja - Muito Urgente (Até 10 minutos)';
    } else if (pain_level >= 5 || heart_rate > 100) {
        risco = 'amarelo';
        descricao = 'Amarelo - Urgente (Até 60 minutos)';
    } else {
        risco = 'verde';
        descricao = 'Verde - Pouco Urgente (Até 120 minutos)';
    }
    
    const riskPreview = document.getElementById('triagemRiskPreview');
    riskPreview.textContent = `Classificação de Risco: ${descricao}`;
    riskPreview.className = `risk-preview ${risco}`;
    riskPreview.style.display = 'block';
}

async function salvarTriagem(e) {
    e.preventDefault();
    
    const pacienteId = document.getElementById('triagemPacienteId').value;
    const formData = new FormData(e.target);
    const usuario = localStorage.getItem('userName');
    
    const triagemData = {
        symptoms: formData.get('symptoms'),
        blood_pressure: formData.get('blood_pressure'),
        heart_rate: parseInt(formData.get('heart_rate')) || 0,
        temperature: parseFloat(formData.get('temperature')) || 0,
        oxygen_saturation: parseInt(formData.get('oxygen_saturation')) || 0,
        respiratory_rate: parseInt(formData.get('respiratory_rate')) || 0,
        pain_level: parseInt(formData.get('pain_level')) || 0,
        usuario: usuario
    };
    
    try {
        const response = await fetch(`http://localhost:3000/api/pacientes/${pacienteId}/triagem`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(triagemData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Triagem salva com sucesso!', 'success');
            closeModal('triagemModal');
            loadDashboardData();
        } else {
            showNotification('Erro ao salvar triagem: ' + result.message, 'error');
        }
    } catch (error) {
        showNotification('Erro ao salvar triagem: ' + error.message, 'error');
    }
}

// FUNÇÕES DE EVOLUÇÃO - MODIFICADAS PARA HISTÓRICO COMPLETO
function showEvolucaoModal(pacienteId, setor) {
    const paciente = pacientes.find(p => p.id === pacienteId);
    if (!paciente) return;
    
    document.getElementById('evolucaoPacienteId').value = pacienteId;
    document.getElementById('evolucaoSetor').value = setor;
    
    document.getElementById('evolucaoPatientInfo').innerHTML = `
        <div class="patient-info-triagem">
            <strong>Senha:</strong> ${paciente.ticket_number}<br>
            <strong>Paciente:</strong> ${paciente.name}<br>
            <strong>Setor:</strong> ${setor}<br>
            ${paciente.symptoms ? `<strong>Queixa:</strong> ${paciente.symptoms}<br>` : ''}
            ${paciente.risk_level ? `<strong>Risco:</strong> ${paciente.risk_level}` : ''}
        </div>
    `;
    
    document.getElementById('evolucaoForm').reset();
    
    // Controlar edição baseado nas permissões
    const userRole = localStorage.getItem('userRole');
    const canAddEvolucao = userRole === 'medico' || userRole === 'enfermeiro' || userRole === 'admin';
    
    document.querySelectorAll('#evolucaoForm input, #evolucaoForm textarea, #evolucaoForm button').forEach(element => {
        if (element.type !== 'button' && element.type !== 'submit') {
            element.disabled = !canAddEvolucao;
        }
    });
    
    // Mostrar/ocultar botão de salvar
    document.querySelector('#evolucaoForm .btn-primary').style.display = canAddEvolucao ? 'block' : 'none';
    
    document.getElementById('evolucaoModal').style.display = 'block';
    
    // Carregar histórico de evoluções - TODOS podem ver
    loadEvolucoesHistory(pacienteId);
}

async function loadEvolucoesHistory(pacienteId) {
    try {
        const response = await fetch(`http://localhost:3000/api/pacientes/${pacienteId}/evolucoes`);
        const result = await response.json();
        
        const historyContainer = document.getElementById('evolucaoHistory');
        
        if (result.success && result.data.length > 0) {
            historyContainer.innerHTML = '<h3>📋 Histórico Completo de Evoluções:</h3>' + result.data.map(evolucao => `
                <div class="evolucao-item">
                    <div class="evolucao-header">
                        <strong>${evolucao.setor}</strong> - ${new Date(evolucao.created_at).toLocaleString('pt-BR')}
                        <em>por ${evolucao.usuario}</em>
                    </div>
                    ${evolucao.sintomas ? `<div><strong>Sintomas:</strong> ${evolucao.sintomas}</div>` : ''}
                    ${evolucao.sinais_vitais ? `<div><strong>Sinais Vitais:</strong> ${evolucao.sinais_vitais}</div>` : ''}
                    ${evolucao.diagnostico ? `<div><strong>Diagnóstico:</strong> ${evolucao.diagnostico}</div>` : ''}
                    ${evolucao.prescricao ? `<div><strong>Prescrição:</strong> ${evolucao.prescricao}</div>` : ''}
                    ${evolucao.observacoes ? `<div><strong>Observações:</strong> ${evolucao.observacoes}</div>` : ''}
                </div>
            `).join('');
        } else {
            historyContainer.innerHTML = '<p>Nenhuma evolução registrada ainda.</p>';
        }
    } catch (error) {
        console.error('Erro ao carregar evoluções:', error);
        document.getElementById('evolucaoHistory').innerHTML = '<p>Erro ao carregar histórico.</p>';
    }
}

async function salvarEvolucao(e) {
    e.preventDefault();
    
    const pacienteId = document.getElementById('evolucaoPacienteId').value;
    const setor = document.getElementById('evolucaoSetor').value;
    const usuario = localStorage.getItem('userName');
    const formData = new FormData(e.target);
    
    // Montar string de sinais vitais
    const sinaisVitais = [
        formData.get('pa') ? `PA: ${formData.get('pa')}` : '',
        formData.get('fc') ? `FC: ${formData.get('fc')}` : '',
        formData.get('temp') ? `Temp: ${formData.get('temp')}°C` : '',
        formData.get('sato2') ? `SatO2: ${formData.get('sato2')}%` : '',
        formData.get('fr') ? `FR: ${formData.get('fr')}` : '',
        formData.get('dor') ? `Dor: ${formData.get('dor')}/10` : ''
    ].filter(item => item !== '').join(', ');
    
    const evolucaoData = {
        setor: setor,
        usuario: usuario,
        sintomas: formData.get('sintomas'),
        sinais_vitais: sinaisVitais,
        diagnostico: formData.get('diagnostico'),
        prescricao: formData.get('prescricao'),
        observacoes: formData.get('observacoes')
    };
    
    try {
        const response = await fetch(`http://localhost:3000/api/pacientes/${pacienteId}/evolucao`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(evolucaoData)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Evolução registrada com sucesso!', 'success');
            closeModal('evolucaoModal');
            loadDashboardData();
        } else {
            showNotification('Erro ao salvar evolução: ' + result.message, 'error');
        }
    } catch (error) {
        showNotification('Erro ao salvar evolução: ' + error.message, 'error');
    }
}

// FUNÇÕES DE PRESCRIÇÕES - AGORA TODOS PODEM VER
function showPrescricoesModal(pacienteId) {
    const paciente = pacientes.find(p => p.id === pacienteId);
    if (!paciente) return;
    
    // Armazenar o pacienteId no modal para uso posterior
    document.getElementById('prescricoesModal').setAttribute('data-paciente-id', pacienteId);
    
    document.getElementById('prescricoesPatientInfo').innerHTML = `
        <div class="patient-info-triagem">
            <strong>Senha:</strong> ${paciente.ticket_number}<br>
            <strong>Paciente:</strong> ${paciente.name}<br>
            <strong>Setor:</strong> ${paciente.current_sector}<br>
            ${paciente.symptoms ? `<strong>Queixa:</strong> ${paciente.symptoms}<br>` : ''}
        </div>
    `;
    
    document.getElementById('prescricoesModal').style.display = 'block';
    loadPrescricoesPaciente(pacienteId);
}

async function loadPrescricoesPaciente(pacienteId) {
    try {
        const response = await fetch(`http://localhost:3000/api/pacientes/${pacienteId}/evolucoes`);
        const result = await response.json();
        
        const prescricoesList = document.getElementById('prescricoesList');
        
        if (result.success && result.data.length > 0) {
            // Filtrar apenas evoluções com prescrições
            const prescricoes = result.data.filter(evolucao => 
                evolucao.prescricao && evolucao.prescricao.trim() !== ''
            );
            
            if (prescricoes.length > 0) {
                prescricoesList.innerHTML = prescricoes.map(evolucao => {
                    // Separar observações de administração do restante
                    const isAdministrada = evolucao.observacoes && evolucao.observacoes.includes('ADMINISTRADO');
                    let observacoesGerais = '';
                    let historicoAdministracao = '';
                    
                    if (evolucao.observacoes) {
                        // Separar histórico de administração das outras observações
                        const linhas = evolucao.observacoes.split('\n');
                        const linhasAdministracao = [];
                        const linhasGerais = [];
                        
                        linhas.forEach(linha => {
                            if (linha.includes('ADMINISTRADO')) {
                                linhasAdministracao.push(linha.trim());
                            } else if (linha.trim()) {
                                linhasGerais.push(linha.trim());
                            }
                        });
                        
                        if (linhasGerais.length > 0) {
                            observacoesGerais = linhasGerais.join('\n');
                        }
                        
                        if (linhasAdministracao.length > 0) {
                            historicoAdministracao = linhasAdministracao.join('\n');
                        }
                    }
                    
                    return `
                    <div class="prescricao-item ${isAdministrada ? 'administrada' : ''}">
                        <div class="prescricao-header">
                            <div class="prescricao-setor">${evolucao.setor.toUpperCase()}</div>
                            <div class="prescricao-data">
                                ${new Date(evolucao.created_at).toLocaleString('pt-BR')}
                                <br><em>por ${evolucao.usuario}</em>
                            </div>
                        </div>
                        
                        <div class="prescricao-medicamento">💊 ${evolucao.prescricao}</div>
                        
                        ${evolucao.diagnostico ? `
                            <div class="prescricao-dosagem">
                                <strong>Diagnóstico:</strong> ${evolucao.diagnostico}
                            </div>
                        ` : ''}
                        
                        ${observacoesGerais ? `
                            <div class="prescricao-observacoes">
                                <strong>Observações:</strong> ${observacoesGerais}
                            </div>
                        ` : ''}
                        
                        ${historicoAdministracao ? `
                            <div class="prescricao-administracao">
                                <strong>📋 Histórico de Administração:</strong>
                                <div class="historico-administracao">${historicoAdministracao.replace(/ADMINISTRADO/g, '<span style="color: #4caf50; font-weight: bold;">ADMINISTRADO</span>')}</div>
                            </div>
                        ` : ''}
                        
                        ${!isAdministrada && localStorage.getItem('userRole') === 'enfermeiro' ? `
                            <div class="prescricao-actions">
                                <button class="btn-administrar" onclick="marcarPrescricaoComoAdministrada(${evolucao.id})">
                                    ✅ Marcar como Administrada
                                </button>
                            </div>
                        ` : ''}
                        
                        ${isAdministrada ? `
                            <div class="prescricao-actions">
                                <span style="color: #4caf50; font-weight: bold; font-size: 1.1em;">✅ Administrada</span>
                            </div>
                        ` : ''}
                    </div>
                `;
                }).join('');
            } else {
                prescricoesList.innerHTML = '<div class="prescricao-empty">Nenhuma prescrição encontrada</div>';
            }
        } else {
            prescricoesList.innerHTML = '<div class="prescricao-empty">Nenhuma prescrição encontrada</div>';
        }
    } catch (error) {
        console.error('Erro ao carregar prescrições:', error);
        document.getElementById('prescricoesList').innerHTML = '<div class="prescricao-empty">Erro ao carregar prescrições</div>';
    }
}

async function marcarPrescricaoComoAdministrada(evolucaoId) {
    try {
        const response = await fetch(`http://localhost:3000/api/pacientes/evolucoes/${evolucaoId}/administrar`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                usuario: localStorage.getItem('userName')
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            showNotification('Prescrição marcada como administrada!', 'success');
            // Recarregar a lista de prescrições usando o pacienteId armazenado no modal
            const prescricoesModal = document.getElementById('prescricoesModal');
            const pacienteId = prescricoesModal.getAttribute('data-paciente-id');
            
            if (pacienteId) {
                // Pequeno delay para garantir que o backend atualizou
                setTimeout(() => {
                    loadPrescricoesPaciente(parseInt(pacienteId));
                }, 300);
            } else {
                showNotification('Erro ao recarregar prescrições', 'error');
            }
        } else {
            showNotification('Erro ao marcar prescrição: ' + result.message, 'error');
        }
    } catch (error) {
        showNotification('Erro ao marcar prescrição: ' + error.message, 'error');
    }
}

async function marcarComoAdministrado() {
    // Obter o pacienteId do modal
    const prescricoesModal = document.getElementById('prescricoesModal');
    const pacienteId = prescricoesModal.getAttribute('data-paciente-id');
    
    if (!pacienteId) {
        showNotification('Erro ao identificar paciente!', 'error');
        return;
    }
    
    const prescricoes = document.querySelectorAll('.prescricao-item:not(.administrada)');
    
    if (prescricoes.length === 0) {
        showNotification('Não há prescrições pendentes!', 'info');
        return;
    }
    
    const confirmacao = confirm(`Deseja marcar TODAS as prescrições como administradas?`);
    
    if (!confirmacao) return;
    
    try {
        // Recarregar as evoluções para ter os IDs atualizados
        const response = await fetch(`http://localhost:3000/api/pacientes/${pacienteId}/evolucoes`);
        const result = await response.json();
        
        if (result.success) {
            const evolucoesComPrescricao = result.data.filter(evolucao => 
                evolucao.prescricao && evolucao.prescricao.trim() !== '' && 
                !evolucao.observacoes?.includes('ADMINISTRADO')
            );
            
            for (const evolucao of evolucoesComPrescricao) {
                await fetch(`http://localhost:3000/api/pacientes/evolucoes/${evolucao.id}/administrar`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        usuario: localStorage.getItem('userName')
                    })
                });
            }
            
            showNotification('Todas as prescrições marcadas como administradas!', 'success');
            // Pequeno delay para garantir que o backend atualizou
            setTimeout(() => {
                loadPrescricoesPaciente(parseInt(pacienteId));
            }, 500);
        }
    } catch (error) {
        showNotification('Erro ao marcar prescrições: ' + error.message, 'error');
    }
}

async function darAltaPaciente(pacienteId) {
    const paciente = pacientes.find(p => p.id === pacienteId);
    
    if (!paciente) return;
    
    const confirmacao = confirm(`Deseja dar alta para o paciente ${paciente.name} (Senha: ${paciente.ticket_number})?`);
    
    if (!confirmacao) return;
    
    try {
        await ApiService.darAlta(pacienteId);
        showNotification(`✅ Alta concedida para ${paciente.name}`, 'success');
        loadDashboardData();
    } catch (error) {
        showNotification('Erro ao dar alta: ' + error.message, 'error');
    }
}

// Função de notificação
function showNotification(message, type = 'info') {
    // Criar elemento de notificação
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        color: white;
        font-weight: bold;
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    // Cores por tipo
    const colors = {
        success: '#4caf50',
        error: '#f44336', 
        info: '#2196f3',
        warning: '#ff9800'
    };
    
    notification.style.backgroundColor = colors[type] || colors.info;
    
    document.body.appendChild(notification);
    
    // Remover após 5 segundos
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-in';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 5000);
}

// Adicionar estilos CSS
const style = document.createElement('style');
style.textContent = `
    @keyframes pulse {
        0% { transform: scale(1); }
        50% { transform: scale(1.05); }
        100% { transform: scale(1); }
    }
    
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
    
    .queue-empty {
        text-align: center;
        color: #999;
        font-style: italic;
        padding: 2rem;
    }
    
    .patient-info-move {
        background: #f8f9fa;
        padding: 1rem;
        border-radius: 8px;
        margin-bottom: 1rem;
        border-left: 4px solid #2a5298;
    }
    
    .patient-symptoms {
        font-size: 0.8rem;
        color: #666;
        margin-bottom: 0.5rem;
        font-style: italic;
    }
    
    .btn-info { background-color: #17a2b8 !important; }
    .btn-warning { background-color: #ffc107 !important; color: #000 !important; }
    .btn-prescricao { background-color: #9c27b0 !important; color: white !important; }
    .btn-info:hover { background-color: #138496 !important; }
    .btn-warning:hover { background-color: #e0a800 !important; }
    .btn-prescricao:hover { background-color: #7b1fa2 !important; }
    
    .patient-info-triagem {
        background: #e3f2fd;
        padding: 1rem;
        border-radius: 8px;
        margin-bottom: 1rem;
        border-left: 4px solid #2196f3;
    }
    
    .evolucao-history {
        margin-top: 2rem;
        max-height: 300px;
        overflow-y: auto;
    }
    
    .evolucao-item {
        background: #f8f9fa;
        padding: 1rem;
        margin-bottom: 1rem;
        border-radius: 8px;
        border-left: 4px solid #4caf50;
    }
    
    .evolucao-header {
        display: flex;
        justify-content: space-between;
        margin-bottom: 0.5rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid #dee2e6;
    }
    
    .evolucao-item div {
        margin-bottom: 0.25rem;
    }
    
    /* Prescrições */
    .prescricoes-container {
        margin: 2rem 0;
    }
    
    .prescricoes-list {
        max-height: 400px;
        overflow-y: auto;
        border: 2px solid #e9ecef;
        border-radius: 10px;
        padding: 1rem;
    }
    
    .prescricao-item {
        background: #f8f9fa;
        padding: 1.5rem;
        margin-bottom: 1rem;
        border-radius: 10px;
        border-left: 5px solid #2196f3;
        animation: slideInUp 0.3s ease-out;
    }
    
    .prescricao-item.administrada {
        background: #e8f5e9;
        border-left-color: #4caf50;
        opacity: 0.7;
    }
    
    .prescricao-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1rem;
        padding-bottom: 0.5rem;
        border-bottom: 1px solid #dee2e6;
    }
    
    .prescricao-setor {
        background: #2196f3;
        color: white;
        padding: 0.3rem 0.8rem;
        border-radius: 15px;
        font-size: 0.8rem;
        font-weight: bold;
    }
    
    .prescricao-data {
        color: #666;
        font-size: 0.9rem;
    }
    
    .prescricao-medicamento {
        font-size: 1.2rem;
        font-weight: bold;
        color: #2a5298;
        margin-bottom: 0.5rem;
    }
    
    .prescricao-dosagem {
        color: #666;
        margin-bottom: 0.5rem;
    }
    
    .prescricao-observacoes {
        background: #e3f2fd;
        padding: 0.8rem;
        border-radius: 5px;
        margin-top: 0.5rem;
        font-size: 0.9rem;
    }
    
    .prescricao-administracao {
        background: #e8f5e9;
        padding: 0.8rem;
        border-radius: 5px;
        margin-top: 0.5rem;
        border-left: 3px solid #4caf50;
    }
    
    .historico-administracao {
        margin-top: 0.5rem;
        padding: 0.5rem;
        background: white;
        border-radius: 4px;
        font-size: 0.9rem;
        line-height: 1.6;
        white-space: pre-line;
    }
    
    .prescricao-empty {
        text-align: center;
        color: #999;
        font-style: italic;
        padding: 2rem;
    }
    
    .prescricao-actions {
        margin-top: 1rem;
        display: flex;
        gap: 0.5rem;
    }
    
    .btn-administrar {
        background: #4caf50 !important;
        color: white !important;
        border: none;
        padding: 0.5rem 1rem;
        border-radius: 5px;
        cursor: pointer;
    }
    
    .btn-administrar:hover {
        background: #45a049 !important;
    }
    
    .btn-administrar:disabled {
        background: #cccccc !important;
        cursor: not-allowed;
    }
    
    @keyframes slideInUp {
        from {
            transform: translateY(20px);
            opacity: 0;
        }
        to {
            transform: translateY(0);
            opacity: 1;
        }
    }
    
    /* Campos desabilitados - estilo para consulta */
    input:disabled, textarea:disabled, select:disabled {
        background-color: #f8f9fa !important;
        color: #495057 !important;
        border-color: #dee2e6 !important;
        cursor: not-allowed;
    }
    
    /* Badge para indicar visualização */
    .view-only-badge {
        background: #6c757d;
        color: white;
        padding: 0.25rem 0.5rem;
        border-radius: 4px;
        font-size: 0.7rem;
        margin-left: 0.5rem;
    }
`;
document.head.appendChild(style);