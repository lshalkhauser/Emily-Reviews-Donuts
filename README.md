# Emily Reviews Donuts

`main` publishes the temporary [coming soon page](https://emilyreviewsdonuts.com/). The full review site lives on `dev`.

Run `npm ci`, `npm test`, and `npm run build` with Node.js 22 or newer. Cloudflare Workers serves only `dist/`. The build replaces that directory.

To launch the full site, revert the temporary landing page commit and merge the reviewed changes from `dev` before pushing to `main`.
