# DG Study Hub (the "studyfolio")

My study notes website: **DSA Patterns, Computer Networks, Java and OOPs, Spring Boot, SQL, MERN, LLD, HLD**, and any section I add later.
Anyone can read it (students included). Only I can edit it, from the website itself.

It is a **separate site and a separate repo** from my portfolio. The portfolio links here, and this site links back to it.
It can be installed on a phone like an app.

> The original single-page DSA flowchart is kept in `legacy/dsa-flowchart.html` as a backup. The site does not use it; its content was imported into the Study Hub.

---

## 1. How it is organised

```
Hub (/notes)
 +-- Section        e.g. "DSA Patterns"            (a card on the hub page)
      +-- Topic     e.g. "Two Pointers"            (notes + videos + images)
           +-- Sub-topic  e.g. "Pair Sum"          (topics nest as deep as you like)
```

- A **section** has a title, short description, icon and a published/draft switch.
- A **topic** has a title, notes (Markdown), resources (images, videos, links) and a published/draft switch.
- MERN can hold MongoDB, Express, React, Node.js and JavaScript, each with its own sub-topics.

Routes: `/notes` (hub), `/notes/<section>` (a section), `/login` (admin only).

---

## 2. One-time setup

This site uses the **same Supabase project** as the portfolio ("Portfolio_Studyfolio").

1. If you have not already, set up the portfolio's database first (portfolio README, section 8: `01_full_database_setup.sql`, create the admin user, `02_make_me_admin.sql`).
2. Open Supabase -> **SQL Editor** and run these two files once, in order:
   1. `supabase/migrations/20251126000000_notes_hub.sql` creates the notes tables, security rules and an image storage bucket called `notes-media`.
   2. `supabase/migrations/20251126000100_seed_notes_hub.sql` loads your DSA patterns tree (24 groups, 199 topics in all) and creates empty sections for the other subjects. It does nothing if run again.
3. Until step 2 is done, `/notes` shows a "not set up yet" message.

The **same admin account** (created in Supabase -> Authentication -> Users) signs in here under **Admin login**. There is no public sign-up, so students cannot create accounts.

---

## 3. What students see

- Section cards with a topic count.
- A topic tree on the left (a **Topics** button on phones) with a search box.
- Notes with highlighted code, tables, embedded YouTube/Vimeo videos, images and links.
- **Previous / Next** buttons to follow a section in order.
- **Mark as done** with a progress bar for each section.
  - Stored **in the student's own browser**. No account is needed, and I cannot see it. Clearing browser data or switching device resets it.
- Draft sections and draft topics are hidden from students by the database itself.

---

## 4. Everyday tasks (logged in as admin)

Click **Admin login** (top right) and sign in. Edit buttons then appear. Students never see them.

### Add a new section (for example "Operating Systems")
1. On `/notes` click **New section** and type the name.
2. Open it, click **Edit section** to set the description and icon.
3. Done. It appears on the hub automatically with its topic count.

Icons available: `book, brain, network, coffee, leaf, database, layers, boxes, server, code`.

### Add topics
- **One at a time:** hover over a topic in the tree and click **+** (adds a child), or use **Add top-level topic**. The editor opens right away.
- **Many at once (fastest):** click **Import topic list**, choose where to add them, and paste an indented outline:
  ```
  Core Concepts
    Dependency Injection
    Beans and Scopes
  REST APIs
    Controllers
    Exception Handling
  ```
  Indentation (Tab or spaces) makes sub-topics. Bullets and numbers are removed. Up to 500 per import.
  Tip: ask ChatGPT for "an indented topic outline for Spring Boot, topic names only".

### Write notes
1. Click a topic, then **Edit**.
2. Write in Markdown. Use **Preview** to check. Quick buttons insert a code block, table, checklist or tip.
3. Click **Save**.

Markdown cheat sheet:

| You type | You get |
|---|---|
| `## Heading` | a heading (the topic title is already shown, so start at `##`) |
| `**bold**`, `*italic*` | **bold**, *italic* |
| `- item` | bullet list |
| `1. item` | numbered list |
| `` `code` `` | inline code |
| ```` ```java ```` ... ```` ``` ```` | a highlighted code block (use `python`, `sql`, `js`, `bash`, and so on) |
| `[text](https://...)` | a link |
| `> note` | a quote or callout |
| `\| a \| b \|` rows | a table |

### Add images, videos and links
In the editor, under **Images, videos and links**:
- **Upload image**: choose a file (max 5 MB). It is stored in Supabase and appears under Resources. Click **Insert in text** to also place it inside the notes.
- **Video link**: paste a YouTube or Vimeo link. It embeds as a player. Other video sites show a "Watch video" link.
- **Web link**: any reference article.
- **Image link**: an image already hosted somewhere.
Every link must start with `http://` or `https://`.

### Reorder, hide, delete
- Hover a topic: **up/down arrows** reorder it among its siblings.
- Untick **Published** in the editor to hide a topic from students while you work on it. It shows with "(draft)" for you.
- The trash icon deletes a topic **and everything under it**, after a confirmation. This cannot be undone.
- **Delete section** removes the whole section.

