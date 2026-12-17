# The Common Room · Blog Platform with Comments

The Common Room is a responsive journal with public articles, author accounts, post publishing, and comments. Its layout and original sample articles are included in the package.

## Run locally

In the folder containing `run.py`, run `python run.py` with Python 3.10 or later. Open [The Common Room](http://127.0.0.1:8000/blog/) in Chrome. No external packages are required. The server creates and seeds a local SQLite database on startup.

## Try it

- Browse the seeded articles, search the feed, or filter by topic.
- Select **Write a post** and create an account. Set the title, topic, summary, and article text, then publish.
- Open the article to edit or delete it. Article anchors can be copied and reopened.
- Use a second account to comment on an article. Each account can delete its own comments. Only the author can edit or delete their article.

The HTML and JavaScript frontend uses Python REST endpoints for posts, comments, and authentication. SQLite stores the data. Deleting a post deletes its comments as part of the same transaction.
