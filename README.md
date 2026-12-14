# Dimmy & Spaces — website

Static site: `index.html` + `css/style.css` + `js/main.js`. No build step, no dependencies.
Open `index.html` through any static host (Netlify, Vercel, GitHub Pages) or `python3 -m http.server`.

## Things you can change
- **Booking calendar** (`js/availability.js`): add the days you are not available, then upload that file again.
  Requests do not block a day automatically. After you confirm a booking, add the date yourself.
- **Form delivery** (`js/main.js`, top `CONFIG`):
  - Default: submitting validates, then opens WhatsApp (2348027254971) with the enquiry pre-filled.
  - `formEndpoint`: paste a Formspree/Getform URL to POST enquiries there instead (needs a free account).
  - `businessEmail`: when set, a "Send by email" link is offered after submitting.
- **Colours** (`css/style.css`, `:root`): `--accent` / `--accent-light` drive loader, curtains, tags and hover states.
  For YLLW's original signal yellow use `--accent: #ffdc00; --accent-light: #ffe74c;`.
- **Project photos**: replace files in `assets/img/` (keep names or edit `index.html`). The supplied images appear to be
  reference/inspiration photos by other designers, so swap in Dimmy & Spaces' own work before launch.
- **Video**: `assets/video/showreel.mp4` (autoplays muted when in view; sound toggle included).
