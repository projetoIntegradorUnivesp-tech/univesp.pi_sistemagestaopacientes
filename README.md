# Sistema de Gestão de Pacientes - Documentação Técnica

## 1. Introdução

### 1.1 Problema Identificado

O atendimento de pacientes em unidades de saúde enfrenta desafios significativos relacionados à organização, priorização e agilização dos processos. Tradicionalmente, o fluxo de atendimento é realizado de forma manual, utilizando fichas de papel, sistemas legados ou mesmo planilhas eletrônicas básicas. Esta abordagem apresenta diversos problemas:

- **Falta de priorização inteligente**: Pacientes são atendidos de forma sequencial, sem considerar a gravidade do caso
- **Desorganização**: Dificuldade em rastrear pacientes entre diferentes setores da unidade
- **Tempo de espera prolongado**: Ausência de visibilidade sobre a fila de espera e tempo estimado
- **Perda de informações**: Dados importantes podem ser perdidos ou mal registrados durante o fluxo
- **Ineficiência operacional**: Profissionais gastam tempo procurando informações ao invés de focar no atendimento

### 1.2 Solução Proposta

Este projeto apresenta uma solução tecnológica completa para gestão de pacientes em unidades de saúde, implementando:

- **Sistema de filas inteligente** com classificação de risco baseada no Protocolo Manchester
- **Rastreamento em tempo real** da localização dos pacientes nos diversos setores
- **Interface web moderna** e intuitiva para diferentes perfis de usuários
- **Registro completo** de evoluções, triagens e movimentações
- **Painel de controle** para visualização do status de atendimento em tempo real

## 2. Arquitetura do Sistema

### 2.1 Visão Geral

