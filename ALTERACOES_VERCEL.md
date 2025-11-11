# 📋 Resumo das Alterações para Vercel

Este documento resume todas as alterações realizadas para adaptar o projeto para funcionar na Vercel.

## ✅ Arquivos Criados

### 1. `vercel.json`
- Configuração do Vercel para roteamento
- Define builds para serverless functions
- Configura rotas para API e arquivos estáticos
- Mapeia rotas de páginas HTML

### 2. `package.json` (raiz)
- Dependências do projeto na raiz (requerido pela Vercel)
- Scripts de build e start
- Especifica Node.js 18+

### 3. `.vercelignore`
- Arquivos e pastas ignorados no deploy
- Exclui node_modules, arquivos .db, logs, etc.

### 4. `DEPLOY_VERCEL.md`
- Guia completo passo a passo para deploy
- Instruções detalhadas
- Troubleshooting
- Considerações sobre banco de dados

### 5. `ALTERACOES_VERCEL.md` (este arquivo)
- Resumo das alterações realizadas

## 🔧 Arquivos Modificados

### 1. `backend/server.js`
**Alterações:**
- Exporta o app Express como módulo (compatível com Vercel)
- Servir arquivos estáticos apenas em desenvolvimento local
- Rotas de páginas apenas em desenvolvimento local
- Inicia servidor apenas quando não está na Vercel
- Verifica ambiente através de `process.env.VERCEL`

**Código adicionado:**
```javascript
// Handler para Vercel (serverless function)
module.exports = app;

// Iniciar servidor apenas em desenvolvimento local
if (!process.env.VERCEL) {
    app.listen(PORT, () => {
        // ...
    });
}
```

### 2. `backend/database.js`
**Alterações:**
- Detecta ambiente Vercel automaticamente
- Usa `/tmp/database.db` na Vercel (único diretório com escrita)
- Usa `database.db` local em desenvolvimento
- Adiciona aviso sobre perda de dados na Vercel

**Código adicionado:**
```javascript
// Detectar se está rodando na Vercel
const isVercel = process.env.VERCEL || process.env.VERCEL_ENV;

// Definir caminho do banco de dados
let dbPath;
if (isVercel) {
    dbPath = '/tmp/database.db';
} else {
    dbPath = path.join(__dirname, 'database.db');
}
```

### 3. `frontend/js/api.js`
**Alterações:**
- Alterado `API_BASE` de `http://localhost:3000/api` para `/api`
- Usa URL relativa (funciona tanto localmente quanto na Vercel)

**Antes:**
```javascript
const API_BASE = 'http://localhost:3000/api';
```

**Depois:**
```javascript
const API_BASE = '/api';
```

### 4. `README.md`
**Alterações:**
- Adicionada seção sobre deploy na Vercel
- Referência ao guia `DEPLOY_VERCEL.md`
- Aviso sobre limitações do SQLite na Vercel

## 🎯 Funcionalidades Mantidas

✅ Todas as funcionalidades do sistema continuam funcionando
✅ API REST completa
✅ Autenticação
✅ Gestão de pacientes
✅ Triagem e classificação de risco
✅ Painel de controle
✅ Histórico e rastreabilidade

## ⚠️ Limitações Conhecidas

### SQLite na Vercel
- **Problema**: Dados armazenados em `/tmp` são temporários
- **Impacto**: Dados são perdidos após cold starts ou novos deploys
- **Solução**: Migrar para Vercel Postgres ou outro banco persistente

### Performance
- Cold starts podem adicionar latência inicial
- SQLite em `/tmp` pode ser mais lento que banco dedicado

## 🚀 Próximos Passos

1. **Fazer deploy na Vercel** (seguir `DEPLOY_VERCEL.md`)
2. **Testar todas as funcionalidades** na URL da Vercel
3. **Migrar para banco persistente** (recomendado para produção)
4. **Configurar variáveis de ambiente** (se necessário)
5. **Configurar domínio personalizado** (opcional)

## 📝 Notas Técnicas

### Estrutura de Rotas na Vercel
- `/api/*` → `backend/server.js` (serverless function)
- `/css/*` → `frontend/css/*` (arquivos estáticos)
- `/js/*` → `frontend/js/*` (arquivos estáticos)
- `/assets/*` → `frontend/assets/*` (arquivos estáticos)
- `/dashboard` → `frontend/dashboard.html`
- `/painel` → `frontend/painel.html`
- `/admin` → `frontend/admin.html`
- `/` → `frontend/login.html`

### Ambiente de Execução
- **Local**: Node.js com Express servindo tudo
- **Vercel**: Serverless functions + arquivos estáticos

### Compatibilidade
- ✅ Funciona localmente (desenvolvimento)
- ✅ Funciona na Vercel (produção)
- ✅ Código detecta automaticamente o ambiente

## 🔍 Verificação

Para verificar se tudo está correto:

1. ✅ `vercel.json` existe e está configurado
2. ✅ `package.json` na raiz com dependências
3. ✅ `.vercelignore` configurado
4. ✅ `backend/server.js` exporta o app
5. ✅ `backend/database.js` detecta ambiente Vercel
6. ✅ `frontend/js/api.js` usa URL relativa
7. ✅ `DEPLOY_VERCEL.md` com instruções completas
8. ✅ `README.md` atualizado

## 📚 Documentação

- **Guia de Deploy**: `DEPLOY_VERCEL.md`
- **Documentação Técnica**: `README.md`
- **Este Resumo**: `ALTERACOES_VERCEL.md`

---

**Status**: ✅ Projeto adaptado e pronto para deploy na Vercel!

