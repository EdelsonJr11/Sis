# Sistema Web de Locacao de Salas e Laboratorios (Prototipo)

Este projeto implementa um **prototipo funcional** em **JavaScript (Node.js)** com **PostgreSQL**, baseado no documento de requisitos.

## O que o sistema faz

- Cadastro e login de usuarios por perfil (`admin`, `coordenador`, `professor`, `servidor`, `aluno`)
- Login com selecao de perfil (separacao de acesso por tipo de usuario)
- Cadastro e edicao de salas/laboratorios (admin)
- Gestao ampliada do admin:
  - cria usuarios com qualquer perfil
  - ativa/desativa usuarios
  - altera perfil de usuarios
  - ativa/desativa salas e edita manutencao
- Consulta de disponibilidade por periodo
- Solicitacao de reserva com validacoes:
  - impede sobreposicao de horarios
  - impede reserva em periodo de manutencao
  - valida intervalo de datas (sem limite maximo de duracao no prototipo)
- Fluxo de aprovacao/rejeicao (admin/coordenador)
- Check-in e check-out
- Cancelamento com regra de antecedencia
- Registro de ocorrencias no check-out (danos/problemas)
- Notificacoes internas no sistema
- Relatorios:
  - ocupacao por sala
  - resumo por status
  - no-show (nao compareceu)


## Estrutura modular

```text
src/
  config/        # variaveis e constantes
  controllers/   # camada HTTP
  db/            # scripts de setup/reset e cliente psql
  repositories/  # acesso ao banco
  routes/        # roteamento e guardas
  services/      # regras de negocio
  utils/         # utilitarios gerais
public/          # frontend HTML/CSS/JS
sql/             # schema, seed e reset do banco
```

## Requisitos

- Node.js 18+
- PostgreSQL
- `psql` no PATH (cliente de linha de comando do PostgreSQL)

## Passo a passo (simples)

1. Crie um banco no PostgreSQL:
   - Nome sugerido: `locacao_salas`

2. Copie `.env.example` para `.env` e ajuste:
   - `DATABASE_URL`

3. Configure banco (tabelas + dados iniciais):

```bash
npm run db:setup
```

4. Inicie o sistema:

```bash
npm start
```

5. Abra no navegador:

- `http://localhost:3000`

## Usuarios iniciais (seed)

As credenciais iniciais e comandos de execucao estao em:

- `ACESSOS_E_COMANDOS.md`

## Scripts

```bash
npm start      # inicia o servidor
npm run db:setup  # cria/atualiza schema e popula seed
npm run db:reset  # apaga estrutura do banco
```

## Fluxo recomendado de uso

1. Entrar com admin
2. Cadastrar salas/laboratorios
3. Cadastrar ou entrar com usuario comum
4. Solicitar reserva
5. Aprovar/rejeitar como admin/coordenador
6. Realizar check-in/check-out
7. Ver notificacoes e relatorios
