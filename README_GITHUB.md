# VICE CITY ENGINE — GitHub Pages

This version runs as a static website on GitHub Pages. It does not require Node.js, npm, Vite, or a build step.

## Publish it

1. Sign in to GitHub and create a **public** repository named `vice-city-engine` (or another name).
2. Extract this ZIP on your computer.
3. Open the repository and choose **Add file → Upload files**.
4. Upload the *contents* of the extracted `VICE_CITY_ENGINE_GITHUB` folder, not the containing folder itself. `index.html` must be at the repository root.
5. Commit the files to the `main` branch.
6. Open **Settings → Pages**.
7. Under **Build and deployment**, choose **Deploy from a branch**.
8. Select branch **main** and folder **/(root)**, then click **Save**.
9. Wait for GitHub Pages to publish. Your site address will look like:
   `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`

## Important
- The game loads Three.js from jsDelivr, so the first load needs an internet connection.
- This project is client-side only. Browser saves use localStorage and stay in that browser/device.
- Use a desktop browser with WebGL enabled.
- Click the game view to capture the mouse. Press Escape to release/pause.
- Do not upload secrets, API keys, or private data to a public repository.

## Controls
WASD move/drive · Shift sprint · Space jump · F enter/exit vehicle · Mouse look · Escape pause.