O sistema foi desenvolvido utilizando uma arquitetura **cliente-servidor** com separação clara entre frontend e backend:

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│                 │         │                 │         │                 │
│    Frontend     │◄───────►│    Backend      │◄───────►│  Banco de Dados │
│   (HTML/CSS/JS) │  HTTP   │  (Node.js/API)  │  SQL    │    (SQLite)     │
│                 │         │                 │         │                 │
└─────────────────┘         └─────────────────┘         └─────────────────┘
```

### 2.2 Camadas da Aplicação

#### **Camada de Apresentação (Frontend)**
- Interface web responsiva construída com HTML5, CSS3 e JavaScript vanilla
- Comunicação com backend via API REST
- Gerenciamento de estado local utilizando LocalStorage
- Atualização automática de dados em tempo real

#### **Camada de Aplicação (Backend)**
- API REST desenvolvida em Node.js com Express.js
- Middleware para tratamento de requisições e autenticação
- Lógica de negócio para classificação de risco (Protocolo Manchester)
- Gerenciamento de rotas e endpoints

#### **Camada de Dados (Database)**
- Banco de dados relacional SQLite
- Schema normalizado com relacionamentos entre tabelas
- Queries otimizadas para consultas frequentes
- Histórico completo de movimentações e evoluções

## 3. Tecnologias Utilizadas

### 3.1 Backend

- **Node.js** (v18+): Runtime JavaScript server-side
- **Express.js** (v4.18.2): Framework web para construção da API REST
- **SQLite3** (v5.1.6): Banco de dados embutido, leve e eficiente
- **CORS** (v2.8.5): Middleware para permitir requisições cross-origin

### 3.2 Frontend

- **HTML5**: Estrutura semântica das páginas
- **CSS3**: Estilização moderna com layout responsivo
- **JavaScript (ES6+)**: Lógica de interface e comunicação com API
- **Fetch API**: Realização de requisições HTTP assíncronas

### 3.3 Banco de Dados

- **SQLite**: Banco de dados relacional embutido
- **SQL**: Linguagem de consulta estruturada para manipulação de dados

## 4. Estrutura do Banco de Dados

### 4.1 Modelo de Dados

O banco de dados é composto por quatro tabelas principais:

#### **Tabela: users**
Armazena informações dos usuários do sistema (profissionais de saúde).

```sql
- id (INTEGER, PRIMARY KEY)
- username (TEXT, UNIQUE, NOT NULL)
- password (TEXT, NOT NULL)
- name (TEXT, NOT NULL)
- role (TEXT, NOT NULL) -- admin, medico, enfermeiro, triagem
- created_at (DATETIME)
```

#### **Tabela: pacientes**
Armazena dados dos pacientes e informações de triagem.

```sql
- id (INTEGER, PRIMARY KEY)
- ticket_number (INTEGER, NOT NULL) -- Número da senha
- name (TEXT, NOT NULL)
- cpf (TEXT)
- age (INTEGER)
- birth_date (TEXT)
- symptoms (TEXT) -- Sintomas relatados
- blood_pressure (TEXT) -- Pressão arterial
- heart_rate (INTEGER) -- Frequência cardíaca
- temperature (REAL) -- Temperatura corporal
- oxygen_saturation (INTEGER) -- Saturação de oxigênio
- respiratory_rate (INTEGER) -- Frequência respiratória
- pain_level (INTEGER) -- Nível de dor (0-10)
- risk_level (TEXT) -- Classificação de risco (vermelho, laranja, amarelo, verde, azul)
- current_sector (TEXT, DEFAULT 'triagem') -- Setor atual
- created_at (DATETIME)
- updated_at (DATETIME)
```

#### **Tabela: historico**
Registra todas as movimentações e chamadas de pacientes.

```sql
- id (INTEGER, PRIMARY KEY)
- paciente_id (INTEGER, FOREIGN KEY)
- ticket_number (INTEGER, NOT NULL)
- setor_origem (TEXT)
- setor_destino (TEXT, NOT NULL)
- usuario (TEXT, NOT NULL)
- tipo (TEXT, NOT NULL) -- 'chamada' ou 'movimento'
- observacoes (TEXT)
- created_at (DATETIME)
```

#### **Tabela: evolucoes**
Registra o histórico médico e de enfermagem dos pacientes.

```sql
- id (INTEGER, PRIMARY KEY)
- paciente_id (INTEGER, FOREIGN KEY)
- setor (TEXT, NOT NULL)
- usuario (TEXT, NOT NULL)
- sintomas (TEXT)
- sinais_vitais (TEXT)
- diagnostico (TEXT)
- prescricao (TEXT)
- observacoes (TEXT)
- created_at (DATETIME)
```

### 4.2 Relacionamentos

- Um paciente pode ter múltiplos registros no histórico
- Um paciente pode ter múltiplas evoluções
- Cada registro de histórico e evolução está associado a um único paciente

## 5. Funcionalidades do Sistema

### 5.1 Autenticação e Autorização

- **Login de usuários**: Sistema de autenticação baseado em username e password
- **Perfis de acesso**: Diferentes níveis de permissão (admin, médico, enfermeiro, triagem)
- **Controle de sessão**: Gerenciamento de tokens de autenticação via LocalStorage
- **Proteção de rotas**: Redirecionamento automático para login quando não autenticado

### 5.2 Gestão de Pacientes

#### **Cadastro de Pacientes**
- Registro de dados básicos (nome, CPF, idade, data de nascimento)
- Geração automática de número de senha sequencial
- Validação de dados de entrada
- Redirecionamento automático para triagem após cadastro

#### **Triagem e Classificação de Risco**
- Registro de sinais vitais (pressão arterial, frequência cardíaca, temperatura, saturação de oxigênio, frequência respiratória)
- Avaliação do nível de dor (escala 0-10)
- Classificação automática de risco baseada no Protocolo Manchester
- Registro de sintomas relatados pelo paciente

#### **Protocolo Manchester**
O sistema implementa uma versão simplificada do Protocolo de Triagem de Manchester, classificando pacientes em cinco níveis de risco:

- **Vermelho (Crítico)**: Oxigenação < 90%, FC > 140 ou < 40, FR > 30
- **Laranja (Muito Urgente)**: Dor ≥ 7, FC > 120, Temperatura > 39°C
- **Amarelo (Urgente)**: Dor ≥ 5, FC > 100
- **Verde (Pouco Urgente)**: Casos que não se enquadram nas classificações anteriores
- **Azul (Não Urgente)**: Pacientes sem triagem completa

### 5.3 Gerenciamento de Filas

#### **Sistema de Setores**
O sistema organiza pacientes em cinco setores distintos:

1. **Emergência**: Casos críticos que necessitam atendimento imediato
2. **Triagem**: Primeira avaliação e classificação de risco
3. **Atendimento Médico**: Consulta com profissional médico
4. **Exames**: Realização de exames complementares
5. **Medicação**: Administração de medicamentos prescritos

#### **Chamada de Pacientes**
- Algoritmo inteligente de priorização baseado em:
  - Nível de risco (vermelho > laranja > amarelo > verde > azul)
  - Ordem de chegada (tempo de espera)
- Registro de todas as chamadas no histórico
- Visualização em tempo real das filas por setor

#### **Movimentação entre Setores**
- Transferência de pacientes entre setores
- Registro automático de origem e destino
- Rastreamento completo do fluxo do paciente
- Atualização automática das filas

### 5.4 Registro de Evoluções

#### **Evolução Médica**
- Registro de sintomas atualizados
- Documentação de sinais vitais
- Diagnóstico médico
- Prescrições e orientações

#### **Evolução de Enfermagem**
- Registro de administração de medicações
- Controle de sinais vitais
- Observações e cuidados realizados
- Marcação de prescrições como administradas

### 5.5 Painel de Controle

#### **Dashboard Principal**
- Visão geral do status de todos os setores
- Contadores de pacientes por setor
- Fila visual organizada por nível de risco
- Atualização automática a cada 5 segundos

#### **Painel de Recepção**
- Exibição pública de chamadas
- Histórico recente de pacientes chamados
- Interface otimizada para telas de espera
- Atualização em tempo real

### 5.6 Histórico e Rastreabilidade

- **Histórico completo**: Todas as movimentações são registradas com timestamp
- **Rastreamento de usuários**: Identificação do profissional responsável por cada ação
- **Auditoria**: Registro completo de alterações e ações realizadas
- **Consultas históricas**: Visualização de evoluções e movimentações anteriores

## 6. Fluxo de Atendimento

### 6.1 Fluxo Completo

```
1. RECEPÇÃO
   ↓
   Cadastro de paciente (dados básicos)
   ↓
   Geração automática de senha
   ↓
