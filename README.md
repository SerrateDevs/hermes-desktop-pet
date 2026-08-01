# Desktop Pet 🐾

A desktop pet that walks around your screen and works as an AI assistant powered by [Hermes Agent](https://hermes-agent.nousresearch.com).

## What it does

- A cute pet walks across the bottom of your desktop
- Click the pet to open a chat panel
- Chat is powered by Hermes Agent's API server (OpenAI-compatible endpoint)
- The pet gets a "thinking" animation while the agent processes your request
- Under the hood, the agent has full tool access (terminal, files, web, skills, memory)

## Quick Start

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
npm install
npm run dev
```

The pet appears at the bottom of your screen. Right-click the system tray
icon → **Settings** to configure the Hermes API server URL and key.

### 3. Build

```bash
npm run build:win
```

Produces an installer in `release/`.

## How It Works

```
┌──────────────────────────┐
│      Electron App        │
│                          │
│  Pet sprite (transparent │    HTTP POST
│  always-on-top window)   │ ──────────────►  Hermes Agent API Server
│                          │  /v1/chat/        (localhost:8642)
│  Chat panel (React)      │  completions
│                          │ ◄──────────────  Agent response
│  System tray             │                  (with tools: terminal,
│                          │                   files, web, skills...)
└──────────────────────────┘
```

## Customization

### Pet Sprite

The MVP uses a CSS-drawn blob. To use a custom sprite:

1. Replace the `PetSprite` component in `src/renderer/src/components/Pet.tsx`
2. Or drop a spritesheet PNG into `resources/` and load it as an `<img>`

### Pet Behavior

Edit `src/renderer/src/components/Pet.tsx` — the movement AI is a simple
pacing loop that you can extend with:

- Gravity / jumping
- Edge climbing
- Random idle behaviors
- Reaction to mouse cursor proximity
- Multi-monitor support

## Tech Stack

- **Electron** — transparent, always-on-top window
- **React + TypeScript** — UI
- **Tailwind CSS** — styling utilities
- **electron-vite** — build tooling
- **Hermes Agent API Server** — AI backend (OpenAI-compatible)

## License

MIT
