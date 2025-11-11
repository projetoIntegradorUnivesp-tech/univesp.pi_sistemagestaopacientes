const express = require('express');
const router = express.Router();
const db = require('../database');

// Obter todas as tabelas do banco
router.get('/tabelas', (req, res) => {
    db.all("SELECT name FROM sqlite_master WHERE type='table'", (err, rows) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar tabelas'
            });
        }
        res.json({
            success: true,
            data: rows.map(row => row.name)
        });
    });
});

// Obter estrutura de uma tabela
router.get('/tabelas/:tabela/estrutura', (req, res) => {
    const tabela = req.params.tabela;
    db.all(`PRAGMA table_info(${tabela})`, (err, rows) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar estrutura da tabela'
            });
        }
        res.json({
            success: true,
            data: rows
        });
    });
});

// Obter todos os dados de uma tabela
router.get('/tabelas/:tabela/dados', (req, res) => {
    const tabela = req.params.tabela;
    const limit = req.query.limit || 100;
    const offset = req.query.offset || 0;
    
    // Validar nome da tabela para prevenir SQL injection
    const tabelasValidas = ['users', 'pacientes', 'historico', 'evolucoes'];
    if (!tabelasValidas.includes(tabela)) {
        return res.status(400).json({
            success: false,
            message: 'Tabela inválida'
        });
    }
    
    db.all(`SELECT * FROM ${tabela} LIMIT ? OFFSET ?`, [limit, offset], (err, rows) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Erro ao buscar dados da tabela'
            });
        }
        
        // Contar total de registros
        db.get(`SELECT COUNT(*) as total FROM ${tabela}`, (err, count) => {
            res.json({
                success: true,
                data: rows,
                total: count?.total || 0,
                limit: parseInt(limit),
                offset: parseInt(offset)
            });
        });
    });
});

// Estatísticas do banco de dados
router.get('/estatisticas', (req, res) => {
    const estatisticas = {};
    
    // Contar registros em cada tabela
    const tabelas = ['users', 'pacientes', 'historico', 'evolucoes'];
    let contadores = 0;
    
    tabelas.forEach(tabela => {
        db.get(`SELECT COUNT(*) as total FROM ${tabela}`, (err, row) => {
            if (!err) {
                estatisticas[tabela] = row.total;
            }
            contadores++;
            
            if (contadores === tabelas.length) {
                // Estatísticas adicionais
                db.get(`SELECT COUNT(*) as total FROM pacientes WHERE risk_level = 'vermelho'`, (err, row) => {
                    estatisticas.pacientes_vermelho = row?.total || 0;
                    
                    db.get(`SELECT COUNT(*) as total FROM pacientes WHERE risk_level = 'laranja'`, (err, row) => {
                        estatisticas.pacientes_laranja = row?.total || 0;
                        
                        db.get(`SELECT COUNT(*) as total FROM pacientes WHERE risk_level = 'amarelo'`, (err, row) => {
                            estatisticas.pacientes_amarelo = row?.total || 0;
                            
                            db.get(`SELECT COUNT(*) as total FROM pacientes WHERE risk_level = 'verde'`, (err, row) => {
                                estatisticas.pacientes_verde = row?.total || 0;
                                
                                db.all(`SELECT current_sector, COUNT(*) as total FROM pacientes GROUP BY current_sector`, (err, rows) => {
                                    estatisticas.por_setor = {};
                                    if (!err && rows) {
                                        rows.forEach(row => {
                                            estatisticas.por_setor[row.current_sector] = row.total;
                                        });
                                    }
                                    
                                    res.json({
                                        success: true,
                                        data: estatisticas
                                    });
                                });
                            });
                        });
                    });
                });
            }
        });
    });
});

// Executar query SQL personalizada (apenas SELECT para segurança)
router.post('/query', (req, res) => {
    const { query } = req.body;
    
    // Validar que é apenas SELECT
    if (!query || !query.trim().toUpperCase().startsWith('SELECT')) {
        return res.status(400).json({
            success: false,
            message: 'Apenas queries SELECT são permitidas'
        });
    }
    
    db.all(query, (err, rows) => {
        if (err) {
            return res.status(500).json({
                success: false,
                message: 'Erro ao executar query: ' + err.message
            });
        }
        
        res.json({
            success: true,
            data: rows,
            count: rows.length
        });
    });
});

module.exports = router;


