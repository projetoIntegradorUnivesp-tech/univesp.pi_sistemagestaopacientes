const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const db = require('./database');

const authRoutes = require('./routes/auth');
const pacienteRoutes = require('./routes/pacientes');
const atendimentoRoutes = require('./routes/atendimentos');
const adminRoutes = require('./routes/admin');

const app = express();
const PORT = process.env.PORT || 3000;

// Detectar se está na Vercel
const isVercel = process.env.VERCEL || process.env.VERCEL_ENV;

// Determinar o caminho base dos arquivos
// Na Vercel, os arquivos estão no mesmo nível ou em estrutura diferente
const getBasePath = () => {
    // Lista de caminhos possíveis para tentar
    const possiblePaths = [
        path.join(__dirname, '../frontend'),  // Caminho relativo (local)
        path.join(process.cwd(), 'frontend'),  // Caminho baseado em cwd (Vercel)
        path.join(__dirname, '../../frontend'), // Alternativa
        './frontend',  // Caminho relativo simples
        path.resolve('./frontend')  // Caminho absoluto resolvido
    ];
    
    // Tentar encontrar um caminho válido
    for (const testPath of possiblePaths) {
        try {
            const loginPath = path.join(testPath, 'login.html');
            if (fs.existsSync(loginPath)) {
                console.log('✅ Frontend encontrado em:', testPath);
                return testPath;
            }
        } catch (e) {
            // Continuar tentando
        }
    }
    
    // Se nenhum caminho funcionar, usar o primeiro (relativo)
    console.log('⚠️  Frontend não encontrado, usando caminho padrão:', possiblePaths[0]);
    return possiblePaths[0];
};

const frontendPath = getBasePath();
console.log('📁 Frontend path final:', frontendPath);

// Middleware
app.use(cors());
app.use(express.json());

// Endpoint de debug (apenas em desenvolvimento/Vercel)
app.get('/api/debug/paths', (req, res) => {
    res.json({
        frontendPath: frontendPath,
        __dirname: __dirname,
        processCwd: process.cwd(),
        isVercel: isVercel,
        files: {
            loginExists: fs.existsSync(path.join(frontendPath, 'login.html')),
            dashboardExists: fs.existsSync(path.join(frontendPath, 'dashboard.html')),
            cssExists: fs.existsSync(path.join(frontendPath, 'css')),
            jsExists: fs.existsSync(path.join(frontendPath, 'js'))
        }
    });
});

// Rotas API (devem vir antes dos arquivos estáticos)
app.use('/api/auth', authRoutes);
app.use('/api/pacientes', pacienteRoutes);
app.use('/api/atendimentos', atendimentoRoutes);
app.use('/api/admin', adminRoutes);

// Servir arquivos estáticos do frontend (CSS, JS, assets)
app.use('/css', express.static(path.join(frontendPath, 'css')));
app.use('/js', express.static(path.join(frontendPath, 'js')));
app.use('/assets', express.static(path.join(frontendPath, 'assets')));

// Rotas para páginas HTML
app.get('/', (req, res) => {
    const filePath = path.join(frontendPath, 'login.html');
    res.sendFile(filePath, (err) => {
        if (err) {
            console.error('Erro ao enviar login.html:', err);
            res.status(404).send('Página não encontrada');
        }
    });
});

app.get('/dashboard', (req, res) => {
    const filePath = path.join(frontendPath, 'dashboard.html');
    res.sendFile(filePath, (err) => {
        if (err) {
            console.error('Erro ao enviar dashboard.html:', err);
            res.status(404).send('Página não encontrada');
        }
    });
});

app.get('/painel', (req, res) => {
    const filePath = path.join(frontendPath, 'painel.html');
    res.sendFile(filePath, (err) => {
        if (err) {
            console.error('Erro ao enviar painel.html:', err);
            res.status(404).send('Página não encontrada');
        }
    });
});

app.get('/admin', (req, res) => {
    const filePath = path.join(frontendPath, 'admin.html');
    res.sendFile(filePath, (err) => {
        if (err) {
            console.error('Erro ao enviar admin.html:', err);
            res.status(404).send('Página não encontrada');
        }
    });
});

app.get('/login.html', (req, res) => {
    const filePath = path.join(frontendPath, 'login.html');
    res.sendFile(filePath, (err) => {
        if (err) {
            console.error('Erro ao enviar login.html:', err);
            res.status(404).send('Página não encontrada');
        }
    });
});

// Handler para Vercel (serverless function)
// Exporta o app para ser usado como serverless function
module.exports = app;

// Iniciar servidor apenas em desenvolvimento local (quando não estiver na Vercel)
// Na Vercel, o servidor é iniciado automaticamente como serverless function
if (!process.env.VERCEL && !process.env.VERCEL_ENV) {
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