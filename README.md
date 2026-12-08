# LyraCoreProject.github.io

The public site for [LyraCore](https://github.com/LyraCoreProject/LyraCore), served at
<https://lyracoreproject.github.io>. It is one landing page for people choosing a server to build
their own project on.

[DESIGN-BRIEF.md](DESIGN-BRIEF.md) holds the decisions behind the page. Read it before changing
what the page says or how it looks.

```bash
npm install
npm run dev      # local preview with reload
npm run build    # static files in dist/
```

A push to `main` deploys through `.github/workflows/deploy.yml`. The repository's Pages source must
be set to GitHub Actions.

The commands on the page must match the LyraCore README. This repo never contains or links game
data; screenshots of the client are fine.
