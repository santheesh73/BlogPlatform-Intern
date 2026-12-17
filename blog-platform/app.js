import { $, $$, api, closeDialogs, esc, formatDate, message, openDialog, runForm, sessionDialog } from "/shared/ui.js";

const state = { user: null, posts: [], article: null, category: "", editing: null, authAction: null };
const auth = $("#auth");
const editor = $("#post-editor");
let routeCounter = 0;

function byline(post) {
  return `${esc(post.author)} · ${formatDate(post.created_at)}`;
}

const postLink = id => `#post-${id}`;
const postId = () => location.hash.match(/^#post-([1-9][0-9]{0,14})$/)?.[1];

function renderFeed() {
  const feature = state.posts[0];
  $("#featured").innerHTML = feature ? `<article class="featured">
    <div class="featured-content"><span class="tag">${esc(feature.category)}</span>
      <h2><a href="${postLink(feature.id)}">${esc(feature.title)}</a></h2>
      <p>${esc(feature.summary)}</p><div class="byline">${byline(feature)}</div>
    </div><div class="featured-art" aria-hidden="true"></div>
  </article>` : "";
  const search = $("#search").value.trim().toLowerCase();
  const matching = state.posts.filter(post =>
    (!state.category || state.category === post.category) &&
    `${post.title} ${post.summary} ${post.author}`.toLowerCase().includes(search));
  $("#feed").innerHTML = matching.map(post => `<article class="card">
    <span class="tag">${esc(post.category)}</span>
    <h3><a href="${postLink(post.id)}">${esc(post.title)}</a></h3>
    <p>${esc(post.summary)}</p>
    <div class="byline">${byline(post)} · ${post.comment_count} ${post.comment_count === 1 ? "comment" : "comments"}</div>
  </article>`).join("") || "<p>No matching articles.</p>";
  $$("[data-category]").forEach(button => button.setAttribute("aria-pressed", state.category === button.dataset.category));
}

function renderArticle() {
  const post = state.article;
  if (!post) return;
  $("#article-content").innerHTML = `<article>
    <header class="article-heading">
      <span class="tag">${esc(post.category)}</span>
      <h1 tabindex="-1">${esc(post.title)}</h1><p class="deck">${esc(post.summary)}</p>
      <div class="byline">${byline(post)}</div>
      ${post.user_id === state.user?.id ? '<div class="article-actions"><button class="secondary" data-edit>Edit post</button><button class="text-button" data-delete>Delete post</button></div>' : ""}
    </header>
    <div class="article-body">${post.body.split(/\n\s*\n/).map(part => `<p>${esc(part)}</p>`).join("")}</div>
  </article>`;
  $("#comments").hidden = false;
  $("#comment-list").innerHTML = post.comments.map(comment => `<article class="comment">
    <strong>${esc(comment.author)}</strong> <span class="comment-meta">· ${formatDate(comment.created_at)}</span>
    <p>${esc(comment.body)}</p>
    ${comment.user_id === state.user?.id ? `<button class="text-button" data-remove="${comment.id}">Delete comment</button>` : ""}
  </article>`).join("") || "<p>No comments yet.</p>";
  $("#comment-form").hidden = !state.user;
  $("#sign-to-comment").hidden = Boolean(state.user);
}

async function route({ focus = false, refresh = false } = {}) {
  const request = ++routeCounter;
  const id = postId();
  message($("#page-error"));
  $("#home").hidden = Boolean(id);
  $("#article").hidden = !id;
  if (!id) {
    state.article = null;
    try {
      const posts = await api("/blog/posts");
      if (request !== routeCounter) return;
      state.posts = posts;
      renderFeed();
      if (focus) window.scrollTo(0, 0);
    } catch (error) {
      if (request === routeCounter) message($("#page-error"), error.message);
    }
    return;
  }
  if (!refresh) {
    $("#article-content").textContent = "Loading article…";
    $("#comments").hidden = true;
    $("#comment-form").reset();
    message($("[data-error]", $("#comment-form")));
  }
  try {
    const post = await api(`/blog/posts/${id}`);
    if (request !== routeCounter) return;
    state.article = post;
    renderArticle();
    if (focus) {
      window.scrollTo(0, 0);
      $("#article-content h1").focus({ preventScroll: true });
    }
  } catch (error) {
    if (request !== routeCounter) return;
    state.article = null;
    $("#article-content").textContent = "";
    $("#comments").hidden = true;
    message($("#page-error"), error.message);
  }
}

function editPost(post) {
  const form = $("form", editor);
  form.reset();
  message($("[data-error]", form));
  state.editing = post?.id ?? null;
  $("#editor-title").textContent = post ? "Edit post" : "Write a post";
  $('button[type="submit"]', editor).textContent = post ? "Save changes" : "Publish post";
  if (post) {
    for (const key of ["title", "summary", "body", "category"]) form.elements[key].value = post[key];
  }
  openDialog(editor);
}

function setUser(user) {
  state.user = user;
  $("#account").textContent = user ? "Sign out" : "Sign in";
  renderArticle();
  const action = state.authAction;
  state.authAction = null;
  if (user && action === "write") editPost(null);
  if (user && action === "comment") $("#comment-body").focus();
}

const openAuth = sessionDialog(auth, setUser);
closeDialogs();
auth.addEventListener("close", () => { state.authAction = null; });
$("#account").addEventListener("click", async () => {
  if (!state.user) return openAuth();
  try {
    await api("/auth/logout", "POST");
    setUser(null);
    $("#comment-form").reset();
  } catch (error) {
    message($("#page-error"), error.message);
  }
});
$("#write").addEventListener("click", () => {
  if (state.user) editPost(null);
  else {
    state.authAction = "write";
    openAuth();
  }
});
$("#sign-to-comment").addEventListener("click", () => {
  state.authAction = "comment";
  openAuth();
});
$("#search").addEventListener("input", renderFeed);
$("#categories").addEventListener("click", event => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  renderFeed();
});
$("#article-content").addEventListener("click", async event => {
  if (event.target.closest("[data-edit]")) return editPost(state.article);
  if (!event.target.closest("[data-delete]") || !confirm("Delete this article and its comments?")) return;
  try {
    await api(`/blog/posts/${state.article.id}`, "DELETE");
    location.hash = "journal";
    $("#status").textContent = "Article deleted.";
  } catch (error) {
    message($("#page-error"), error.message);
  }
});
$("#comment-list").addEventListener("click", async event => {
  const button = event.target.closest("[data-remove]");
  if (!button || !confirm("Delete this comment?")) return;
  try {
    await api(`/blog/posts/${state.article.id}/comments/${button.dataset.remove}`, "DELETE");
    await route({ refresh: true });
    $("#status").textContent = "Comment deleted.";
  } catch (error) {
    message($("#page-error"), error.message);
  }
});
$("form", editor).addEventListener("submit", event => runForm(event, async data => {
  const id = state.editing;
  const post = await api(id ? `/blog/posts/${id}` : "/blog/posts", id ? "PUT" : "POST", data);
  editor.close();
  if (postId() === String(post.id)) await route({ refresh: true });
  else location.hash = postLink(post.id);
  $("#status").textContent = id ? "Article updated." : "Article published.";
}));
$("#comment-form").addEventListener("submit", event => runForm(event, async data => {
  const id = state.article.id;
  await api(`/blog/posts/${id}/comments`, "POST", data);
  if (postId() !== String(id)) return;
  $("#comment-form").reset();
  await route({ refresh: true });
  $("#status").textContent = "Comment posted.";
}));
window.addEventListener("hashchange", () => route({ focus: true }));
api("/auth/me").then(({ user }) => setUser(user)).catch(error => message($("#page-error"), error.message));
route();
