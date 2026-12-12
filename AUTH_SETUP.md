# Administrator login setup

This project supports one server-configured administrator account. It does not
provide public registration.

1. In a PowerShell terminal at the project root, run:

   ```sh
   .\scripts\setup-admin.ps1
   ```

   The script prompts for a login ID and hidden password, generates a session
   secret, and writes them to `.env`. It refuses to overwrite an existing
   `.env`.
2. Run `npm run dev`. The Vite development server hosts the login API.

For production, build the app with `npm run build`, then run `npm start` on a
Node.js host with the private `.env` values available. Use HTTPS and set
`NODE_ENV=production` so session cookies are marked Secure. Set `HOST=0.0.0.0`
if the hosting provider requires binding to all network interfaces.

The server derives a password hash with scrypt, limits repeated failed logins,
and issues an HTTP-only, same-site session cookie. Keep `.env` private. Business
records are still stored in browser local storage and are not protected or
synced by the login server.
