const express = require('express');
const router = express.Router();
const db = require('../database');

// Calcular risco baseado no protocolo de Manchester
function calcularRiscoManchester(sinaisVitais) {
    const { heart_rate, blood_pressure, temperature, oxygen_saturation, respiratory_rate, pain_level } = sinaisVitais;
    
    if (oxygen_saturation < 90 || heart_rate > 140 || heart_rate < 40 || respiratory_rate > 30) {
        return 'vermelho';
    } else if (pain_level >= 7 || heart_rate > 120 || temperature > 39) {
        return 'laranja';
    } else if (pain_level >= 5 || heart_rate > 100) {
        return 'amarelo';
    } else {
        return 'verde';
    }
}

// Listar todos os pacientes
router.get('/', (req, res) => {
    db.all('SELECT * FROM pacientes ORDER BY created_at DESC', (err, rows) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar pacientes'
            });
        }
        
        res.json({
            success: true,
            data: rows
        });
    });
});

// Obter próximo número de senha
router.get('/proxima-senha', (req, res) => {
    db.get('SELECT MAX(ticket_number) as maxTicket FROM pacientes', (err, row) => {
        const nextTicket = (row?.maxTicket || 0) + 1;
        res.json({
            success: true,
            data: nextTicket
        });
    });
});

