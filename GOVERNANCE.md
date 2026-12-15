# Governance

netart.land has no voting and no gatekeeper. Who joins is decided by one artist choosing another. The org owners only step in for spam, abuse, and changes to these rules.

## Seeds

Seeds are artists at the root of a branch of the map.

**Founding seeds**

- Violet Forest ([@violetforest](https://github.com/violetforest))

**New seeds** arrive through the open call. An artist adopted from the open call starts their own branch, and the artist who adopted them is recorded as `welcomed_by`.

## Joining

- **By referral.** An artist already in netart.land refers a new artist, by commenting `/approve` on their "Join" issue or approving their pull request. Each referral uses one of the referrer's invites.
- **By the open call.** Anyone can apply without a referral. Any artist already in netart.land can adopt an applicant by commenting `/adopt`, which uses one of their invites. Applications close after 30 days if nobody adopts them, and the applicant can apply again after 3 months.

## Invites

- Every artist starts with 3 invites.
- An artist gets one invite back for each artist they brought in who has brought someone in too.
- The numbers live in `config.json`.

## Your own space

Every artist owns `sites/<username>.json`, `sites/thumbs/<username>.*` and `artists/<username>/`. Changes there from your own account merge automatically. How you joined (`joined_via`, `referred_by`, `welcomed_by`) is permanent and can't be edited.

## Removal

- Spam, abuse, harassment, malware, or hosted pages that interfere with the site or other artists' pages are removed by any **2 org owners**, with a public note on the pull request explaining why.
- If an artist is removed, the artists they brought in stay. Their `referred_by` or `welcomed_by` is changed to the removed artist's own referrer, or they become seeds if there is none.
- Dead links are never a reason for removal. They're marked offline and point to their archived copy.
- An artist can ask to leave at any time by opening an issue. An org owner removes their entry, and the artists they brought in are reattached the same way.

## Org owners

- netart.land is owned by the `netartland` GitHub organization, with 3 to 5 artists as owners.
- Owners who haven't been active for a year step down, and the remaining owners invite a listed artist to replace them.
- Owners don't approve who joins. They handle removals, rule changes and anything outside an artist's own space, such as the site's code.

## Changing the rules

Changes to `config.json`, `GOVERNANCE.md` or how the Actions work are proposed as a pull request. The pull request stays open for at least **7 days** so anyone can comment, then needs approval from **2 org owners**.

## The domain

netart.land lives at [netart.land](https://netart.land).

- **Looked after by:** @violetforest
- The domain is registered with auto-renew on. At least 2 org owners should be able to log in to the registrar account.
- If nobody can keep paying for it, the site moves back to `https://netartland.github.io`, which is free and can't lapse.
