# Purrfect City

A cosy, golden-hour **3D storybook cat village** study tracker built with plain HTML, CSS, JavaScript ES modules, and **offline Three.js (`0.169.0`)**.
Everything runs **100% locally** with **no backend, no API keys, and no external network requests** (even Three.js and the rounded `Fredoka` font are bundled in `assets/`).

## Live Demo

- **Render:** https://purrfect-city.onrender.com
- **GitHub Pages:** https://dhruthimpatel-svg.github.io/purrfect-city/

*(Tip: on your first visit, open **Manage → Load sample semester** to explore the full 5-house village right away!)*

## How to run

Because browsers block ES modules over `file://`, run the included zero-dependency local server on port `4173`:

```powershell
node serve.mjs
```

Then open **http://127.0.0.1:4173** in your browser. Press `Ctrl + C` in the terminal to stop the server.

## Features

- **3D Storybook Village (`3D City`):**
  - Central **Town Square** with a **realistic scaled fish fountain**, winding blue-teal **stream**, **2 arched cobblestone bridges**, winding **paw-print paths**, benches, street lamps, flower gardens, and golden-hour cumulus clouds.
  - **4 interactive village shops + Garden Pool (relax side — no scores, no timers):**
    - **Cat Café:** brew cozy drinks (`Matcha Latte`, `Strawberry Milk`, `Caramel Coffee`, `Honey Tea`, `Cozy Cocoa`), pick mug colours and latte foam art, watch rising steam wisps, and pet the purring café cat.
    - **Fish Bakery:** decorate cupcakes with liners, frosting swirls, sprinkles, and toppers (`Cherry`, `Strawberry`, `Cat ears`, `Star`, `Fish cookie`), and save up to 6 favourites on the display shelf (`purrfectCity:bakery`).
    - **Yarn Store:** pick pastel yarn colours (or click balls on the back shelf) and knit striped rows onto a draped scarf (`purrfectCity:scarf`), with undo & start-fresh controls.
    - **Bookshop (K-Drama Shelf):** 8 original procedural covers (*Crash Landing on You*, *Extraordinary Attorney Woo*, *When Life Gives You Tangerines*, *Lovely Runner*, *Welcome to Samdal-ri*, *Daily Dose of Sunshine*, *Yumi's Cells*, *Boys Over Flowers*). Mark **To watch / Watching / Watched**, filter, add auto-saving notes, and add more books (included in JSON backups!).
    - **Garden Pool:** click the **Pool** chip to swim your pink cat (WASD / Arrows / tap water), toggle a pastel donut floatie, nudge 4 floating toys, toss toys, and press **Splash! (Space)** for droplets, ripples, and soft sound.
  - **One cat-ear house per subject:** each house has its own **unique resident cat**, matching roof style, and **unique cozy interior room theme** with 5 distinct chapter items. Click any house to swing its arched oak door open and glide inside.
  - **Playable pink cat & gentle rain:** walk around with Arrow keys, WASD, or tapping the ground and press `E` near any house or shop door to enter. Click any cloud in the sky to toggle gentle rain with ripples and soft offline Web Audio rain sound (**Sound: On / Muted**).
  - **Subtopic checklists & Subject Notebook:** click any module item inside a house for a letter-style subtopic checklist (multi-line paste, edit, reorder, delete with Undo, star bursts). Click the desk notebook inside a house for class records, pending work, important points, and free notes.
  - **Post Office & Today:** click the Post Office (or Cat Postman **Pip**) for your **Tests** and **Pending work** checklist — pending work added inside a house notebook syncs directly here as the same item. Use **Today** in the header to see what's due soon.
  - **Add / Edit / Delete houses:** click **`+ Add house`** to create a subject with an optional exam date, colour, and 5 chapter names. Edit or delete (with confirmation) anytime. Extra chapters (>5) are always shown and never hidden or deleted.
  - **Gentle walking cats** stroll along the plaza paths without blocking clicks.
- **Performance & Accessibility:**
  - **`Detail: High / Low`** toggle (saved under `purrfectCity:prefs`) for smooth performance on older laptops.
  - **`Motion: On / Off`** toggle that automatically respects your OS `prefers-reduced-motion` setting.
  - Keyboard panning (`WASD` / Arrow keys), `L` for Quick Log, `Esc` to close dialogs.
  - Smooth rounded **`2D City`** and **`Manage`** list view fallback for phones, keyboard use, or browsers without WebGL.
- **Local-Time Study Data & Backups:**
  - Saves automatically in browser `localStorage` under `purrfectCity:v1` (tied to `http://127.0.0.1:4173`).
  - Manual unit status changes and study logs are both stored in `statusHistory`, so deleting or editing logs never erases a manual status.
  - **Export JSON** / **Import JSON** (with validation and preview) in **Manage → Backup & Data**.
  - Start fresh anytime with a new semester via **Manage → Semesters → + New**.
