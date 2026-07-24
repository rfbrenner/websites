# Website Rebuild Plan

## Objective
Migrate productsafetyadvisors.com from Wix to Express/Render. **Exact replication** of the current Wix site — same colors, same layout, same photos, same content. No redesign. Clean URLs and a proper client portal are the only additions.

## What Changes vs. Current Wix Site
1. **Clean URLs** — `/about` instead of `/copy-of-assessments`, `/neal-cohen` instead of `/copy-of-rick-brenner`
2. **Client Portal** — new secure section (does not exist on Wix)
3. **Blog embedding** — iframe the WordPress blog instead of linking to a new window
4. **Podcast embedding** — iframe the Buzzsprout player inline
5. **No more Wix dependency** — runs on Render, deployed from GitHub

## What Does NOT Change
- Brand color: `#1875BC` blue (NOT the blog's teal)
- Layout: same page structure, same sections, same photo placements
- Typography: match Wix's current fonts
- Content: same text word-for-word
- Navigation: same menu items in the same order
- Footer: same contact info, same social links

## Source of Truth
The current live Wix site at www.productsafetyadvisors.com is the source of truth. The content catalog at `/Users/rickbrenner/Projects/product-safety-source/plans/PSA Website Content.md` has all the text, image references, and page structure extracted from the live site.

## Pages to Build

### From Wix (replicate exactly)
1. **Home** (`/`) — hero section, services overview, call to action
2. **About** (`/about`) — was `/copy-of-assessments` on Wix
3. **Rick Brenner** (`/rick-brenner`) — bio, photo, credentials
4. **Neal Cohen** (`/neal-cohen`) — was `/copy-of-rick-brenner` on Wix
5. **Assess** (`/services/assess`) — service page
6. **Improve** (`/services/improve`) — service page
7. **Train** (`/services/train`) — service page (NOTE: Wix version has copy/paste error — uses Assess text. Rick to provide correct Train content.)
8. **Outsource** (`/services/outsource`) — service page
9. **Recalls** (`/services/recalls`) — service page

### New Pages
10. **Blog** (`/blog`) — iframe embedding brenneronsafety.blog, NOT a link to a new window
11. **Podcast** (`/podcast`) — Buzzsprout player embedded inline (buzzsprout.com/1996460)
12. **Client Portal** (`/portal`) — secure login (see below)

### Navigation
Home | About | Services (dropdown: Assess, Improve, Train, Outsource, Recalls) | Blog | Podcast | Client Portal

## Images
All images are in `/Users/rickbrenner/Projects/websites/media/`. The PSA Website Content.md maps which Wix image URLs correspond to which local files. Key images:
- Rick's headshot
- Neal's headshot (IMG_9242-Cohen Neal Headshot.jpg)
- Service page stock photos (AdobeStock_* files)
- Factory/supply chain photos (DSC_* files)

## Client Portal — Secure Design

### Requirements
- Clients log in with username + password
- No client names visible anywhere on the public site
- Each client sees ONLY their own documents/reports
- Session-based auth with secure cookies
- Credentials stored in environment variables or a simple JSON config (NOT hardcoded in source code)
- HTTPS enforced (Render provides this)

### Architecture
```
/portal              → Login page (username + password fields, no client dropdown)
/portal/dashboard    → Client's document list (after auth)
/portal/reports/:id  → Individual report/presentation viewer
```

### Auth Flow
1. Client visits `/portal` — sees a clean login form (username, password, submit)
2. Server validates credentials against a config file (NOT in source code)
3. On success: set a secure httpOnly session cookie with client ID
4. Redirect to `/portal/dashboard` — shows only that client's documents
5. Session expires after 24 hours of inactivity
6. All `/portal/*` routes check the session — redirect to login if not authenticated

### Credential Storage
Create a `clients.json` file (gitignored) with structure:
```json
{
  "clients": [
    {
      "id": "innovation-line",
      "name": "Innovation Line Inc.",
      "username": "innovationline",
      "passwordHash": "bcrypt hash here",
      "documents": [
        {
          "id": "ecovadis-2026",
          "title": "EcoVadis Improvement Plan — March 2026",
          "file": "Innovation-Line-EcoVadis-Presentation.html"
        }
      ]
    }
  ]
}
```

Rick sets up each client's credentials. Passwords are bcrypt-hashed (never stored in plain text). The JSON file is in `.gitignore` — never committed to the repo.

### Portal UI
- **Login page**: Clean, professional. PSA logo, username field, password field, "Sign In" button. No hint of who the clients are.
- **Dashboard**: Welcome message with client name, list of available documents with titles and dates. "Sign Out" button.
- **Report viewer**: Full-page iframe rendering the HTML presentation. Back button to dashboard.
- **Error states**: "Invalid credentials" on bad login, "Session expired" redirect to login.

### Security
- bcrypt password hashing (not plain text, not MD5)
- httpOnly secure cookies (not localStorage)
- CSRF protection via SameSite cookie attribute
- No client information leaked in HTML source, error messages, or URLs
- Rate limiting on login attempts (5 per minute per IP)
- All portal routes behind auth middleware

## productsafetyexpert.com

Same approach — replicate the current Wix site exactly. If the Wix version was never completed, build minimal professional pages that Rick can review and revise:
- Home, About, Services, Cases, Contact
- Blog iframe embedding (same blog)
- Podcast iframe embedding (same podcast)
- NO client portal on the expert site (that's PSA only)

## rfbrennerllc.com

Simple landing page:
- RFBrenner LLC
- "Parent company of Product Safety Advisors, Product Safety Expert, and Logical Advisors"
- Links to each site
- Rick's contact info

## Domain Routing

Express server routes by hostname:
```
productsafetyadvisors.com → /public/psa/ pages
productsafetyexpert.com   → /public/expert/ pages
rfbrennerllc.com          → /public/rfbrenner/ pages
localhost:3000/psa/       → same (for local development)
localhost:3000/expert/    → same
localhost:3000/rfbrenner/ → same
```

## Deployment

- **Hosting**: Render (Web Service, not Static Site — we need Express for auth)
- **Build**: `npm install`
- **Start**: `node server.js`
- **Environment variables**: `SESSION_SECRET` (for cookie signing)
- **DNS**: Rick changes A record in GoDaddy to point to Render's IP (done AFTER site is verified)

## What Rick Needs to Provide
1. **Train page content** — current Wix version has wrong text (copy of Assess)
2. **Updated headshot photos** (if desired — can use current ones initially)
3. **Client credentials** — usernames and passwords for IL and ID Me
4. **Review and approval** before DNS cutover

## What This Plan Does NOT Cover
- Website redesign (separate project, formal mockup process)
- SEO migration (redirects from old Wix URLs)
- Analytics (Google Analytics tag transfer)
- Email (if any email runs through Wix)
- Contact form backend (needs email service like SendGrid)
