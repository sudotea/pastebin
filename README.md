<p align="center">
  <img src="static/BinChan.png" alt="BinChan" width="160" />
</p>

<h1 align="center">THE BIN</h1>

<p align="center">Paste code or upload an image, save it, and share the link.</p>

<p align="center">
  <a href="https://github.com/SirBlobby/pastebin/actions/workflows/docker.yml"><img src="https://img.shields.io/github/actions/workflow/status/SirBlobby/pastebin/docker.yml?branch=main&style=for-the-badge&label=Docker%20build" alt="Docker build status" /></a>
  <img src="https://img.shields.io/badge/SvelteKit-FF3E00?style=for-the-badge&logo=svelte&logoColor=white" alt="SvelteKit" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white" alt="SQLite" />
  <img src="https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker" />
  <img src="https://img.shields.io/badge/Bun-000000?style=for-the-badge&logo=bun&logoColor=white" alt="Bun" />
  <img src="https://img.shields.io/badge/License-GPLv3-blue?style=for-the-badge" alt="License GPLv3" />
</p>

## What is it?

THE BIN is a simple place to share snippets. Paste some code or text, pick a language, press save, and you get a link you can send to anyone. You can also upload images and share them the same way.

## Features

- **Paste and share** - Save text or code and get a short link instantly
- **48 languages** - Syntax highlighting for JavaScript, TypeScript, Python, Go, Rust, C#, SQL, YAML, Typst and more, with a Markdown preview
- **Image sharing** - Upload PNG, JPEG, GIF or WebP images, or paste one straight into the editor
- **Private and password bins** - Share by link, encrypt a bin with a password, or keep it just for you
- **Encrypted password bins** - Password protected bins are encrypted with their password, so not even site admins can read them. A lost password cannot be recovered
- **Expiring bins** - Delete a bin after 10 minutes up to a month, or the first time someone opens it. Bins made without an account are removed after a week
- **Embeds and QR codes** - Copy an embed code for other sites, or scan a QR code to open a bin on your phone
- **Line links** - Click a line number to share a link that points to that exact line
- **Raw view and copy buttons** - Copy the link or the code with one click, or open the plain text version
- **Your own dashboard** - Search, sort and clean up your bins, see view counts and manage API keys
- **Account control** - Reset a forgotten password, change your email, see and sign out your devices, or delete your account
- **Sign in your way** - Use an email and password, or your company login through single sign-on
- **Light and dark mode** - Follows your system setting, or switch it yourself
- **Works on phones** - Clean layout on any screen size
- **Nice link previews** - Shared links show a title, description and preview in chat apps
- **Your choice of database** - Runs on a single SQLite file out of the box, or on MongoDB for bigger sites
- **API** - Create, read, list, update and delete bins from your own scripts, with optional API keys

## For site admins

The first person to sign up becomes the site admin. Admins get an admin panel, found in the profile menu, where they can:

- See how many users, bins and images the site has
- Manage users: add accounts, give admin rights, rename, change emails, disable, set passwords or send reset links, require a password change, see and sign out their devices, revoke their API keys or remove them
- Browse any bin and remove many at once (password protected bins stay encrypted and can only be removed, not read)
- See which bins and people use the most storage
- Turn new sign ups on or off
- Choose the largest image people can upload and the total storage the site can use
- Watch site health and see how fast pages load
- Run clean up tools, such as removing unused images or expired bins, or signing everyone out

## Getting started

The easiest way to run THE BIN is with Docker.

1. Copy `.env.example` to `.env`. Every setting lives in this one file
2. Change the storage keys (`S3_ACCESS_KEY` and `S3_SECRET_KEY`) to your own secret values, and set `ORIGIN` to the address people will use to visit your site
3. Start it with `docker compose up -d --build`
4. Open the site in your browser and create the first account, it becomes the admin

### Choosing a database

THE BIN uses SQLite by default, which keeps everything in a single file and needs no extra setup. For larger sites you can switch to MongoDB:

1. Set `DATABASE_DRIVER=mongodb` in `.env`
2. Start it with `docker compose --profile mongodb up -d --build`

Switching databases starts with an empty site, existing bins and accounts are not moved over.

### Using the ready-made image

A ready-made image is published to the GitHub Container Registry every time the code changes. To use it instead of building your own:

1. Set `APP_IMAGE=ghcr.io/sirblobby/pastebin:latest` in `.env`
2. Run `docker compose pull` and then `docker compose up -d`

### Signing in with your company login

THE BIN works with Keycloak, Authentik and Authelia. Create an app in your login provider with the redirect address `<your site address>/auth/oidc/callback`, then fill in the `OIDC_` settings in `.env`. A "Continue with ..." button appears on the sign in page once it is set up. Make sure `ORIGIN` is set to your public site address so the redirect address matches. Some providers, like older Authentik versions, never mark emails as verified; set `OIDC_TRUST_EMAIL=true` to let single sign-on link to an existing account with the same email.

### Password reset emails

Fill in the `SMTP_` settings in `.env` to let people reset a forgotten password by email. Without them, a site admin can still create a one-time reset link from the user's page in the admin panel and send it themselves.

## License

Released under the GNU General Public License v3.0.

## Donate

If you like this project, consider donating to me. It will help me to maintain this project and make more projects like this.

As a broke college student, every donation goes straight to the important things: textbooks, energy drinks, and upgrading my diet from instant ramen to slightly more expensive instant ramen.

<div align="center">

<a href="https://ko-fi.com/sirblob"><img src="https://img.shields.io/badge/Donate_on_Ko--fi-FF5E5B?style=for-the-badge&logo=kofi&logoColor=white" height="40" alt="Donate on Ko-fi" /></a>

</div>
