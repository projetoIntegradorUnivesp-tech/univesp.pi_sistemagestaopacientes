const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');

const authRoutes = require('./routes/auth');
const pacienteRoutes = require('./routes/pacientes');
const atendimentoRoutes = require('./routes/atendimentos');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Servir arquivos estáticos do frontend (apenas em desenvolvimento local)
if (!process.env.VERCEL) {
    app.use(express.static(path.join(__dirname, '../frontend')));
}

// Rotas API
app.use('/api/auth', authRoutes);
app.use('/api/pacientes', pacienteRoutes);
app.use('/api/atendimentos', atendimentoRoutes);
app.use('/api/admin', adminRoutes);

// Rotas para páginas (apenas em desenvolvimento local)
if (!process.env.VERCEL) {
    app.get('/', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/login.html'));
    });

    app.get('/dashboard', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/dashboard.html'));
    });

    app.get('/painel', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/painel.html'));
    });

    app.get('/admin', (req, res) => {
        res.sendFile(path.join(__dirname, '../frontend/admin.html'));
    });
}

// Handler para Vercel (serverless function)
// Na Vercel, as rotas são gerenciadas pelo vercel.json
module.exports = app;

// Iniciar servidor apenas em desenvolvimento local
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        console.log('=================================');
        console.log('🚀 SISTEMA GESTÃO DE PACIENTES');
        console.log('=================================');
        console.log(`📊 Servidor: http://localhost:${PORT}`);
        console.log('✅ Banco de dados: SQLite (database.db)');
        console.log('=================================');
        console.log('👤 USUÁRIOS PARA TESTE:');
        console.log('   admin / admin');
        console.log('   medico / medico');
        console.log('   enfermeiro / enfermeiro');
        console.log('   triagem / triagem');
        console.log('=================================');
        console.log('🗄️  VISUALIZAR BANCO DE DADOS:');
        console.log(`   http://localhost:${PORT}/admin`);
        console.log('=================================');
    }).on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`\n❌ ERRO: A porta ${PORT} já está em uso!`);
            console.error('💡 Solução: Encerre o processo que está usando a porta ou use outra porta.');
            console.error('   Windows: netstat -ano | findstr :3000');
            console.error('   Depois: taskkill /F /PID [número_do_processo]\n');
        } else {
            console.error('❌ Erro ao iniciar servidor:', err.message);
        }
        process.exit(1);
    });
}