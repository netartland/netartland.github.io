# netart.land

**A map of net artists, grown by referral.**

netart.land is a community directory of net art. Artists join mainly when an artist who is already in refers them, so the directory grows like a family tree. People without a referral can apply through an open call, and any artist already in can welcome them. Every new artist's referrer is recorded, and the site draws the whole web as a graph you can explore.

There's no ad network, no database and no server, and nobody acts as gatekeeper. The site is static files in a GitHub repo. GitHub Actions handle submissions, checks, merging and deploys, and the community governs itself through rules written down in the repo.

🌐 **https://netart.land**

---

## Contents

- [How it works](#how-it-works)
- [Joining netart.land](#joining-netartland)
- [No referral? The open call](#no-referral-the-open-call)
- [Entries](#entries)
- [Hosting your work on netart.land](#hosting-your-work-on-netartland)
- [Exploring the map](#exploring-the-map)
- [Rules of growth](#rules-of-growth)
- [Autonomy](#autonomy)
- [Supporting artists](#supporting-artists)
- [The address](#the-address)
- [Repository layout](#repository-layout)
- [Setup](#setup)
- [Governance](#governance)

---

## How it works

```
a listed artist refers a new artist
        ↓
the new artist opens a "Join" issue, or a pull request adding sites/<new-artist>.json
        ↓
an Action checks the entry, the referral and the invite count
        ↓
the referrer comments /approve on the issue, or approves the pull request
        ↓
an Action adds the entry to main
        ↓
GitHub Pages rebuilds the site, and the new artist appears on the map
```

The referral is the approval. There's no voting or maintainer review, because each artist curates the people they bring in. People without a referral go through the [open call](#no-referral-the-open-call) instead.

---

## Joining netart.land

The usual way in is a referral from someone already in netart.land. There are two ways to submit one. If you don't know anyone in netart.land yet, apply through the [open call](#no-referral-the-open-call).

### With git

1. Fork this repo.
2. Copy `sites/_template.json` to `sites/<your-github-username>.json` and fill it in.
3. Open a pull request.
4. Ask your referrer to approve it (**Files changed → Review changes → Approve**). Once they do and the checks pass, it merges by itself within about 15 minutes.

### Without git: the issue form

1. Open **Issues → New issue → "Join netart.land"**.
2. Fill in the form, including your referrer.
3. An Action checks your entry and asks your referrer to approve. If something's missing, edit the issue and it checks again.
4. Your referrer comments `/approve` on the issue, and you're in. The site updates a minute or two later.

You need a free GitHub account either way. That's how referrals are verified.

---

## No referral? The open call

Anyone can apply to join, even without knowing anyone in netart.land.

1. Open **Issues → New issue → "Apply to netart.land"**.
2. Fill in the form: your name, your work, and a few words about what you make.
3. The application stays open for **30 days**, labeled `open-call`. Applications are listed on the site's **open call** page, so listed artists can find them.

### Adoption

Any listed artist can adopt you by commenting `/adopt` on your application. There's no voting: one artist choosing you is enough.

- Adoption uses one of that artist's invites.
- An Action turns the application into a pull request and merges it.
- You join as a **new seed**, a new root in the map with your own branch. The artist who adopted you is recorded as `welcomed_by`, and the map shows a dotted line between you.
- You can then refer other artists like everyone else.

Open-call artists start their own branches rather than joining the adopter's, so the map keeps growing in new directions instead of staying one scene.

If nobody adopts you within the 30 days, the application is closed with a friendly note, and you can apply again after **3 months**.

The open call also needs a free GitHub account, which is what keeps it from filling with spam.

---

## Entries

Each artist is one JSON file in `sites/`. Having one file per artist means submissions never conflict with each other.

```json
{
  "name": "Artist B",
  "github": "artistb",
  "referred_by": "violetforest",
  "joined_via": "referral",
  "bio": "makes websites that forget you",
  "works": [
    { "title": "dial-up dreams", "url": "https://artistb.net/dialup", "year": 2024 },
    { "title": "cursor garden", "url": "https://cursorgarden.neocities.org", "year": 2026 },
    { "title": "tiny rooms", "url": "/artists/artistb/tiny-rooms/", "year": 2026 }
  ],
  "thumbnail": "artistb.gif",
  "support": "https://ko-fi.com/artistb"
}
```

| Field | Required | Notes |
|---|---|---|
| `name` | yes | Name shown on the site |
| `github` | yes | Your GitHub username. It must match the file name and is used to verify approvals and edits |
| `referred_by` | yes, for referrals | GitHub username of the artist who referred you. Seeds don't have one |
| `welcomed_by` | for open-call artists | GitHub username of the artist who adopted you from the open call |
| `joined_via` | yes | `seed`, `referral` or `open-call`. Filled in automatically by the Action |
| `joined` | no | The date you joined, like `2026-12-15`. Filled in automatically. If it's missing, the date git first saw your file is used |
| `bio` | no | One line about you |
| `works` | yes, at least one | A list of works. Each `url` can be an external site or a page hosted on netart.land |
| `thumbnail` | no | Image in `sites/thumbs/`, size-limited |
| `support` | no | Ko-fi, Patreon, a shop, a commissions page and so on |

**Adding works later:** the easiest way is the update page, [netart.land/update.html](https://netart.land/update.html). Fill in only what you want to change: works to add or remove, a new bio, or a new support link. It opens an "Update" issue on GitHub; once you submit it from the account you joined with, the `issues` Action changes your entry and closes the issue. Or edit your own file and open a PR. If the PR comes from your own GitHub account and touches only your file, it merges automatically with no referral needed.

---

## Hosting your work on netart.land

If you don't have your own site, you can host pages on netart.land itself, in your own folder:

```
artists/
  artistb/
    index.html
    tiny-rooms/index.html
```

They're served at `https://netart.land/artists/artistb/tiny-rooms/`. Add them to `works` in your entry with a relative URL.

**Rules for hosted work:**

- **You can edit only your own folder.** An Action checks that a PR from `artistb` changes only `artists/artistb/` (and `sites/artistb.json`), then merges it. Changes anywhere else are reviewed by an org owner.
- **There's a size limit of 50 MB per artist**, enforced by the Action. GitHub blocks single files over 100 MB, and the whole site should stay under about 1 GB, so host large video somewhere else.
- **The address is shared.** All hosted pages run under one domain. There are no logins or user data, but scripts that interfere with the main site or other artists' pages count as abuse and fall under the removal rules.

---

## Exploring the map

- **The front door.** Every visit to https://netart.land (and every launch of the installed app) shows the latest news (who joined, who added work), then a link into a random work by a random artist, never the same one twice in a row.
- **The about page**, `about.html` (the ⓘ button in the corner and every "netart.land" link), explains netart.land, shows the latest news, lists **everyone** with a search box (each name opens that artist's profile), and explains how to install the app. (An experimental three.js hallway of doors is kept at `hallway.html`, unlinked.)
- **Installable.** netart.land can be added to a phone's home screen or installed on a computer from the browser, and opens full screen like an app. The site's files are saved on the device, so it opens quickly and even offline. There's no app store and nothing extra to maintain.
- **Latest news.** The info page shows how many artists are in netart.land and the five latest happenings: who joined, with who brought them in, and who added a new work, linking straight to it. It's worked out from the entries and git history, so there's no database.
- **The map** fills the screen behind every artist's profile, `artist.html#username`, already centred on that artist. The profile floats over it in a frosted, see-through panel; fold it down to just the artist's name to see the whole map, and tap it to open it again. It draws every artist as their GitHub profile picture, with lines to who brought them in, spreading out from the seeds like a family tree. Tap a picture to go straight to that artist's art, so moving around netart.land is art after art. There's no separate map page any more: old `map.html#username` links open that artist's profile.
- **Profiles.** `artist.html#username` shows an artist's picture, bio, all their works, who brought them in and who they brought in, and their support link, with a small map below centred on them.
- **The about button.** Every page has an ⓘ symbol in the top right corner that opens the about page. On the about page and on artist profiles, a shuffle symbol takes its place and opens a random artwork.
- **Lineage.** Each artist's page shows their chain of referrals back to a seed: "referred by X, who was referred by Y, back to the seed".
- **The badge.** Every artist page carries two small, faded icons in the corner: **info** (a small frosted pop-up with this artist's other works; tap their name in it for their whole profile and the map) and **random** (a random artwork by anyone). Hold the badge, then drag it anywhere on the screen if it's covering the work; the spot is remembered on the next pages.
- **A random page.** [netart.land/random](https://netart.land/random) sends you to a random work by a random artist, never the same page twice in a row. Share it anywhere as a "surprise me" link.
- **On artists' own sites.** Artists can paste the same badge on their own sites (see [`CONTRIBUTING.md`](CONTRIBUTING.md#add-the-webring-to-your-site)), so visitors can keep going from anywhere.

---

## Rules of growth

These rules shape how the map grows. The numbers live in `config.json` and change only through the process in [Governance](#governance).

- **Seeds.** The founding artists are the only entries without `referred_by`. Seeds are listed publicly in `GOVERNANCE.md`.
- **New seeds.** To keep the map from staying one scene and circling back on itself, artists adopted from the [open call](#no-referral-the-open-call) start their own branches as new seeds.
- **Invites.** Each artist has a limited number of referrals (default **3**). This makes long, winding branches and gives each invite weight.
- **Invites that come back.** An artist gets a new invite when someone they referred refers someone else, which rewards keeping branches alive.
- **Dead links.** A weekly Action checks every work's URL. Dead links are labeled and point to their Wayback Machine copy. Artists stay in the graph even if their sites die, so branches never break.
- **Removals.** If an artist is removed for abuse, the artists they referred stay in and attach to the removed artist's referrer.

---

## Autonomy

netart.land is designed to keep running even if nobody is actively looking after it.

### Everything recurring is automated

| Job | Automation |
|---|---|
| Check entries | `validate` runs on every pull request and checks entries, links between artists, invites, thumbnail and folder sizes |
| Join by issue | `issues` checks the "Join" form, waits for the referrer's `/approve`, then adds the entry to main |
| Join or edit by pull request | `automerge` (every 15 minutes) merges pull requests that follow the rules: a referral the referrer approved, or an artist changing only their own entry or folder |
| Open call | `issues` handles `/adopt`, checks the adopter's invites and adds the applicant as a new seed |
| Update an entry | `issues` reads the "Update" form from a listed artist, adds or removes works, changes the bio or support link and closes the issue |
| Publish | `deploy` builds the site and publishes it to GitHub Pages after every change |
| Dead links | `linkcheck` (weekly) marks works that have been offline for 30 days and links their archived copies |
| Preservation | `linkcheck` also saves each new work to the Wayback Machine |
| Waiting too long | `housekeeping` (daily) closes referrals not approved in 30 days, open-call applications not adopted in 30 days, update issues that couldn't be applied in 30 days, and artist pull requests with no activity for 30 days |
| Rule changes | Thresholds are read from `config.json`, which changes only through the governance process |

### No single point of failure

- **Owned by an organization, not a person.** The repo lives in the `netartland` GitHub org, with 3 to 5 artists as owners.
- **Free hosting.** GitHub Pages needs no billing, so there's nothing to renew and no card to expire.
- **Static only.** There's no database, server or API keys, so nothing has to be maintained or rotated.
- **Forkable.** The whole site and all of its data are in this repo. If the org ever stalls, anyone can fork it and carry on.

---

## Supporting artists

netart.land doesn't run ads. Display ads earn very little on a site this size, ad networks often refuse to run next to experimental art, and they track visitors.

Instead:

- **Support links.** Every entry can include a `support` link, so visitors pay artists directly and netart.land handles no money.
- **A collective fund (optional, later).** An Open Collective page, held by a fiscal host, could accept donations. All money is public. Spending, for example on grants, commissions or online shows, is proposed in a public issue and approved by 2 org owners.
- **Direct sponsorship (optional, later).** A clearly labeled "supported by" spot sold directly to a gallery, festival or press, with no ad network or tracking. Income goes into the collective fund.
- **Web Monetization (optional).** Artists' hosted pages can support the open Web Monetization standard.

---

## The address

netart.land lives at **https://netart.land**. It's served by GitHub Pages from this repo, and `netartland.github.io` redirects there.

**Looking after the domain.** The domain is the one part of netart.land that needs a person and a payment.

- It's registered with auto-renew on, paid for as many years ahead as the registrar allows.
- 2 or 3 org owners can log in to the registrar account.
- Who looks after it is listed in [`GOVERNANCE.md`](GOVERNANCE.md#the-domain).

If the domain ever lapses, remove the custom domain in **Settings → Pages**. The site keeps working at `https://netartland.github.io`, because everything lives in this repo.

**How it's connected**

1. DNS records at the registrar:

   | Type | Name | Value |
   |---|---|---|
   | `A` | `@` | `185.199.108.153` |
   | `A` | `@` | `185.199.109.153` |
   | `A` | `@` | `185.199.110.153` |
   | `A` | `@` | `185.199.111.153` |
   | `AAAA` | `@` | `2606:50c0:8000::153` |
   | `AAAA` | `@` | `2606:50c0:8001::153` |
   | `AAAA` | `@` | `2606:50c0:8002::153` |
   | `AAAA` | `@` | `2606:50c0:8003::153` |
   | `CNAME` | `www` | `netartland.github.io` |

2. **Settings → Pages → Custom domain** is set to `netart.land`, with **Enforce HTTPS** on.
3. The domain is verified in the org's **Settings → Pages**, so no other GitHub account can point it at their own site.
4. `web/CNAME` contains `netart.land`, as a record of the domain in the repo.

---

## Repository layout

```
.github/
  ISSUE_TEMPLATE/join.yml     the "Join netart.land" issue form (with a referral)
  ISSUE_TEMPLATE/apply.yml    the "Apply to netart.land" open-call form (no referral)
  workflows/
    validate.yml              checks every pull request
    automerge.yml             merges pull requests that follow the rules
    issues.yml                handles the issue forms, /approve and /adopt
    deploy.yml                builds and deploys to GitHub Pages
    linkcheck.yml             weekly link check and Wayback Machine archiving
    housekeeping.yml          daily: closes what waited too long
sites/
  _template.json              copy this to join
  <username>.json             one file per artist
  thumbs/                     thumbnails
artists/
  <username>/                 optional hosted work, one folder per artist
data/
  links.json                  link check results, written by linkcheck
scripts/
  lib.js                      the rules: checking entries, counting invites
  validate.js, automerge.js, issues.js, housekeeping.js, linkcheck.js
  build.js                    builds the site into _site/
web/
  index.html, news.js         the front door: latest news, then a random artwork
  about.html, home.js         the about page: what netart.land is, latest news, everyone, install help
  hallway.html, hallway.js    the experimental hallway of doors (unlinked)
  artist.html, artist.js      artist profiles
  app.js                      the map on each profile
  vendor/three/               three.js, kept in the repo so the site needs no outside services
  manifest.webmanifest, sw.js, icons/   what makes the site installable as an app
  open-call.html              open applications
  ring.html                   webring links for artists' own sites
config.json                   invite limits, size limits, time windows
GOVERNANCE.md                 seeds, rules, removals, how rules change
CONTRIBUTING.md               how to join, refer, adopt and add the webring badge
```

---

## Setup

For the people starting netart.land:

1. Create a GitHub organization named **`netartland`** and add 3 to 5 artists as owners.
2. Create a repo in it named exactly **`netartland.github.io`**, with `main` as the default branch.
3. In **Settings → Pages**, set the source to **GitHub Actions**.
4. In **Settings → Actions → General → Workflow permissions**, choose **Read and write permissions**, so the Actions can add entries and merge pull requests.
5. In **Settings → Branches**, protect `main` against force pushes and deletion. Don't require reviews or status checks there: the Actions write to `main` directly, and they enforce the rules themselves.
6. Add the seed artists' entries (`"joined_via": "seed"`, no `referred_by`) and list them in `GOVERNANCE.md`.
7. Share the "Join" form link with the seeds so they can start referring.
8. Share the open-call form link publicly so anyone can apply.

To try it locally, run `node scripts/validate.js` and `node scripts/build.js`, then serve `_site/` with any local web server. There's nothing to install.

---

## Governance

Full rules are in [`GOVERNANCE.md`](GOVERNANCE.md). In short:

- **Joining** happens by referral from a listed artist, verified by their GitHub approval.
- **The open call** lets anyone apply without a referral. Any listed artist can adopt them, and they join as a new seed.
- **Seeds** are public. The founding seeds are listed in `GOVERNANCE.md`, and new seeds arrive through the open call.
- **No voting.** Every decision about who joins is made by one artist choosing another, through a referral or an adoption.
- **Removal.** Spam or abuse is taken down by any 2 org owners, with a public note on the PR explaining why.
- **Inactive owners.** Owners who haven't been active for a year step down, and the remaining owners invite a listed artist to replace them.
- **Changing the rules.** Changes to `config.json` or `GOVERNANCE.md` are proposed as a pull request, stay open for 7 days so anyone can comment, and then need approval from 2 org owners.

---

*netart.land is a map, not a list. Bring someone in.*