2. TRIAGEM
   ↓
   Registro de sinais vitais e sintomas
   ↓
   Classificação automática de risco (Manchester)
   ↓
3. FILA INTELIGENTE
   ↓
   Priorização por risco + tempo de espera
   ↓
4. ATENDIMENTO MÉDICO
   ↓
   Consulta, diagnóstico e prescrição
   ↓
5. EXAMES (se necessário)
   ↓
   Realização de exames complementares
   ↓
6. MEDICAÇÃO
   ↓
   Administração de medicamentos
   ↓
7. ALTA
   ↓
   Encerramento do atendimento
```

### 6.2 Exceções e Fluxos Alternativos

- **Emergência**: Pacientes críticos podem pular etapas e ir direto para emergência
- **Retorno**: Pacientes podem retornar a setores anteriores se necessário
- **Transferência**: Movimentação flexível entre setores conforme necessidade

## 7. Interface do Usuário

### 7.1 Páginas do Sistema

#### **Login (login.html)**
- Interface de autenticação
- Validação de credenciais
- Mensagens de erro amigáveis
- Design responsivo

#### **Dashboard (dashboard.html)**
- Painel principal de controle
- Visualização de filas por setor
- Controles de atendimento
- Modais para ações (cadastro, triagem, evolução)
- Cards de status por setor

#### **Painel de Recepção (painel.html)**
- Exibição pública de chamadas
- Interface otimizada para pacientes
- Atualização automática
- Visualização de histórico recente

### 7.2 Componentes de Interface

- **Modais**: Formulários para cadastro, triagem e evoluções
- **Cards de Status**: Visualização de quantidade de pacientes por setor
- **Fila Visual**: Lista de pacientes organizada por risco
- **Notificações**: Feedback visual para ações do usuário
- **Badges de Risco**: Cores diferenciadas por nível de risco

### 7.3 Design e UX

- **Cores por Risco**: Sistema de cores intuitivo (vermelho, laranja, amarelo, verde, azul)
- **Responsividade**: Interface adaptável a diferentes tamanhos de tela
- **Feedback Visual**: Animações e transições para melhor experiência
- **Acessibilidade**: Contraste adequado e navegação por teclado

## 8. API REST

### 8.1 Endpoints Principais

#### **Autenticação**
- `POST /api/auth/login` - Realizar login

#### **Pacientes**
- `GET /api/pacientes` - Listar todos os pacientes
- `GET /api/pacientes/proxima-senha` - Obter próximo número de senha
- `POST /api/pacientes` - Cadastrar novo paciente
- `PUT /api/pacientes/:id/triagem` - Atualizar triagem
- `PUT /api/pacientes/:id/setor` - Atualizar setor do paciente
- `POST /api/pacientes/:id/evolucao` - Registrar evolução
- `GET /api/pacientes/:id/evolucoes` - Obter evoluções do paciente
- `POST /api/pacientes/chamar-proximo` - Chamar próximo paciente
- `GET /api/pacientes/historico/chamadas` - Obter histórico de chamadas
- `GET /api/pacientes/dashboard/contadores` - Obter contadores por setor
- `DELETE /api/pacientes/:id` - Dar alta ao paciente

### 8.2 Formato de Resposta

Todas as respostas da API seguem um padrão consistente:

```json
{
  "success": true/false,
  "message": "Mensagem descritiva",
  "data": { ... }
}
```

### 8.3 Tratamento de Erros

- Códigos HTTP apropriados (200, 400, 401, 404, 500)
- Mensagens de erro descritivas
- Validação de dados de entrada
- Tratamento de exceções do banco de dados

## 9. Segurança

### 9.1 Autenticação

- Sistema de login com validação de credenciais
- Tokens de sessão armazenados no LocalStorage
- Verificação de autenticação nas páginas protegidas
- Logout com limpeza de dados de sessão

### 9.2 Validação de Dados

- Validação de dados de entrada no backend
- Sanitização de inputs para prevenir SQL injection
- Validação de tipos e formatos de dados
- Tratamento de erros de validação

### 9.3 CORS

- Configuração de CORS para permitir requisições do frontend
- Controle de origem das requisições
- Headers de segurança adequados

## 10. Instalação e Execução

### 10.1 Pré-requisitos

- Node.js (versão 18 ou superior)
- NPM (geralmente incluído com Node.js)

### 10.2 Instalação Local

1. Navegar para o diretório do backend:
```bash
cd backend
```

2. Instalar dependências:
```bash
npm install
```

3. Iniciar o servidor:
```bash
npm start
```

### 10.3 Acesso ao Sistema

- URL: `http://localhost:3000`
- Porta padrão: 3000 (configurável via variável de ambiente PORT)

