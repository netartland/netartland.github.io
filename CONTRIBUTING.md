# Contributing to netart.land

## Join with a referral

**Without git:** open [**Join netart.land**](https://github.com/netartland/netartland.github.io/issues/new?template=join.yml), fill in the form, and ask the artist who referred you to comment `/approve` on it.

**With git:**

1. Fork this repo.
2. Copy `sites/_template.json` to `sites/<your-github-username>.json` and fill it in.
3. Optionally add a thumbnail as `sites/thumbs/<your-github-username>.gif` (or `.png`, `.jpg`, `.webp`), up to 500 KB.
4. Open a pull request and ask your referrer to approve it. It merges by itself within about 15 minutes.

## No referral? Apply to the open call

Open [**the apply page**](https://netart.land/apply.html). Your application appears on the [open call page](https://netart.land/open-call.html) for 30 days, where any artist in netart.land can adopt you.

## Refer someone

Send them the "Join netart.land" link and your GitHub username. When their issue appears, comment `/approve` on it. Each referral uses one of your invites.

## Adopt someone from the open call

Browse the [open call page](https://netart.land/open-call.html), open an application you love, and comment `/adopt`. They start a new branch of the map as a seed, and it uses one of your invites.

## Change your entry

**Easiest:** open [**the update page**](https://netart.land/update.html), fill in only what you want to change, and click Create on GitHub. You can add or remove works, or change your bio or support link.

**With git or GitHub's editor:** Edit `sites/<your-username>.json` and open a pull request from your own account. It merges by itself. You can add works, change your bio, add a support link or a thumbnail. How you joined can't be changed.

Each work looks like this. `year` is optional:

```json
{ "title": "cursor garden", "url": "https://cursorgarden.neocities.org", "year": 2026 }
```

## Host your work on netart.land

Put your pages in `artists/<your-username>/`, up to 50 MB in total, and add them to your works with a relative link:

```json
{ "title": "tiny rooms", "url": "/artists/<your-username>/tiny-rooms/" }
```

Pull requests from your own account that only touch your folder merge by themselves.

## Add the webring to your site

Paste this just before `</body>` on your own pages and replace `YOUR-USERNAME`:

```html
<!-- netart.land badge: a small row of links in the corner -->
<nav aria-label="netart.land" style="position:fixed;right:10px;bottom:8px;z-index:2147483647;display:flex;align-items:center;gap:6px;font:14px/1 ui-monospace,Menlo,monospace;opacity:.5">
  <a href="https://netart.land/ring.html?from=YOUR-USERNAME&go=prev" title="who brought this artist in" style="color:inherit;text-decoration:none;padding:4px">←</a>
  <a href="https://netart.land/map.html#YOUR-USERNAME" title="netart.land map: all of this artist's works" style="color:inherit;text-decoration:none;padding:4px"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" style="display:block" aria-hidden="true"><path d="M3 6.5 9 4l6 2.5L21 4v13.5L15 20l-6-2.5L3 20z"/><path d="M9 4v13.5M15 6.5V20"/></svg></a>
  <a href="https://netart.land/ring.html?from=YOUR-USERNAME&go=work" onclick="this.href+='&at='+encodeURIComponent(location.href)" title="this artist's next work" style="color:inherit;text-decoration:none;padding:4px">↻</a>
  <a href="https://netart.land/random" title="a random page" style="color:inherit;text-decoration:none;padding:4px">⤨</a>
  <a href="https://netart.land/ring.html?from=YOUR-USERNAME&go=next" title="someone this artist brought in" style="color:inherit;text-decoration:none;padding:4px">→</a>
</nav>
<script src="https://netart.land/badge.js" defer></script>
```

It's a small, faded row of five symbols in the bottom-right corner, so it stays out of the way of your work:

- **←** goes to the artist who brought you in
- **the map symbol** opens the netart.land map at your spot, with all your works listed
- **↻** goes to your next work, in the order of your works list, and back to the first after the last
- **⤨** goes to a random page by anyone in netart.land
- **→** goes to one of the artists you brought in

Visitors can **hold the badge for a moment, then drag it** anywhere on the screen if it's covering something. The spot is remembered on the next pages they visit. That part comes from the `badge.js` line; without it the badge still works, it just stays in the corner. You can also change its starting position or opacity in the `style`.

## Check your changes locally

```
node scripts/validate.js
node scripts/build.js
```

Nothing needs installing. The built site is in `_site/`.
