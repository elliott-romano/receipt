# Fonts

The project uses **Replica Mono LL** by [Lineto](https://lineto.com) as its
**only** typeface. It's self-hosted here:

```
fonts/ReplicaMonoLL-Regular.woff   ← used first (small, web-optimised)
fonts/ReplicaMonoLL-Regular.otf    ← fallback source for the same @font-face
```

`style.css` declares the `@font-face` (family name **"Replica Mono"**) and both
the page (`body`) and the canvas (`FONT_STACK` in `src/render.js`) use it.

## Weights

The Lineto desktop delivery ships a single Replica Mono weight (Regular), so
**bold** headings use the browser's synthetic bold of that same file. If you
later license a Replica Mono Bold web font, add a second `@font-face` at
`font-weight: 700` and the headings will pick it up automatically.

## Licensing ⚠️

Replica is **commercial**. The binaries are git-ignored by default (see
`/.gitignore`) so they aren't pushed to a shared repo. Keep them local, or only
commit them to a private repo if your Lineto license permits it.
