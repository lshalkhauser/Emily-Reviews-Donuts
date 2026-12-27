# Emily Reviews Donuts

Finding the perfect donut. One data point at a time.

A static, single-reviewer site for chocolate-frosted donuts with vanilla cream filling. Node generates complete HTML pages and copies browser assets. It runs only during development and deployment. The built website does not need a server application, API key, database, login or analytics account.

## First look

Use Node.js 22 or newer. From a fresh checkout, run the following in the folder containing `package.json`.

```sh
npm ci
npm test
npm run build
npm run preview
```

Open [the local site](http://127.0.0.1:8080/). Press Ctrl+C to stop the preview. The build replaces `dist/`. Edit the source files outside that folder. Run the build again and refresh to see edits.

The red preview banner appears only in builds from `dev`. Cloudflare supplies `WORKERS_CI_BRANCH`. Local builds use the current Git branch when that variable is unset. Rebuild after switching branches to refresh the banner.

## Add a review

1. Check that the donut has chocolate frosting and vanilla cream inside. Use one review per shop or chain. Update an existing JSON file to revise a visit.
2. Copy `review-template.json` into `reviews/`. Use a unique lowercase filename such as `example-bakery.json`. The filename becomes the permanent address `/reviews/example-bakery/`.
3. Put two web-sized donut photos and an optional exterior photo into `photos/`. Use descriptive unique names, such as `example-whole.webp` and `example-cut.webp`. JPG, PNG, WebP and AVIF are supported. Avoid spaces, subfolders and special characters. Remove private photo metadata before committing.
4. Complete every field as shown in `reviews/schulers-bakery.json`. Use the shop name consistently across chain locations. Use numeric latitude and longitude in decimal degrees, a full street address including ZIP code, a city and state, and a full web address or an empty string. The site assumes U.S. dollars and state-based geography. Set `type` to `Independent` or `Chain`.
5. Enter the date as `YYYY-MM-DD`, the advertised donut name, and the actual price in dollars as a number. Enter the two filenames in the `photos` array, whole donut first and cross-section second. For review cards and the map popup, set `storefrontPhoto` to a separate exterior photo filename such as `example-storefront.webp`. A landscape photo works best. Cards show the storefront with the whole donut in the lower-left corner. If you omit the storefront or leave it empty, cards show the full donut photo and map popups show just the shop details and review link.
6. Give each category a numeric score from 0 to 10 and its own comment. Price is Emily’s opinion of the value. The purchase price does not determine this score. Add Emily’s summary in `verdict`.
7. Push the JSON and photos to `dev` for review. After the [first launch](#first-launch), merge into `main` when ready to publish. The build regenerates the review page, listings, rankings, map, charts and sitemap. A validation failure identifies the review to fix.

## Settings and scoring

Edit `config.json` and rebuild. The five weights are percentages that must total 100. The overall score equals the sum of each score times its percentage, divided by 10, rounded to one decimal. All historical scores and rankings are recalculated. Equal scores share the same rank, and the next rank skips the tied places.

Scores start at Skip (0), Fair (50), Good (65), Excellent (80) and Donut Perfection (90). Edit `tiers` in descending order of inclusive minimum score, ending at zero. Give each a unique name and a six-digit hex color dark enough for white text. The highest qualifying tier wins.

The site uses population standard deviations, linearly interpolated quartiles and a Pearson correlation for price versus score. This correlation needs at least three observations and variation in both measures. Rolling averages use three consecutive visits. A free donut contributes to total statistics but is excluded from points per dollar.

## Deploy with Cloudflare Workers

The domain in `siteUrl` controls canonical links and the sitemap. Manage DNS in Cloudflare. Wrangler publishes only `dist/`.

Workers Builds installs dependencies from the lockfile. In **Settings → Build**, use the repository root and set the production branch to `main`. Once `wrangler.jsonc` is on `main`, use these commands.

| Setting | Command |
| --- | --- |
| Build | `npm test && npm run build` |
| Deploy | `npx --yes wrangler@4.177.0 deploy` |
| Preview | `npx --yes wrangler@4.177.0 preview` |

To test locally after building, run `npx --yes wrangler@4.177.0 deploy --dry-run`. This checks the static assets without uploading them.

For [branch previews](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/), enable **Preview builds** under **Branch control**. In **Domains**, configure `emilyreviewsdonuts.com` for [Production and Preview](https://developers.cloudflare.com/workers/previews/custom-domains/). This enables wildcard subdomains for previews. A successful preview build from `dev` then serves `dev.emilyreviewsdonuts.com`. Other non-production branches can also get preview URLs. Enable Cloudflare Access for previews if drafts should stay private.

## First launch

The temporary coming-soon commit `b4c50d3` on `main` deleted the review generator, data, photos and dependencies. A normal merge can keep those deletions. If that commit is still the tip of `main`, create a local launch branch from `main`, revert `b4c50d3` there and merge the updated `dev` into that branch before publishing anything. Check that `git diff --exit-code dev HEAD` is empty. Run `npm ci`, `npm test` and `npm run build` before merging the launch branch into `main`.

### Search and AI access

- Keep the preview's `noindex` header. On `https://emilyreviewsdonuts.com/`, verify that the homepage and a review return HTTP 200 without `noindex`. Configure a permanent redirect from `www` to the main domain in Cloudflare, preserving the path and query.
- The build generates [robots.txt](https://emilyreviewsdonuts.com/robots.txt) and a [sitemap](https://emilyreviewsdonuts.com/sitemap.xml) from `siteUrl`. Check that the live sitemap includes every review. Verify the domain in [Google Search Console](https://search.google.com/search-console/), submit `sitemap.xml` and use URL Inspection on the homepage and first review to request indexing.
- Check [Cloudflare's crawler policies](https://developers.cloudflare.com/bots/additional-configurations/block-ai-bots/) for Search and Agent traffic. The site's wildcard rule permits crawling, but Cloudflare can block requests separately. [OpenAI's OAI-SearchBot](https://developers.openai.com/api/docs/bots) supports ChatGPT search. Training access is a separate choice.
- Check a published review with [Google's Rich Results Test](https://search.google.com/test/rich-results). Each donut has one review by Emily on a 0–100 scale. Prices are what Emily paid on her visit. Keep the photos, tasting notes and scores together on the same permanent URL.

## Project layout

- `src/build.mjs` generates HTML and copies the photos and locally served dependencies.
- `artwork/` keeps the original awning and bakery illustrations outside the published assets.
- `src/model.mjs` validates the data and computes scores. `src/model.test.mjs` tests valid, invalid and small samples.
- `src/statistics.mjs` calculates the statistics. `assets/charts.js` renders Chart.js plots with matching data tables.
- `assets/map.js` uses Leaflet with street tiles requested directly from OpenStreetMap when visitors open the map. Pins stay at their coordinates at every zoom. Selecting overlapping pins shows a link for each shop. Keep attribution visible and follow the [tile usage policy](https://operations.osmfoundation.org/policies/tiles/). The public tile service is best effort. If traffic grows substantially, switch to a hosted tile plan or self-host.
- `assets/bow-donut.svg` contains the supplied mascot. `src/art.mjs` holds the supporting icons, and `assets/style.css` sets the typography, colors and responsive layouts. DM Sans, Fraunces and Caprasimo are served locally. Third-party license files are copied into the built assets.

