const express = require('express');
const router = express.Router();
const db = require('../database');

// Login
router.post('/login', (req, res) => {
    const { username, password } = req.body;
    
    db.get(
        'SELECT * FROM users WHERE username = ? AND password = ?',
        [username, password],
        (err, user) => {
            if (err) {
                return res.status(500).json({
                    success: false,
                    message: 'Erro no servidor'
                });
            }
            
            if (user) {
                res.json({
                    success: true,
                    message: 'Login realizado com sucesso',
                    user: {
                        id: user.id,
                        username: user.username,
                        name: user.name,
                        role: user.role
                    },
                    token: `token-${user.id}-${Date.now()}`
                });
            } else {
                res.status(401).json({
                    success: false,
                    message: 'Usuário ou senha incorretos'
                });
            }
        }
    );
});

module.exports = router;