### 10.4 Usuários Padrão

O sistema vem com usuários pré-configurados para teste:

- **Admin**: username: `admin`, password: `admin`
- **Médico**: username: `medico`, password: `medico`
- **Enfermeiro**: username: `enfermeiro`, password: `enfermeiro`
- **Triagem**: username: `triagem`, password: `triagem`

## 10.5 Deploy na Vercel

O projeto está configurado para deploy na Vercel. Para instruções detalhadas, consulte o arquivo **[DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md)**.

### Resumo Rápido:

1. **Conectar repositório Git à Vercel**
2. **Fazer deploy** (automático após push)
3. **Acessar a URL fornecida pela Vercel**

### ⚠️ Importante sobre o Banco de Dados:

O projeto usa SQLite que será armazenado em `/tmp` na Vercel. Isso significa que:
- ✅ O projeto funciona e faz deploy com sucesso
- ⚠️ Os dados serão perdidos após cold starts ou novos deploys
- 💡 **Para produção**: Migre para Vercel Postgres ou outro banco persistente

Veja o guia completo em **[DEPLOY_VERCEL.md](./DEPLOY_VERCEL.md)** para mais detalhes.

## 11. Considerações Técnicas

### 11.1 Escalabilidade

- Banco de dados SQLite adequado para pequenas e médias unidades
- Possibilidade de migração para PostgreSQL/MySQL para maiores volumes
- API REST facilita integração com outros sistemas
- Arquitetura modular permite expansão de funcionalidades

### 11.2 Performance

- Queries otimizadas com índices apropriados
- Atualização automática a cada 5 segundos (configurável)
- Cache de dados no frontend quando apropriado
- Paginação de resultados para grandes volumes de dados

### 11.3 Manutenibilidade

- Código organizado em módulos
- Separação clara de responsabilidades
- Comentários e documentação no código
- Estrutura de pastas organizada

## 12. Melhorias Futuras

### 12.1 Funcionalidades Adicionais

- Sistema de relatórios e estatísticas
- Exportação de dados para planilhas
- Notificações push para profissionais
- Integração com sistemas de prontuário eletrônico
- Dashboard analítico com gráficos e métricas
- Sistema de backup automático
- Auditoria avançada com logs detalhados

### 12.2 Melhorias Técnicas

- Implementação de testes automatizados
- Criptografia de senhas (hash bcrypt)
- Sistema de recuperação de senha
- API com autenticação JWT
- Documentação Swagger/OpenAPI
- Containerização com Docker
- Deploy em cloud (AWS, Azure, etc.)

## 13. Conclusão

Este sistema de gestão de pacientes representa uma solução tecnológica completa para o problema de organização e agilização do atendimento em unidades de saúde. Ao implementar o Protocolo Manchester para classificação de risco e um sistema inteligente de filas, o sistema garante que pacientes críticos sejam priorizados, reduzindo significativamente o tempo de espera para casos urgentes.

A arquitetura modular e a utilização de tecnologias modernas e acessíveis (Node.js, SQLite, HTML/CSS/JavaScript) tornam o sistema fácil de desenvolver, manter e expandir. A interface intuitiva e responsiva garante uma boa experiência tanto para profissionais de saúde quanto para pacientes.

O sistema demonstra como a tecnologia pode ser aplicada de forma prática e eficiente para resolver problemas reais na área da saúde, melhorando a qualidade do atendimento e a satisfação dos pacientes.

---

**Desenvolvido como projeto acadêmico para gestão de pacientes em unidades de saúde.**

**Tecnologias:** Node.js, Express.js, SQLite, HTML5, CSS3, JavaScript ES6+
**Protocolo:** Manchester Triage System (versão simplificada)
**Arquitetura:** Cliente-Servidor (REST API)

