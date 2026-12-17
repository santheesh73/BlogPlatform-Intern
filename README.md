# The Common Room

**A responsive journal for publishing articles and starting conversations.**

Python 3.10+ · Vanilla JavaScript · SQLite · Responsive CSS

The Common Room combines an editorial reading experience with account-based publishing and comments. Readers can explore public articles, while signed-in authors can publish and maintain their own work through a Python REST API backed by SQLite.

![The Common Room journal homepage with a featured story, topic filters, and article search](docs/images/journal.jpg)

<details>
<summary>Article reader</summary>

![The Common Room article reader showing the story headline, author, summary, and body](docs/images/article.jpg)

</details>

## Features

| Capability | What you can do |
| --- | --- |
| Public journal | Read four original seeded articles without signing in |
| Discovery | Search titles, summaries, and authors and filter by topic |
| Publishing | Create articles with a title, summary, body, and category |
| Author controls | Edit or delete articles owned by the signed-in account |
| Discussion | Comment on articles and delete your own comments |
| Article links | Reopen articles through URL anchors such as `#post-4` |
| Reading experience | Use responsive layouts, readable typography, and keyboard-accessible forms |

## Quick start

Install Python 3.10 or later with SQLite and scrypt support, plus Git to clone the source. The application uses the Python standard library and runs without a package installation or frontend build step.

```sh
git clone https://github.com/santheesh73/BlogPlatform-Intern.git
cd BlogPlatform-Intern
python run.py
```

Open the local application in your browser. On Windows, `py` can replace `python` when using the Python launcher.

[Open The Common Room locally](http://127.0.0.1:8000/blog/)

On the first run, the server creates `projects.sqlite3` in the repository root and initializes the schema and sample content. Later runs reuse that database. Create an account in the app to sign in. Stop the server with **Ctrl+C**.

## Demo walkthrough

1. Browse the featured story, search the feed, or choose a topic.
2. Select **Write a post** and create an account.
3. Enter a title, summary, body, and topic, then publish the article.
4. Open the article to use **Edit post** or **Delete post**.
5. Sign into a second account to leave a comment. Each commenter can remove their own comments.

Topics are **Design**, **Culture**, **Technology**, and **Life**. Article bodies use plain text and paragraph breaks. The article URL preserves the selected post when copied or reopened.

## Architecture

```mermaid
flowchart LR
    Browser[HTML, CSS, JavaScript] -->|JSON over HTTP| API[Python request handler]
    API -->|Parameterized queries| Database[(SQLite)]
    API -->|Session cookie| Browser
```

The frontend and API share one origin. `server.py` handles HTTP, static files, validation, sessions, and database connections. `features.py` contains catalog, order, article, and comment handlers inherited from the shared internship starter. Available frontend folders determine which application routes are enabled in this repository.

### Data model

`posts` belongs to an author in `users`, and `comments` belongs to both a post and a commenter. Deleting a post removes its comments through a cascading foreign key. The API includes author names and comment counts in the article feed.

User accounts contain salted scrypt password hashes. Sessions expire after seven days, store a token hash in SQLite, and use an `HttpOnly` cookie with `SameSite=Lax`. The server validates input and applies ownership or role checks to protected resources.

### Repository layout

```text
BlogPlatform-Intern/
├── run.py                 # Command-line entry point
├── server.py              # HTTP server, sessions, validation, and schema
├── features.py            # Shared application handlers and sample content
├── shared/
│   └── ui.js              # API client, forms, dialogs, and display helpers
├── blog-platform/
│   ├── index.html         # Application markup
│   ├── app.js             # Interaction and rendering logic
│   └── style.css          # Responsive styles
├── docs/images/           # Screenshots used in this README
└── README.md
```

## Configuration

```sh
python run.py --help
python run.py --port 8080 --db ./preview.sqlite3
```

| Argument | Default | Purpose |
| --- | --- | --- |
| `--host` | `127.0.0.1` | Bind address |
| `--port` | `8000` | HTTP port |
| `--db` | `projects.sqlite3` in the repository root | SQLite database location |
| `--secure-cookies` | Disabled | Add the Secure flag when serving through HTTPS |
| `--admin EMAIL` | Unset | Promote an existing account and exit |

Create the parent directory before selecting a database path in another folder. A relative `--db` path is resolved from the current working directory. If the default port is occupied, choose another port and update the browser URL.

## API reference

Requests that change data use `Content-Type: application/json`. Authentication uses the same-origin session cookie. Errors return a JSON object with an `error` message.

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/api/auth/me` | Read the current session |
| POST | `/api/auth/register` | Create an account with name, email, and password |
| POST | `/api/auth/login` | Sign in with email and password |
| POST | `/api/auth/logout` | Clear the current session |
| GET | `/api/blog/posts` | Browse public articles and comment counts |
| POST | `/api/blog/posts` | Publish an article |
| GET | `/api/blog/posts/{id}` | Read an article and its comments |
| PUT | `/api/blog/posts/{id}` | Edit an article as its author |
| DELETE | `/api/blog/posts/{id}` | Delete an article as its author |
| POST | `/api/blog/posts/{id}/comments` | Add a comment |
| DELETE | `/api/blog/posts/{id}/comments/{comment_id}` | Delete your own comment |

## Verification

Publish and edit an article, reopen its anchor link, and add a comment from another account. Confirm that the second account cannot edit the article and that each account can delete only its own comments. Delete the article and confirm its comments disappear.

The initial project verification covered API workflows, validation failures, and access control. This repository includes a manual walkthrough for reproducing those checks. The README images were captured from the running application with sample content.

## Running beyond a local demo

The included runtime uses Python's `ThreadingHTTPServer` for local development and review. Public deployment requires a deployment review, HTTPS termination, request and login rate limiting, monitoring, and a persistent database volume with tested backups. Enable `--secure-cookies` when the browser accesses the app over HTTPS.

SQLite database files and their journal files are excluded by `.gitignore`. Preserve the selected database between restarts. Accounts use email as a sign-in identifier. Email verification and password recovery would require additional implementation before a public account service.

### Current behavior

The latest article is featured on the journal homepage. Search and category filters operate on the loaded feed. The editor supports plain text. Images in this README are screenshots of the running journal and article reader.


## Author

Built by Santheesh S for the Thiranex Full Stack Development internship.

[GitHub profile](https://github.com/santheesh73)
