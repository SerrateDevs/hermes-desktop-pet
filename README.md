# 🐱 Hermes Desktop Pet

[Leia em Português](README.pt-BR.md)

A virtual desktop pet that walks around your Windows desktop and works as an AI assistant — powered by [Hermes Agent](https://hermes-agent.nousresearch.com).

Click the pet to chat. It uses the Hermes Agent API server (OpenAI-compatible endpoint) to respond to your messages, execute commands, access files, the web, and everything Hermes can do.

![Desktop Pet](resources/sprites/cat-sprite.png)

## ✨ Features

- 🐾 Pixel-art pet that walks along the bottom of your desktop
- 💬 Click to open a chat and talk with the assistant
- 🧠 Behavior FSM: walks, stops, scratches, grooms, sleeps
- 🤖 Hermes Agent integration (terminal, files, web, skills, memory)
- 🖤 Native context menu (right-click): pause, wake, settings, quit
- 😴 Falls asleep after 60s of inactivity (slow breathing animation)
- 🎨 Customizable spritesheet (swap the PNG, keep the layout)

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 18+
- [Hermes Agent](https://hermes-agent.nousresearch.com) installed and configured

### 1. Enable the Hermes API Server

Add this to your `~/.hermes/config.yaml`:

```yaml
gateway:
  api_server:
    enabled: true
    port: 8642
    host: 127.0.0.1
    key: your-secret-key
```

Start the gateway:

```bash
hermes gateway start
```

### 2. Install & Run

```bash
git clone https://github.com/SerrateDevs/hermes-desktop-pet.git
cd hermes-desktop-pet
npm install
npm run dev
```

The cat appears at the bottom of your screen. Right-click → **Settings** to configure the Hermes API server URL and key.

### 3. Build

```bash
npm run build:win
```

Produces an NSIS installer in `release/`.

## 🎮 Controls

| Action | Result |
|--------|--------|
| Left-click the pet | Opens chat |
| Right-click the pet | Context menu |
| Tray icon → Settings | Settings window |

## 🐱 How It Works

```
┌──────────────────────────┐
│      Electron App        │
│                          │
│  Pet sprite (small       │       HTTP POST
│  transparent window      │ ────────────────►  Hermes Agent API Server
│  that moves on screen)   │  /v1/chat/          (localhost:8642)
│                          │  completions
│  Chat panel (separate    │ ◄────────────────  Agent response
│  window with bubbles)    │                     (with tools)
└──────────────────────────┘
```

- **Pet window**: transparent, borderless, always-on-top. Moves natively across the screen.
- **Chat window**: opens next to the pet. Dark style with typing indicator.
- **Hermes client**: sends OpenAI-compatible requests to `localhost:8642`.
- **Behavior**: FSM that transitions between walking → idle → action → sleeping.

## 🎨 Custom Sprite

The default sprite is the cat from [elthen.itch.io](https://elthen.itch.io/2d-pixel-art-cat-sprites) (256x320px, 10 animations).

To use your own sprite:
1. Replace `src/renderer/public/cat-sprite.png`
2. Edit `src/renderer/src/components/cat-sprite-config.ts` with the row mapping
3. Sheet must have 32x32px frames, 8 columns

See `resources/sprites/README.md` for format details.

## 🧱 Tech Stack

- **Electron 33** — transparent always-on-top window + system tray
- **React 18 + TypeScript** — UI
- **Tailwind CSS** — utility styles
- **electron-vite** — build tooling
- **electron-store** — settings persistence
- **Hermes Agent API Server** — AI backend (OpenAI-compatible)

## 📁 Project Structure

```
src/
  shared/types.ts             — shared types + IPC constants
  main/
    index.ts                  — entry point, IPC handlers
    window.ts                 — transparent windows (pet + chat + settings)
    tray.ts                   — system tray
    hermes-client.ts          — HTTP client for Hermes API
    pet-menu.ts               — native context menu
    settings-store.ts         — persistence (electron-store)
  preload/index.ts            — secure IPC bridge (contextBridge)
  renderer/
    index.html
    public/cat-sprite.png     — pet spritesheet
    src/
      App.tsx                 — root, multi-window routing
      components/
        Pet.tsx               — sprite + movement logic
        ChatPanel.tsx         — chat UI
        SettingsPanel.tsx     — Hermes URL/key config
        SpriteAnimator.tsx    — spritesheet player
        cat-sprite-config.ts  — animation → behavior mapping
        pet-behavior.ts       — behavior FSM
```

## 📄 License

MIT
