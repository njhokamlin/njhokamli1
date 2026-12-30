admin@nnjhokamlin.com
1234567

# ننجحوا كاملين

A static educational website for Moroccan university students, with interactive
science simulators, study tools, quizzes, and learning resources.

## Project layout

- `index.html`: homepage.
- `css/`, `js/`, `fonts/`, `images/`: shared site assets.
- `pages/`: content sections and standalone learning experiences.
- `tools/`: calculators and other study tools.
- `design/`: visual previews used during development.
- `archive/`: preserved backups and inactive assets; these are not used by the site.

The shared website palette and layout tokens are in `css/base.css`. Change
`--accent`, `--accent-text`, and `--on-accent` there to adjust the site-wide
UI colors; update the fills in `images/logo.svg` and `images/logo-small.svg`
as well when changing the brand color. Standalone simulators keep their own
local theme tokens so they continue to work independently and offline.

Each standalone simulator lives in its own folder under `pages/simulators/`.
The shared simulator catalog is defined in `pages/simulators/simulators.json`;
after changing it, regenerate the catalog page from the project root:

```sh
python3 pages/simulators/generate_simulators.py
```

The site has no package installation or build step. Open `index.html` directly
or serve this folder with a static web server.

## Firebase content and admin setup

The public site reads published articles, news, chances, and resources from
Cloud Firestore. Visitors do not sign in. Existing local content remains
available: published Firestore articles, news, and chances are added alongside
built-in entries, with a Firestore document taking precedence when its ID
matches a built-in entry. If Firebase is unconfigured or unavailable, the site
uses its built-in content. The resources page keeps its built-in catalog and
adds published Firestore resources when available. Firestore's browser cache
is enabled where supported.

### Connect a Firebase project

1. Create a project at [Firebase Console](https://console.firebase.google.com/).
2. In **Project settings → General**, add a **Web app** and copy its Firebase
   config values.
3. In **Build → Authentication → Sign-in method**, enable **Email/Password**.
   Create the admin account from **Authentication → Users → Add user**. There
   is no public account-creation form.
4. In **Build → Firestore Database**, create a database. Open its **Rules** tab
   and publish the contents of `firestore.rules`, replacing
   `admin@example.com` with the exact admin email address.
5. Put the web app's `apiKey`, `authDomain`, `projectId`, and `appId` into
   `js/firebase-config.js`. Set `window.FIREBASE_ADMIN_EMAIL` there to the same
   admin email used in the rules.
6. Serve/deploy the project as a static website. For local testing, run
   `python3 -m http.server 8000` from this folder and open
   `http://localhost:8000/`. Then open `/admin/index.html` to sign in and manage
   content.

The Firebase web config is public client configuration, not a password or
service-account credential. Do not put service-account keys in this project.
Firestore rules are the security boundary: they allow public reads only for
published documents and allow writes only to the configured admin email.
Changing the admin requires updating and republishing the rules as well as
updating `js/firebase-config.js`.

### Admin content

The admin page supports creating, editing, publishing/unpublishing, and deleting
items in these Firestore collections:

- `articles`
- `news`
- `chances`
- `resources`

Community items support title, summary, category label, date, optional image,
optional external link, and full text (separate paragraphs with blank lines).
Resources additionally need a URL and can be assigned to semesters S1–S6 and an
optional group. Public collection pages show only documents with
`published: true`; drafts remain visible in the admin page only. If a cloud
collection has at least one published item, that collection's local fallback
entries are replaced by the published cloud entries.
