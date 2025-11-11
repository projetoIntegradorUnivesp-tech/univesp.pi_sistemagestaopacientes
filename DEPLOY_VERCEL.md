# 🚀 Guia de Deploy na Vercel - Sistema de Gestão de Pacientes

Este guia fornece instruções passo a passo para fazer o deploy do projeto na Vercel.

## 📋 Pré-requisitos

1. **Conta na Vercel**: Crie uma conta gratuita em [vercel.com](https://vercel.com)
2. **Git instalado**: Necessário para versionar o código
3. **Node.js instalado**: Versão 18.x ou superior (para desenvolvimento local)

## 🔧 Passo a Passo

### 1. Preparar o Repositório Git

Se ainda não fez commit do código:

```bash
# Inicializar repositório (se não tiver)
git init

# Adicionar todos os arquivos
git add .

# Fazer commit
git commit -m "Preparar projeto para deploy na Vercel"

# Criar repositório no GitHub/GitLab/Bitbucket
# (Siga as instruções da sua plataforma Git)
```

### 2. Conectar Projeto à Vercel

#### Opção A: Via Interface Web (Recomendado)

1. Acesse [vercel.com](https://vercel.com) e faça login
2. Clique em **"Add New..."** → **"Project"**
3. Importe seu repositório Git (GitHub, GitLab ou Bitbucket)
4. Selecione o repositório do projeto

#### Opção B: Via CLI da Vercel

```bash
# Instalar Vercel CLI globalmente
npm install -g vercel

# Fazer login
vercel login

# No diretório do projeto, executar:
vercel

# Siga as instruções:
# - Set up and deploy? Y
# - Which scope? (selecionar sua conta)
# - Link to existing project? N
# - What's your project's name? (deixe o padrão ou escolha um nome)
# - In which directory is your code located? ./ (pressione Enter)
```

### 3. Configurações do Projeto na Vercel

Na interface web da Vercel:

1. **Framework Preset**: Deixe como "Other" ou "Node.js"
2. **Root Directory**: Deixe em branco (raiz do projeto)
3. **Build Command**: Deixe em branco (não precisa de build)
4. **Output Directory**: Deixe em branco
5. **Install Command**: `npm install` (padrão)

### 4. Variáveis de Ambiente (Opcional)

Se precisar de variáveis de ambiente:

1. No projeto na Vercel, vá em **Settings** → **Environment Variables**
2. Adicione as variáveis necessárias (se houver)
3. Exemplo: `NODE_ENV=production`

### 5. Fazer Deploy

#### Via Interface Web:
- Clique em **"Deploy"**
- Aguarde o processo de deploy (alguns minutos)

#### Via CLI:
```bash
vercel --prod
```

### 6. Verificar Deploy

Após o deploy:

1. Acesse a URL fornecida pela Vercel (ex: `seu-projeto.vercel.app`)
2. Teste as funcionalidades:
   - Acesse a página de login
   - Faça login com usuário de teste (admin/admin)
   - Teste as rotas da API

## ⚠️ Limitações e Considerações Importantes

### SQLite na Vercel

**IMPORTANTE**: O projeto está configurado para usar SQLite no diretório `/tmp` na Vercel. Isso significa:

- ✅ **Funciona**: O projeto vai funcionar e fazer deploy com sucesso
- ⚠️ **Limitação**: Os dados serão **perdidos** após:
  - Cold starts (inativação da função)
  - Novo deploy
  - Reinicialização do servidor

### Solução Recomendada para Produção

Para um ambiente de produção real, você deve migrar para um banco de dados persistente:

#### Opção 1: Vercel Postgres (Recomendado)
- Integração nativa com Vercel
- Banco de dados PostgreSQL gerenciado
- Plano gratuito disponível

#### Opção 2: Outros Bancos de Dados
- MongoDB Atlas (gratuito)
- PlanetScale (MySQL)
- Supabase (PostgreSQL)
- Railway (várias opções)

## 🔄 Atualizações Futuras

Para atualizar o projeto após fazer alterações:

```bash
# Fazer commit das alterações
git add .
git commit -m "Descrição das alterações"
git push

# A Vercel faz deploy automático!
```

Ou manualmente:

```bash
vercel --prod
```

## 🧪 Testar Localmente com Vercel

Para testar o projeto localmente com a configuração da Vercel:

```bash
# Instalar Vercel CLI
npm install -g vercel

# Executar servidor de desenvolvimento
vercel dev
```

Isso iniciará um servidor local que simula o ambiente da Vercel.

## 📁 Estrutura de Arquivos no Deploy

```
/
├── backend/
│   ├── server.js          # Servidor Express (serverless function)
│   ├── database.js        # Configuração do banco (usa /tmp na Vercel)
│   └── routes/            # Rotas da API
├── frontend/
│   ├── *.html            # Páginas HTML
│   ├── css/              # Estilos
│   ├── js/               # JavaScript do frontend
│   └── assets/           # Imagens e outros recursos
├── vercel.json           # Configuração da Vercel
├── package.json          # Dependências do projeto
└── .vercelignore         # Arquivos ignorados no deploy
```

## 🐛 Resolução de Problemas

### Erro 404: NOT_FOUND

**Sintoma**: Ao acessar a URL do projeto na Vercel, aparece erro "404: NOT_FOUND"

**Causas possíveis**:
1. Arquivos do frontend não estão sendo incluídos no deploy
2. Caminhos dos arquivos incorretos na Vercel
3. Configuração do `vercel.json` incorreta

**Soluções**:

#### 1. Verificar se os arquivos estão no repositório
```bash
# Certifique-se de que os arquivos do frontend estão commitados
git status
git add frontend/
git commit -m "Adicionar arquivos do frontend"
git push
```

#### 2. Verificar logs da Vercel
- Acesse o painel da Vercel
- Vá em "Deployments" → Selecione o deploy → "Functions"
- Verifique os logs para ver erros de caminho

#### 3. Verificar configuração do projeto
- **Root Directory**: Deixe em branco (raiz do projeto)
- **Build Command**: Deixe em branco
- **Output Directory**: Deixe em branco
- **Install Command**: `npm install`

#### 4. Verificar estrutura de pastas
Certifique-se de que a estrutura está assim:
```
/
├── backend/
│   ├── server.js
│   └── ...
├── frontend/
│   ├── login.html
│   ├── dashboard.html
│   └── ...
├── vercel.json
└── package.json
```

#### 5. Testar localmente com Vercel CLI
```bash
# Instalar Vercel CLI
npm install -g vercel

# Testar localmente
vercel dev
```

#### 6. Verificar caminhos no código
O `server.js` agora detecta automaticamente o caminho correto. Se ainda houver problemas:
- Verifique os logs da função serverless na Vercel
- Os logs mostrarão qual caminho está sendo usado
- Ajuste o código se necessário

### Erro: "Module not found"
- Verifique se todas as dependências estão no `package.json`
- Execute `npm install` localmente para verificar
- Certifique-se de que o `package.json` está na raiz do projeto

### Erro: "Function timeout"
- Verifique se há loops infinitos no código
- Otimize consultas ao banco de dados
- Verifique se há processos bloqueantes

### Dados não persistem
- **Normal**: SQLite em `/tmp` não persiste dados
- **Solução**: Migre para Vercel Postgres ou outro banco persistente

### Assets não carregam
- Verifique os caminhos nos arquivos HTML
- Certifique-se de que os arquivos CSS/JS estão na pasta `frontend/css` e `frontend/js`
- Verifique se as rotas de assets estão funcionando (devem ser servidas pelo Express)

### Erro ao carregar páginas HTML
- Verifique se os arquivos HTML existem na pasta `frontend/`
- Verifique os logs da função serverless
- Certifique-se de que o `vercel.json` está roteando tudo para `backend/server.js`

## 📞 Suporte

Para mais informações:
- [Documentação da Vercel](https://vercel.com/docs)
- [Vercel Community](https://github.com/vercel/vercel/discussions)

## ✅ Checklist de Deploy

- [ ] Código commitado no Git
- [ ] Repositório conectado à Vercel
- [ ] `vercel.json` configurado corretamente
- [ ] `package.json` na raiz do projeto
- [ ] Dependências instaladas corretamente
- [ ] Deploy realizado com sucesso
- [ ] Testes realizados na URL da Vercel
- [ ] (Opcional) Banco de dados persistente configurado

## 🎉 Pronto!

Seu projeto está no ar! Acesse a URL fornecida pela Vercel e comece a usar o sistema.

---

**Nota**: Lembre-se de migrar para um banco de dados persistente antes de usar em produção real!

