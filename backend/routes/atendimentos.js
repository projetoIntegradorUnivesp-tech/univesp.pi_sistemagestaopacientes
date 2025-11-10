const express = require('express');
const router = express.Router();
const db = require('../database');

// Listar todos os atendimentos (apenas para compatibilidade)
router.get('/', (req, res) => {
    db.all(
        `SELECT a.*, p.name as paciente_name, p.ticket_number 
         FROM historico a 
         JOIN pacientes p ON a.paciente_id = p.id 
         ORDER BY a.created_at DESC`,
        (err, rows) => {
            res.json({
                success: true,
                data: rows
            });
        }
    );
});

module.exports = router;