// Criar novo paciente - APENAS DADOS BÁSICOS (CORRIGIDO)
router.post('/', (req, res) => {
    const { name, cpf, age, birth_date } = req.body;
    
    console.log('📝 Cadastrando paciente:', { name, cpf, age, birth_date }); // Debug
    
    db.get('SELECT MAX(ticket_number) as maxTicket FROM pacientes', (err, row) => {
        if (err) {
            console.error('Erro ao buscar próxima senha:', err);
            return res.status(500).json({
                success: false,
                message: 'Erro ao gerar senha'
            });
        }
        
        const nextTicket = (row?.maxTicket || 0) + 1;
        
        // CORREÇÃO: Cadastro básico - campos de triagem são NULL por padrão
        db.run(
            `INSERT INTO pacientes (
                ticket_number, name, cpf, age, birth_date
            ) VALUES (?, ?, ?, ?, ?)`,
            [nextTicket, name, cpf, age, birth_date],
            function(err) {
                if (err) {
                    console.error('❌ Erro ao inserir paciente:', err);
                    return res.status(500).json({
                        success: false,
                        message: 'Erro ao cadastrar paciente: ' + err.message
                    });
                }
                
                const pacienteId = this.lastID;
                console.log('✅ Paciente cadastrado com ID:', pacienteId, 'Senha:', nextTicket);
                
                // Registrar no histórico
                db.run(
                    `INSERT INTO historico (paciente_id, ticket_number, setor_origem, setor_destino, usuario, tipo, observacoes)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [pacienteId, nextTicket, 'recepcao', 'triagem', 'Sistema', 'movimento', 'Cadastro inicial'],
                    (err) => {
                        if (err) console.error('Erro histórico:', err);
                    }
                );
                
                // Retornar dados do paciente criado
                db.get('SELECT * FROM pacientes WHERE id = ?', [pacienteId], (err, paciente) => {
                    if (err) {
                        console.error('Erro ao buscar paciente criado:', err);
                        return res.status(500).json({
                            success: false,
                            message: 'Erro ao recuperar paciente'
                        });
                    }
                    
                    res.json({
                        success: true,
                        message: 'Paciente cadastrado com sucesso',
                        data: paciente
                    });
                });
            }
        );
    });
});

// Atualizar dados da triagem
router.put('/:id/triagem', (req, res) => {
    const id = req.params.id;
    const { symptoms, blood_pressure, heart_rate, temperature, oxygen_saturation, respiratory_rate, pain_level, usuario } = req.body;
    
    console.log('📋 Atualizando triagem do paciente:', id); // Debug
    
    // Calcular risco
    const risk_level = calcularRiscoManchester({
        heart_rate: parseInt(heart_rate) || 0,
        blood_pressure,
        temperature: parseFloat(temperature) || 0,
        oxygen_saturation: parseInt(oxygen_saturation) || 0,
        respiratory_rate: parseInt(respiratory_rate) || 0,
        pain_level: parseInt(pain_level) || 0
    });

    db.run(
        `UPDATE pacientes SET 
            symptoms = ?, blood_pressure = ?, heart_rate = ?, temperature = ?,
            oxygen_saturation = ?, respiratory_rate = ?, pain_level = ?, risk_level = ?,
            updated_at = CURRENT_TIMESTAMP 
         WHERE id = ?`,
        [symptoms, blood_pressure, heart_rate, temperature, oxygen_saturation, respiratory_rate, pain_level, risk_level, id],
        function(err) {
            if (err) {
                console.error('Erro ao atualizar triagem:', err);
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao atualizar triagem'
                });
            }
            
            // Registrar evolução da triagem
            db.run(
                `INSERT INTO evolucoes (paciente_id, setor, usuario, sintomas, sinais_vitais, observacoes)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [id, 'triagem', usuario, symptoms, 
                 `PA: ${blood_pressure}, FC: ${heart_rate}, Temp: ${temperature}°C, SatO2: ${oxygen_saturation}%, FR: ${respiratory_rate}, Dor: ${pain_level}/10`,
                 `Classificação de risco: ${risk_level}`],
                (err) => {
                    if (err) console.error('Erro ao registrar evolução:', err);
                }
            );
            
            db.get('SELECT * FROM pacientes WHERE id = ?', [id], (err, paciente) => {
                if (err) {
                    return res.status(500).json({
                        success: false,
                        message: 'Erro ao recuperar paciente'
                    });
                }
                
                res.json({
                    success: true,
                    message: 'Triagem atualizada com sucesso',
                    data: paciente
                });
            });
        }
    );
});

// Registrar evolução médica/enfermagem
router.post('/:id/evolucao', (req, res) => {
    const id = req.params.id;
    const { setor, usuario, sintomas, sinais_vitais, diagnostico, prescricao, observacoes } = req.body;
    
    db.run(
        `INSERT INTO evolucoes (paciente_id, setor, usuario, sintomas, sinais_vitais, diagnostico, prescricao, observacoes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, setor, usuario, sintomas, sinais_vitais, diagnostico, prescricao, observacoes],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao registrar evolução'
                });
            }
            
            res.json({
                success: true,
                message: 'Evolução registrada com sucesso'
            });
        }
    );
});

// Obter evoluções do paciente
router.get('/:id/evolucoes', (req, res) => {
    const id = req.params.id;
    
    db.all(
        `SELECT * FROM evolucoes WHERE paciente_id = ? ORDER BY created_at DESC`,
        [id],
        (err, rows) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao buscar evoluções'
                });
            }
            
            res.json({
                success: true,
                data: rows
            });
        }
    );
});

// Atualizar setor do paciente
router.put('/:id/setor', (req, res) => {
    const id = req.params.id;
    const { setor, usuario, observacoes } = req.body;
    
    db.run(
        'UPDATE pacientes SET current_sector = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        [setor, id],
        function(err) {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao atualizar setor'
                });
            }
            
            // Registrar movimento no histórico
            db.get('SELECT ticket_number, current_sector FROM pacientes WHERE id = ?', [id], (err, paciente) => {
                if (err) {
                    return res.status(500).json({
                        success: false,
                        message: 'Erro ao buscar paciente'
                    });
                }
                
                db.run(
                    `INSERT INTO historico (paciente_id, ticket_number, setor_origem, setor_destino, usuario, tipo, observacoes)
                     VALUES (?, ?, ?, ?, ?, 'movimento', ?)`,
                    [id, paciente.ticket_number, paciente.current_sector, setor, usuario, observacoes],
                    (err) => {
                        if (err) console.error('Erro histórico:', err);
                    }
                );
                
                // Atualizar setor atual
                db.run('UPDATE pacientes SET current_sector = ? WHERE id = ?', [setor, id], (err) => {
                    if (err) {
                        return res.status(500).json({
                            success: false,
                            message: 'Erro ao atualizar setor'
                        });
                    }
                    
                    db.get('SELECT * FROM pacientes WHERE id = ?', [id], (err, paciente) => {
                        res.json({
                            success: true,
                            message: 'Setor atualizado com sucesso',
                            data: paciente
                        });
                    });
                });
            });
        }
    );
});

// Chamar próximo paciente
router.post('/chamar-proximo', (req, res) => {
    const { setor, usuario } = req.body;
    
    db.get(
        `SELECT * FROM pacientes 
         WHERE current_sector = ? 
         ORDER BY 
            CASE risk_level 
                WHEN 'vermelho' THEN 1
                WHEN 'laranja' THEN 2
                WHEN 'amarelo' THEN 3
                WHEN 'verde' THEN 4
                ELSE 5
            END,
            created_at ASC 
         LIMIT 1`,
        [setor],
        (err, paciente) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao chamar paciente'
                });
            }
            
            if (paciente) {
                // Registrar chamada no histórico
                db.run(
                    `INSERT INTO historico (paciente_id, ticket_number, setor_origem, setor_destino, usuario, tipo, observacoes)
                     VALUES (?, ?, ?, ?, ?, 'chamada', 'Chamada para atendimento')`,
                    [paciente.id, paciente.ticket_number, setor, setor, usuario],
                    (err) => {
                        if (err) console.error('Erro histórico:', err);
                    }
                );
                
                res.json({
                    success: true,
                    message: `Senha ${paciente.ticket_number} - ${paciente.name}`,
                    data: paciente
                });
            } else {
                res.json({
                    success: false,
                    message: `Nenhum paciente na fila do setor ${setor}`
                });
            }
        }
    );
});

// Obter histórico de chamadas para o painel
router.get('/historico/chamadas', (req, res) => {
    db.all(
        `SELECT h.*, p.name as patient_name 
         FROM historico h 
         JOIN pacientes p ON h.paciente_id = p.id 
         WHERE h.tipo = 'chamada'
         ORDER BY h.created_at DESC 
         LIMIT 50`,
        (err, rows) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Erro ao buscar histórico'
                });
            }
            
            res.json({
                success: true,
                data: rows
            });
        }
    );
});

// Dar alta (excluir paciente)
router.delete('/:id', (req, res) => {
    const id = req.params.id;
    
    db.run('DELETE FROM pacientes WHERE id = ?', [id], function(err) {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Erro ao dar alta ao paciente'
            });
        }
        
        res.json({
            success: true,
            message: 'Paciente recebeu alta com sucesso'
        });
    });
});

// Obter contadores por setor
router.get('/dashboard/contadores', (req, res) => {
    db.all(
        `SELECT current_sector, COUNT(*) as count 
         FROM pacientes 
         WHERE current_sector IN ('emergencia', 'triagem', 'atendimento', 'exames', 'medicacao')
         GROUP BY current_sector`,
        (err, rows) => {
            const contadores = {
                emergencia: 0,
                triagem: 0,
                atendimento: 0,
                exames: 0,
                medicacao: 0
            };
            
            rows?.forEach(row => {
                contadores[row.current_sector] = row.count;
            });
            
            res.json({ success: true, data: contadores });
        }
    );
});

// Marcar prescrição como administrada
router.put('/evolucoes/:id/administrar', (req, res) => {
    const evolucaoId = req.params.id;
    const { usuario } = req.body;
    
    // Primeiro, buscar a evolução atual para verificar se já foi administrada
    db.get('SELECT observacoes FROM evolucoes WHERE id = ?', [evolucaoId], (err, row) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar evolução'
            });
        }
        
        if (!row) {
            return res.status(404).json({
                success: false,
                message: 'Evolução não encontrada'
            });
        }
        
        // Verificar se já foi administrada
        if (row.observacoes && row.observacoes.includes('ADMINISTRADO')) {
            return res.status(400).json({
                success: false,
                message: 'Prescrição já foi marcada como administrada'
            });
        }
        
        // Preparar o texto de administração
        const dataHora = new Date().toLocaleString('pt-BR');
        const textoAdministracao = `✅ ADMINISTRADO por ${usuario} em ${dataHora}`;
        
        // Atualizar observações: adicionar o texto de administração
        const novasObservacoes = row.observacoes 
            ? `${row.observacoes}\n\n${textoAdministracao}`
            : textoAdministracao;
        
        db.run(
            `UPDATE evolucoes SET observacoes = ? WHERE id = ?`,
            [novasObservacoes, evolucaoId],
            function(err) {
                if (err) {
                    console.error('Erro ao atualizar evolução:', err);
                    return res.status(500).json({
                        success: false,
                        message: 'Erro ao marcar prescrição como administrada: ' + err.message
                    });
                }
                
                if (this.changes === 0) {
                    return res.status(404).json({
                        success: false,
                        message: 'Evolução não encontrada'
                    });
                }
                
                res.json({
                    success: true,
                    message: 'Prescrição marcada como administrada com sucesso'
                });
            }
        );
    });
});

module.exports = router;