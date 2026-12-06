# Sermon Notes Hub

A static website (HTML + Tailwind CSS + vanilla JavaScript) that helps pastors publish sermon notes and helps members engage with them. Everything is stored in the browser's localStorage, so you don't need a server or database.

## Run it
Open `index.html` in a browser, or upload the folder to any static host (GitHub Pages, Netlify, your church website).
You need an internet connection because Tailwind, jsPDF and the fonts load from CDNs.

## Test logins (Pastor login page has one-click fill buttons)
| Role   | Email               | Password   |
|--------|---------------------|------------|
| Admin  | admin@church.test   | admin123   |
| Pastor | pastor@church.test  | pastor123  |
| Pastor | ruth@church.test    | pastor123  |

## Features
**Members (public, no account)**
- Sermon list with search and filters by series and pastor: `index.html#sermons`
- Generated sermon notes: overview, key points with fill-in blanks, reflection prompts, background, discussion questions, application and prayer
- Every verse links to Bible Gateway (choose NIV/ESV/KJV/NKJV/NLT/CSB/NASB), Bible Hub commentary and Blue Letter Bible (Hebrew/Greek)
- "Go deeper" topic links: Bible Gateway keyword search, GotQuestions articles, BibleProject videos, plus the pastor's own links
- Personal notes saved on the device and included in the PDF, plus a "studied" marker
- Notes PDF download and print
- Auto-generated quiz with instant feedback. Scores of 70% or higher earn a certificate (on screen and as a PDF)
- My progress page and certificate verification by ID (`#verify`)

**Pastors and admins**
- Pastor sign-up and login
- Simple upload form: title, topic, main Bible text and key points (each with a verse and an optional explanation)
- Optional fields: extra verses, background, application, prayer, further-reading links and custom quiz questions
- Publish/draft toggle, edit, duplicate, delete, copy share link
- Dashboard stats: attempts, average score, certificates, recent results
- Admin can see all sermons, manage users, reset demo data and export all data as JSON

## Shareable links
- Sermon list: `index.html#sermons`
- One sermon: `index.html#sermon-<id>`
- Quiz: `index.html#quiz-<id>`

## Important limitation
localStorage keeps data in one browser only. A sermon a pastor uploads is visible to members only on that same browser or device. The passwords are plain text for demo use. To use this for a real congregation, move the `db` load/save functions in `js/app.js` to a backend such as Firebase or Supabase. Because the views only read and write the `db` object, that is the only part you need to change.

## Files
- `index.html`: layout, Tailwind theme and components
- `js/app.js`: router, views, notes and quiz generation, PDF export, admin
- `js/seed.js`: test users, 5 sermons (1 draft) and sample quiz results
# sermonnotes
