# Kathi & Jeff's 50th Anniversary Prom 🪩

Event site for **kittyandherb50th.com** (and the joke domain **kmoandjeff1976.com**, which redirects here).
Plain HTML/CSS/JS, no build step. Netlify publishes the `site/` folder.

| Page | What it is |
|---|---|
| `/` | Event info + RSVP form |
| `/photos.html` | Photo wall: guests upload photos before and after the party |
| `/brand/` | Brand guide with downloadable logos (hidden from search engines) |

## Edit the party details
Everything lives in **`site/js/config.js`**: date, time, venue, address, map link, RSVP-by date, dress code, contact line, and the Google Apps Script URL. Blank values show "coming soon" text.

## Add photos of Kathi & Jeff
The wedding photo is `wedding-1976.jpg` (top polaroid and the 1976 spot). Put `now-2026.jpg` in `site/assets/photos/`. They replace the placeholders automatically.

## RSVPs + photo uploads (Google Sheet + Drive), one-time setup (~5 min)
1. Open the **Kathi & Jeff 50th Prom — RSVPs** Google Sheet.
2. **Extensions → Apps Script**. Delete what's there, paste in `apps-script/Code.gs`, save.
3. In the function dropdown pick **setup**, click **Run**, and approve the permissions (Google will warn it's an unverified app since you wrote it: *Advanced → Go to project*).
   This creates the `Photos` tab and a Drive folder called *Kathi & Jeff 50th — Guest Photos*.
4. **Deploy → New deployment →** type **Web app**. Execute as: **Me**. Who has access: **Anyone**. Deploy and copy the URL ending in `/exec`.
5. Paste that URL into `endpoint` in `site/js/config.js`, commit, push. Done.

- RSVPs show up in the **RSVPs** tab.
- Photos go to the Drive folder and the **Photos** tab. To hide a photo from the wall, set its **Show** cell to `FALSE`.
- If you ever edit `Code.gs`, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.

## Netlify
1. Netlify → **Add new site → Import from Git →** pick this repo. No build command; publish directory is `site` (already set in `netlify.toml`).
2. **Domain management → Add domain**: `kittyandherb50th.com` (primary), then add `kmoandjeff1976.com` as a **domain alias**. The redirect in `netlify.toml` sends it to the real site.
3. Point both domains' DNS at Netlify (easiest: switch nameservers to Netlify DNS) and let Netlify issue HTTPS certificates.

## Brand
Logos are generated from `tools/make_logos.py` (fonts: Shrikhand, Fraunces, DM Sans, all on Google Fonts). SVGs in `site/assets/brand/` have text converted to outlines, so they work anywhere.
