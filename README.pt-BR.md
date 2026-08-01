# 🐱 Hermes Desktop Pet

[Read in English](README.md)

Um pet virtual que anda pelo seu desktop Windows e funciona como assistente de IA — integrado com [Hermes Agent](https://hermes-agent.nousresearch.com).

Clique no pet para conversar. O pet usa a API server do Hermes (endpoint compatível com OpenAI) para responder suas mensagens, executar comandos, acessar arquivos, web e tudo que o Hermes faz.

![Desktop Pet](resources/sprites/cat-sprite.png)

## ✨ Funcionalidades

- 🐾 Pet de pixel art que anda pelo rodapé do desktop
- 💬 Clique para abrir chat e conversar com o assistente
- 🧠 FSM de comportamento: anda, para, coça, lambe o pelo, dorme
- 🤖 Integração com Hermes Agent (terminal, arquivos, web, skills, memória)
- 🖤 Menu de contexto nativo (botão direito): pausar, acordar, configurações, sair
- 😴 Dorme após 60s de inatividade (animação de respiração lenta)
- 🎨 Spritesheet personalizável (troque o PNG, mantenha o layout)

## 🚀 Como começar

### Pré-requisitos

- [Node.js](https://nodejs.org/) 18+
- [Hermes Agent](https://hermes-agent.nousresearch.com) instalado e configurado

### 1. Habilitar o API Server do Hermes

Adicione ao seu `~/.hermes/config.yaml`:

```yaml
gateway:
  api_server:
    enabled: true
    port: 8642
    host: 127.0.0.1
    key: sua-chave-secreta
```

Inicie o gateway:

```bash
hermes gateway start
```

### 2. Instalar e rodar

```bash
git clone https://github.com/SerrateDevs/hermes-desktop-pet.git
cd hermes-desktop-pet
npm install
npm run dev
```

O gato aparece no rodapé da tela. Botão direito → **Configurações** para definir a URL e chave do Hermes API server.

### 3. Build

```bash
npm run build:win
```

Gera um instalador NSIS em `release/`.

## 🎮 Controles

| Ação | Resultado |
|------|-----------|
| Clique no pet | Abre o chat |
| Botão direito | Menu de contexto |
| Tray icon → Settings | Configurações |

## 🐱 Como funciona

```
┌──────────────────────────┐
│      Electron App        │
│                          │
│  Pet sprite (janela      │       HTTP POST
│  transparente pequena    │ ────────────────►  Hermes Agent API Server
│  que se move na tela)    │  /v1/chat/          (localhost:8642)
│                          │  completions
│  Chat panel (janela      │ ◄────────────────  Resposta do agent
│  separada com bubbles)   │                     (com ferramentas)
└──────────────────────────┘
```

- **Janela do pet**: transparente, borderless, always-on-top. Move-se nativamente pela tela.
- **Janela de chat**: abre ao lado do pet. Estilo dark com typing indicator.
- **Hermes client**: envia requisições OpenAI-compatible para `localhost:8642`.
- **Comportamento**: FSM que transiciona entre walking → idle → action → sleeping.

## 🎨 Personalizar o sprite

O sprite padrão é o gato do [elthen.itch.io](https://elthen.itch.io/2d-pixel-art-cat-sprites) (256x320px, 10 animações).

Para usar seu próprio sprite:
1. Substitua `src/renderer/public/cat-sprite.png`
2. Edite `src/renderer/src/components/cat-sprite-config.ts` com o mapeamento de linhas
3. Sheet deve ter frames de 32x32px, 8 colunas

Veja `resources/sprites/README.md` para detalhes do formato.

## 🧱 Stack

- **Electron 33** — janela transparente always-on-top + system tray
- **React 18 + TypeScript** — UI
- **Tailwind CSS** — estilos utilitários
- **electron-vite** — build tooling
- **electron-store** — persistência de configurações
- **Hermes Agent API Server** — backend de IA (OpenAI-compatible)

## 📁 Estrutura do projeto

```
src/
  shared/types.ts             — tipos compartilhados + constantes IPC
  main/
    index.ts                  — entry point, IPC handlers
    window.ts                 — janelas transparentes (pet + chat + settings)
    tray.ts                   — system tray
    hermes-client.ts          — cliente HTTP para a API do Hermes
    pet-menu.ts               — menu de contexto nativo
    settings-store.ts         — persistência (electron-store)
  preload/index.ts            — bridge IPC segura (contextBridge)
  renderer/
    index.html
    public/cat-sprite.png     — spritesheet do pet
    src/
      App.tsx                 — root, roteamento multi-janela
      components/
        Pet.tsx               — sprite + lógica de movimento
        ChatPanel.tsx         — chat UI
        SettingsPanel.tsx     — configuração Hermes URL/key
        SpriteAnimator.tsx    — player de spritesheet
        cat-sprite-config.ts  — mapeamento animação → comportamento
        pet-behavior.ts       — FSM de comportamento
```

## 📄 Licença

MIT
