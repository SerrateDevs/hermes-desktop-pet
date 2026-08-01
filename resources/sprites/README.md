# Pet Sprites

Drop your custom sprite files here. The app loads them automatically.

## Expected Format

### Option A: Single spritesheet PNG (recommended)

A single PNG containing all animation frames in a grid layout.

```
sprites/
  pet.png        ← your spritesheet here
  config.json    ← (optional) frame metadata
```

### Default config (if no config.json):

| Setting | Value |
|---------|-------|
| Frame size | 32x32 px |
| Layout | Horizontal strip |
| Frames per animation | 4 |
| Animations | idle, walk, think, talk, sleep |
| Row order | top to bottom: idle, walk, think, talk, sleep |

So the spritesheet is 128px wide (4 frames × 32px) × 160px tall (5 rows × 32px):

```
┌──────┬──────┬──────┬──────┐
│idle 0│idle 1│idle 2│idle 3│  Row 0: idle
├──────┼──────┼──────┼──────┤
│walk 0│walk 1│walk 2│walk 3│  Row 1: walk
├──────┼──────┼──────┼──────┤
│think 0│think1│think2│think3│ Row 2: think
├──────┼──────┼──────┼──────┤
│talk 0│talk 1│talk 2│talk 3│  Row 3: talk
├──────┼──────┼──────┼──────┤
│sleep 0│sleep1│sleep2│sleep3│ Row 4: sleep
└──────┴──────┴──────┴──────┘
```

### Option B: config.json for custom layout

If your spritesheet has a different layout, create a `config.json`:

```json
{
  "image": "pet.png",
  "frameWidth": 32,
  "frameHeight": 32,
  "animations": {
    "idle":  { "row": 0, "frames": 4, "fps": 4 },
    "walk":  { "row": 1, "frames": 4, "fps": 8 },
    "think": { "row": 2, "frames": 4, "fps": 4 },
    "talk":  { "row": 3, "frames": 4, "fps": 8 },
    "sleep": { "row": 4, "frames": 4, "fps": 2 }
  }
}
```

Adjust `frameWidth`, `frameHeight`, and per-animation settings as needed.

## Current State (MVP)

The MVP uses a CSS-drawn blob (no external image). To switch to your sprite:

1. Drop your `pet.png` here
2. The code will be updated in `src/renderer/src/components/Pet.tsx` to load it
3. The CSS sprite will be replaced by a spritesheet animation system

This TODO is tracked — sprite loading will be wired up in the next iteration.

## Default sprite

If no sprite is found in this folder, the app falls back to the CSS-drawn blob creature.
