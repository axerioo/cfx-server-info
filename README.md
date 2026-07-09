# cfx-server-info

Live dashboard for **FiveM / RedM servers** - look up any server by its ID and watch players, resources and server details in real time.

Runs entirely in the browser: the client's browser queries the Cfx API directly, the host only serves static files.

Demo: [axer.site/cfx](https://axer.site/cfx)

## Features

- **Server lookup** by ID or a pasted `cfx.re/join/...` link
- **Server overview**
- **Players table**: sort (ID / name / ping), live filter
- **Resources view**
- **Favorites**: save servers with an editable name and note, export / import as `JSON`
- **Notifications** with configurable timing
- **Auto-refresh** with custom countdown, pause/resume and automatic pause after repeated failures
- **Settings** for refresh, notifications, visible elements
- **Liquid-glass UI** with selectable gradient backgrounds

## Tech stack

- Svelte 5
- TypeScript
- Vite
- State is persisted in `localStorage`

## Development

```powershell
npm install
npm run dev
npm run check     # svelte-check + tsc
npm run build     # production build to dist/
npm run preview   # serve dist/ locally
```

## Deployment

`npm run build` and serve `dist/` with any static file server (e.g. nginx). No backend required.

## Notes

Data comes from `frontend.cfx-services.net`. The mirror occasionally drops its CORS header; the app retries and explains the failure to the user.

Project inspired by [fivem-player-list](https://github.com/igorovh/fivem-player-list).