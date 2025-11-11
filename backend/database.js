const sqlite3 = require('sqlite3').verbose();
const path = require('path');

// Detectar se está rodando na Vercel
const isVercel = process.env.VERCEL || process.env.VERCEL_ENV;

// Definir caminho do banco de dados
// Na Vercel, usar /tmp (único diretório com escrita)
// Em desenvolvimento local, usar o diretório atual
let dbPath;
if (isVercel) {
    // Na Vercel, usar /tmp
    dbPath = '/tmp/database.db';
    console.log('🔧 Ambiente Vercel detectado - usando /tmp para banco de dados');
} else {
    // Em desenvolvimento, usar diretório atual
    dbPath = path.join(__dirname, 'database.db');
}

// Criar ou conectar ao banco de dados
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ Erro ao conectar ao banco de dados:', err.message);
    } else {
        console.log(`✅ Conectado ao banco de dados SQLite: ${dbPath}`);
        if (isVercel) {
            console.log('⚠️  ATENÇÃO: Dados serão perdidos após o cold start. Considere migrar para Vercel Postgres.');
        }
    }
});

// Criar tabelas CORRIGIDAS
db.serialize(() => {
    // Tabela de usuários
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT UNIQUE NOT NULL,
        password TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tabela de pacientes - CORRIGIDA: campos de triagem podem ser NULL
    db.run(`CREATE TABLE IF NOT EXISTS pacientes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ticket_number INTEGER NOT NULL,
        name TEXT NOT NULL,
        cpf TEXT,
        age INTEGER,
        birth_date TEXT,
        symptoms TEXT,
        blood_pressure TEXT,
        heart_rate INTEGER,
        temperature REAL,
        oxygen_saturation INTEGER,
        respiratory_rate INTEGER,
        pain_level INTEGER,
        risk_level TEXT DEFAULT 'azul',
        current_sector TEXT NOT NULL DEFAULT 'triagem',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Tabela de histórico (chamadas e movimentos)
    db.run(`CREATE TABLE IF NOT EXISTS historico (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        paciente_id INTEGER NOT NULL,
        ticket_number INTEGER NOT NULL,
        setor_origem TEXT,
        setor_destino TEXT NOT NULL,
        usuario TEXT NOT NULL,
        tipo TEXT NOT NULL, -- 'chamada' ou 'movimento'
        observacoes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(paciente_id) REFERENCES pacientes(id)
    )`);

    // Tabela de evoluções (histórico médico)
    db.run(`CREATE TABLE IF NOT EXISTS evolucoes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        paciente_id INTEGER NOT NULL,
        setor TEXT NOT NULL,
        usuario TEXT NOT NULL,
        sintomas TEXT,
        sinais_vitais TEXT,
        diagnostico TEXT,
        prescricao TEXT,
        observacoes TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(paciente_id) REFERENCES pacientes(id)
    )`);

    // Inserir usuários padrão
    const insertUser = db.prepare(`INSERT OR IGNORE INTO users (username, password, name, role) VALUES (?, ?, ?, ?)`);
    insertUser.run('admin', 'admin', 'Administrador', 'admin');
    insertUser.run('medico', 'medico', 'Dr. Silva', 'medico');
    insertUser.run('enfermeiro', 'enfermeiro', 'Enf. Souza', 'enfermeiro');
    insertUser.run('triagem', 'triagem', 'Triagem', 'triagem');
    insertUser.finalize();

    console.log('✅ Banco de dados inicializado com sucesso!');
    console.log('✅ Tabelas criadas/verificadas - campos de triagem podem ser NULL');
});

module.exports = db;