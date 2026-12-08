# ziya m soudagar, portfolio

Static site. No build step: Vercel serves index.html as is.

- index.html: the page.
- app.js: the bundled 3D scenes (three.js).
- src/main.js: source for app.js. Rebuild: npx esbuild src/main.js --bundle --minify --format=iife --outfile=app.js (needs npm i three esbuild).
- img/, photos/: stickers and photos.