---

## 5. Automatic vs. manual

| Automatic | Manual |
|---|---|
| New sections and topics appear for students as soon as they are published | Writing the notes |
| Topic counts, progress bars, breadcrumbs, previous/next | Publishing (tick Published) when a topic is ready |
| Code highlighting, video embedding | Pasting video and image links |
| Pages visited before still open offline (installed phone app) | Deploying code changes (`git push`) |
| Security: students can only read published content | Backups (see section 8) |

---

## 6. Run it on your computer

Node.js 18 or newer.

```powershell
npm install
npm run dev
```

Open **http://localhost:8081**.

| Command | What it does |
|---|---|
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serves the build locally |
| `npm run typecheck` | Checks types (strict mode; currently clean) |

Copy `.env.example` to `.env` and paste your Supabase **Publishable key** (Supabase -> Connect). The project URL is already the default. Without the key, notes will not load.

### Links between the two sites
`src/config/site.ts` holds `PORTFOLIO_URL` (used by the **Portfolio** link in the header). The portfolio's `src/config/profile.ts` holds `studyHub.url` (this site's address).

---

## 7. Deploy (free, separate from the portfolio)

1. Create a **new GitHub repo** for this folder (or use your existing DSA flowchart repo) and push.
2. On vercel.com choose **Add New -> Project**, pick that repo, accept the defaults (Vite is detected). Before clicking Deploy, open **Environment Variables** and add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (same values as the portfolio). Pick a project name; your address becomes `https://<name>.vercel.app`.
3. Copy that address into the portfolio's `src/config/profile.ts` (`studyHub.url`) and push the portfolio.
4. `vercel.json` makes direct links like `/notes/sql` work and adds basic security headers.

Notes on free hosting:
- The free Supabase project **pauses after about a week without activity**. The portfolio's daily keep-alive job (`api/keepalive.ts`) keeps the shared database awake. Keep the portfolio deployed, or this site's notes can go offline.
- Add free uptime alerts at uptimerobot.com.

### Phone app (PWA)
- Android / Chrome / Edge: an "Install on your phone" card appears; or use the browser menu -> Install app.
- iPhone: Safari -> Share -> **Add to Home Screen**.
- After a new deploy, installed apps show an **Update** bar.
- Installing only works on the real HTTPS site.

---

## 8. Backup and moving data

- Your notes live in Supabase. To back up: Table Editor -> `notes_nodes` and `notes_sections` -> Export as CSV. Do this now and then; the free plan has no automatic backups.
- The original flowchart (`legacy/dsa-flowchart.html`) is not used by the site. Editing it changes nothing live.
- To re-import a tree into an empty section, use **Import topic list** and paste the outline.

---

## 9. Where the code is

| File | What it does |
|---|---|
| `src/pages/NotesHub.tsx` | The hub page, section page, reader and all admin actions |
| `src/pages/Login.tsx` | Admin sign-in |
| `src/contexts/AuthContext.tsx` | Keeps track of who is signed in and whether they are admin |
| `src/components/SiteHeader.tsx` | Top bar: Portfolio link, dark mode, login/logout |
| `src/components/notes/NoteTree.tsx` | The topic tree (search, expand, reorder buttons) |
| `src/components/notes/NoteEditor.tsx` | The Markdown editor, preview and media uploader |
| `src/components/notes/OutlineImport.tsx` | "Import topic list" |
| `src/components/notes/Markdown.tsx` | Turns Markdown into formatted notes (HTML in notes is never run, so it is safe) |
| `src/components/notes/MediaView.tsx` | Shows images, videos and links under a topic |
| `src/lib/notes.ts` | Data types, tree building, video embed rules, outline parser |
| `src/config/site.ts` | Site name and the link back to the portfolio |
| `tailwind.config.ts` | Colors (same palette as the portfolio) |
| `vite.config.ts` | Build settings and the phone-app (PWA) setup |
| `supabase/migrations/` | Database tables and security |

Database tables: `notes_sections` and `notes_nodes` (each topic row has `parent_id` pointing at its parent).

---

## 10. Troubleshooting

| Problem | Fix |
|---|---|
| "Notes Hub is not set up yet" | Run the two SQL files in section 2 |
| No edit buttons after logging in | Your account is not admin yet (see portfolio README) |
| "Upload failed" | The `notes-media` bucket is missing (re-run `20251126000000_notes_hub.sql`) or the image is over 5 MB |
| Video shows a link instead of a player | Only YouTube and Vimeo can embed; other sites open in a new tab |
| A topic shows "coming soon" to students | It has no notes yet; click Edit and write some |
| I deleted something by mistake | Deletes are permanent. Restore from a CSV backup |
| Student's progress vanished | It is saved per browser; clearing data or another device starts fresh |
| No notes load after a quiet period | The free Supabase project may be paused: open its dashboard and restore it |

### Current limits (ideas for later)
- Progress is per device (no student accounts).
- Search finds topic titles, not words inside notes.
- No version history for notes; keep backups.
