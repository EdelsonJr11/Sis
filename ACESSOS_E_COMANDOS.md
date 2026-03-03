# Acessos e Comandos

Este arquivo concentra:
- comandos para rodar o sistema
- logins iniciais (usuarios seed)

## 1. Comandos para rodar

No terminal, dentro da pasta do projeto:

```bash
npm run db:setup
npm start
```

Depois, abra no navegador:

```text
http://localhost:3000
```

## 2. Logins iniciais

Use uma das contas abaixo e selecione o perfil correspondente no campo `Perfil de acesso` da tela de login.

1. Administrador
   - Email: `admin@ifpi.local`
   - Senha: `admin123`
   - Perfil no login: `admin`
2. Coordenador
   - Email: `coordenacao@ifpi.local`
   - Senha: `123456`
   - Perfil no login: `coordenador`

## 3. Comandos uteis

```bash
npm run db:reset   # apaga estrutura do banco
npm run db:setup   # recria tabelas e dados iniciais
npm start          # inicia o servidor
```
