# Sulav Neupane’s engineering portfolio

A React portfolio with an interactive signal viewer, project filters, project details and an About Me section. A small Node server protects the admin page and saves published GitHub repositories in SQLite. The three featured projects are included in the source.

## Run it on Windows

Install Node.js 24.12 or later. Extract the ZIP, open the folder containing this README in VS Code and open a PowerShell terminal.

```powershell
Copy-Item .env.example .env
notepad .env
```

Set `ADMIN_PASSWORD` to a long, unique password and save the file. The public portfolio runs even when this field is blank. The admin page stays disabled until you set it.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open **http://localhost:3000**. At **http://localhost:3000/admin/** your browser will prompt for the username **admin** and the password you set.

The ZIP includes the built frontend in `dist/`. To try the packaged version before installing dependencies, run `node --env-file-if-exists=.env server.mjs` from the extracted folder. For macOS or Linux, use `cp .env.example .env` and `npm` in place of `npm.cmd`.

## Make changes

| File | What it controls |
| --- | --- |
| `content/profile.json` | Name, GitHub link, introduction and About Me paragraphs |
| `content/projects.json` | Featured project titles, descriptions, links, details and tags |
| `src/globals.css` | Colors, spacing, typography, cards and mobile layout |
| `src/portfolio.tsx` | Navigation, page sections, filters and project detail view |
| `src/instruments.tsx` | Signal viewer and project illustrations |
| `src/index.html` | Default browser title and search description |
| `src/admin/panel.tsx` | Project publishing form |
| `server.mjs` | Admin authentication, GitHub metadata lookup and SQLite storage |

After editing source, stop the server with Ctrl+C and run `npm run dev` again to rebuild and restart. To add a GitHub link to a featured project, fill in its `url` field in `content/projects.json`.

## Publish projects through admin

Open `/admin/`, paste a public GitHub repository URL, choose a category and click **Publish project**. You can override the repository name and description. If GitHub is temporarily unavailable, the server can use your entries or generate a title from the URL. A GitHub 404 prompts you to check the link.

Projects saved from admin appear on the next homepage load or when you switch back to an open portfolio tab. You can remove these entries from admin. The server stores them in `data/portfolio.sqlite`; rebuilding the frontend preserves them. Back up that file with the server stopped. The password and database are excluded from Git.

## Put the code on GitHub

Create an empty repository in your GitHub account. Run the following from the extracted project folder. Replace the URL in the fourth command with the HTTPS URL GitHub shows for your repository.

```sh
git init -b main
git add .
git commit -m "Add engineering portfolio"
git remote add origin https://github.com/YOUR-ACCOUNT/YOUR-REPOSITORY.git
git push -u origin main
```

## Host it on your own domain

Use a server with Node.js or Docker and a persistent disk. GitHub stores your source. GitHub Pages serves static files, so the admin API needs a server.

**Docker on a VPS.** Clone the repository onto a server with Docker Compose installed. Point your domain’s DNS record at the server. Copy `.env.example` to `.env`, set `ADMIN_PASSWORD`, and set `PUBLIC_ORIGIN` to your exact HTTPS site address without a trailing slash. From the repository folder, run:

```sh
docker compose up -d --build
```

Compose listens on the server’s loopback port 3000 and stores the database in a named volume. On the same host, configure an HTTPS reverse proxy to forward traffic to that port. For example, if you use Caddy on the host, add this to its Caddyfile, replace the example hostname, and reload Caddy:

```caddyfile
portfolio.example.com {
    reverse_proxy 127.0.0.1:3000
}
```

Allow ports 80 and 443 for the proxy. Open your HTTPS site and visit `/admin/`. Deploy subsequent code changes with `git pull` followed by `docker compose up -d --build`. Keep the named volume when replacing the container.

**Node hosting service.** Connect your repository to a Node-capable host. Select Node 24.12 or later, set the build command to `npm ci --include=dev && npm run build` and the start command to `npm start`. Set `HOST=0.0.0.0`, `PUBLIC_ORIGIN` to the host’s HTTPS origin and `ADMIN_PASSWORD` as a runtime secret. Mount a persistent disk and set `DATA_DIR` to its absolute mount path. Use one running instance for this SQLite deployment. The server uses the host-provided `PORT`.
