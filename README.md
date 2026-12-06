# CellGemma MLX documentation site

[Visit the site](https://robert-mcdermott.github.io/cellgemma-mlx/) or [get the Mac software](https://github.com/robert-mcdermott/cellgemma-mlx/tree/main).

GitHub Pages serves the root of this independent `gh-pages` branch. The HTML, images, fonts and search index are static. No build runs on GitHub and no model runs on this site.

## Refresh the documentation

In a `gh-pages` checkout with Node.js 22 or later, run the following.

```sh
git fetch origin main
npm ci --ignore-scripts
npm run build -- origin/main
uv run --no-project -m http.server 8000 --bind 127.0.0.1
```

Open [the preview](http://127.0.0.1:8000/). Check the tutorial readouts and homepage labels against the current results screenshot, then review, commit and push the changes on `gh-pages`. Pushing to `main` alone does not refresh the site.

The build reads the README, the eight guides and the images directly from Git. You can pass a commit SHA instead of `origin/main`. Each page links to that revision. Edit project documentation on `main`, and edit the worked tutorial in `tutorial.md` on this branch.

- `layout.mjs` defines navigation, the homepage and document templates.
- `build.mjs` converts the Markdown, resolves links, builds the index and sitemap and checks internal destinations. The two Mermaid diagrams have static equivalents. Review them if the originals change.
- `assets/style.css` and `assets/site.js` provide the reading layout, search, code copying and image viewer.
- `node illustrate.mjs` regenerates the decorative cell illustration. Gene labels refer to whole-cell predictions, without spatial meaning.

The project uses [Apache 2.0](LICENSE). Newsreader and DM Sans are bundled under the SIL Open Font License. Their licenses are in `assets/`.
