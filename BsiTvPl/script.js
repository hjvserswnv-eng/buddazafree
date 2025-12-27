// KONFIG
const STORAGE_KEY_MOVIES = "wojtekflix_movies";
const STORAGE_KEY_USERS = "wojtekflix_users";
const STORAGE_KEY_CURRENT_USER = "wojtekflix_current_user";
const STORAGE_KEY_LIKES = "wojtekflix_likes";

const ADMIN_EMAIL = "WOJTEK22@GMAIL.COM";
const ADMIN_PASS = "WOJTECZI22";

// FILMY
const defaultMovies = [
  {
    id: "1gWCAQimIu8Tc9Axf_YxnmEbyjIMlhwJR",
    title: "ROZPOCZĘCIE DEYLI",
    desc: "Start serii / projektu – rozpoczęcie deyli.",
    thumb: ""
  },
  {
    id: "1jsZXIT6PT6_6nIvvzYBDy58qZchRCTP2",
    title: "Jak kupiłęm lAMBORGHINI hURACAN 1500 KONI",
    desc: "Historia zakupu Lamborgini Huracan 1500 koni.",
    thumb: ""
  },
  {
    id: "1FpLEQh3UCgl8MJZgoeiMlpTXlKjIHCRc",
    title: "POLSKA vs KLĄTWA RX7",
    desc: "Pojedynek: Polska kontra klątwa RX7.",
    thumb: ""
  }
];

function loadMovies() {
  const saved = localStorage.getItem(STORAGE_KEY_MOVIES);
  return saved ? JSON.parse(saved) : defaultMovies;
}

function saveMovies(list) {
  localStorage.setItem(STORAGE_KEY_MOVIES, JSON.stringify(list));
}

let movies = loadMovies();

// LAJKI
function loadLikes() {
  const raw = localStorage.getItem(STORAGE_KEY_LIKES);
  return raw ? JSON.parse(raw) : {};
}

function saveLikes(obj) {
  localStorage.setItem(STORAGE_KEY_LIKES, JSON.stringify(obj));
}

let likes = loadLikes();

// PLAYER
function extractDriveID(input) {
  if (input.includes("drive.google.com")) {
    const match = input.match(/\/d\/(.*?)\//);
    return match ? match[1] : input;
  }
  return input;
}

function driveURL(id) {
  return "https://drive.google.com/file/d/" + id + "/preview";
}

const player = document.getElementById("player");
const playerTitle = document.getElementById("player-title");
const playerDesc = document.getElementById("player-desc");
const likeBtn = document.getElementById("like-btn");
const likeCountEl = document.getElementById("like-count");

let currentMovie = null;

function updateLikeCount(movieId) {
  const count = likes[movieId] ? likes[movieId].count : 0;
  likeCountEl.textContent = count;
}

function playMovie(movie) {
  currentMovie = movie;
  player.src = driveURL(movie.id);
  playerTitle.textContent = movie.title;
  playerDesc.textContent = movie.desc;
  updateLikeCount(movie.id);
}

likeBtn.onclick = function () {
  const user = getCurrentUser();
  if (!user) {
    alert("Musisz być zalogowany, aby polubić film.");
    return;
  }
  if (!currentMovie) return;

  const movieId = currentMovie.id;
  if (!likes[movieId]) {
    likes[movieId] = { count: 0, users: [] };
  }

  if (likes[movieId].users.indexOf(user.email) !== -1) {
    alert("Już polubiłeś ten film.");
    return;
  }

  likes[movieId].count += 1;
  likes[movieId].users.push(user.email);
  saveLikes(likes);
  updateLikeCount(movieId);
};

// RENDER FILMÓW
function renderMovies() {
  const grid = document.getElementById("movie-grid");
  grid.innerHTML = "";

  for (let i = 0; i < movies.length; i++) {
    const m = movies[i];

    const div = document.createElement("div");
    div.className = "movie";

    const img = document.createElement("img");
    img.src = m.thumb || "https://via.placeholder.com/300x150/111/fff?text=FILM";

    const title = document.createElement("div");
    title.className = "movie-title";
    title.textContent = m.title;

    div.appendChild(img);
    div.appendChild(title);

    div.onclick = () => playMovie(m);

    grid.appendChild(div);
  }
}

renderMovies();
playMovie(movies[0]);

// ADMIN PANEL
const adminPanel = document.getElementById("admin-panel");
const openAdminBtn = document.getElementById("admin-btn");
const closeAdmin = document.getElementById("close-admin");

openAdminBtn.onclick = () => {
  adminPanel.classList.remove("hidden");
  renderAdminList();
};

closeAdmin.onclick = () => adminPanel.classList.add("hidden");

function renderAdminList() {
  const box = document.getElementById("admin-list");
  box.innerHTML = "";

  movies.forEach((m, i) => {
    const likeCount = likes[m.id] ? likes[m.id].count : 0;

    const div = document.createElement("div");
    div.style.marginBottom = "10px";

    div.innerHTML = `
      <b>${m.title}</b><br>
      <small>${m.id}</small><br>
      <small>Polubienia: ${likeCount}</small><br>
      <button onclick="editMovie(${i})">Edytuj</button>
      <button onclick="deleteMovie(${i})">Usuń</button>
    `;

    box.appendChild(div);
  });
}

function deleteMovie(i) {
  const movieId = movies[i].id;
  movies.splice(i, 1);
  saveMovies(movies);

  if (likes[movieId]) {
    delete likes[movieId];
    saveLikes(likes);
  }

  renderMovies();
  renderAdminList();

  if (movies.length > 0) {
    playMovie(movies[0]);
  } else {
    currentMovie = null;
    player.src = "";
    playerTitle.textContent = "";
    playerDesc.textContent = "";
    likeCountEl.textContent = "0";
  }
}

function editMovie(i) {
  const m = movies[i];
  document.getElementById("film-id").value = m.id;
  document.getElementById("film-title").value = m.title;
  document.getElementById("film-desc").value = m.desc;
  document.getElementById("film-thumb").value = m.thumb || "";
}

document.getElementById("admin-form").onsubmit = function (e) {
  e.preventDefault();

  let id = document.getElementById("film-id").value.trim();
  id = extractDriveID(id);

  const title = document.getElementById("film-title").value.trim();
  const desc = document.getElementById("film-desc").value.trim();
  const thumb = document.getElementById("film-thumb").value.trim();

  if (!id || !title) return;

  const existingIndex = movies.findIndex(m => m.id === id);
  const movieObj = { id, title, desc, thumb };

  if (existingIndex >= 0) {
    movies[existingIndex] = movieObj;
  } else {
    movies.push(movieObj);
  }

  saveMovies(movies);
  renderMovies();
  renderAdminList();

  if (currentMovie && currentMovie.id === id) {
    playMovie(movieObj);
  }

  e.target.reset();
};

// AUTH – USERS
function loadUsers() {
  const raw = localStorage.getItem(STORAGE_KEY_USERS);
  return raw ? JSON.parse(raw) : [];
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
}

function setCurrentUser(user) {
  localStorage.setItem(STORAGE_KEY_CURRENT_USER, JSON.stringify(user));
}

function getCurrentUser() {
  const raw = localStorage.getItem(STORAGE_KEY_CURRENT_USER);
  return raw ? JSON.parse(raw) : null;
}

// AUTH UI
const authModal = document.getElementById("auth-modal");
const authBtn = document.getElementById("auth-btn");
const closeAuth = document.getElementById("close-auth");
const loginTab = document.getElementById("login-tab");
const registerTab = document.getElementById("register-tab");
const loginView = document.getElementById("login-view");
const registerView = document.getElementById("register-view");
const adminMainBtn = document.getElementById("admin-btn");
const logoutBtn = document.getElementById("logout-btn");

authBtn.onclick = () => authModal.classList.remove("hidden");
closeAuth.onclick = () => authModal.classList.add("hidden");

authModal.addEventListener("click", e => {
  if (e.target === authModal) authModal.classList.add("hidden");
});

loginTab.onclick = () => {
  loginTab.classList.add("active");
  registerTab.classList.remove("active");
  loginView.classList.remove("hidden");
  registerView.classList.add("hidden");
};

registerTab.onclick = () => {
  loginTab.classList.remove("active");
  registerTab.classList.add("active");
  loginView.classList.add("hidden");
  registerView.classList.remove("hidden");
};

// LOGOWANIE
document.getElementById("login-form").onsubmit = function (e) {
  e.preventDefault();

  const email = document.getElementById("login-email").value.trim();
  const pass = document.getElementById("login-password").value.trim();
  const msg = document.getElementById("login-msg");

  const users = loadUsers();
  const found = users.find(
    u => u.email.toLowerCase() === email.toLowerCase() && u.pass === pass
  );

  if (!found) {
    msg.textContent = "Błędny email lub hasło.";
    msg.className = "auth-msg err";
    return;
  }

  setCurrentUser(found);
  msg.textContent = "Zalogowano.";
  msg.className = "auth-msg ok";

  authBtn.classList.add("hidden");
  logoutBtn.classList.remove("hidden");

  if (
    email.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    pass === ADMIN_PASS
  ) {
    adminMainBtn.classList.remove("hidden");
  } else {
    adminMainBtn.classList.add("hidden");
  }

  setTimeout(() => authModal.classList.add("hidden"), 800);
};

// REJESTRACJA
document.getElementById("register-form").onsubmit = function (e) {
  e.preventDefault();

  const email = document.getElementById("register-email").value.trim();
  const pass = document.getElementById("register-password").value.trim();
  const msg = document.getElementById("register-msg");

  const users = loadUsers();
  const exists = users.some(u => u.email.toLowerCase() === email.toLowerCase());

  if (exists) {
    msg.textContent = "Konto z tym mailem już istnieje.";
    msg.className = "auth-msg err";
    return;
  }

  const newUser = { email, pass };
  users.push(newUser);
  saveUsers(users);

  msg.textContent = "Konto utworzone.";
  msg.className = "auth-msg ok";

  setTimeout(() => loginTab.click(), 800);
};

// WYLOGOWANIE
logoutBtn.onclick = () => {
  localStorage.removeItem(STORAGE_KEY_CURRENT_USER);

  logoutBtn.classList.add("hidden");
  authBtn.classList.remove("hidden");
  adminMainBtn.classList.add("hidden");

  alert("Wylogowano.");
};

// AUTO-LOGIN
const currentUser = getCurrentUser();

if (currentUser) {
  authBtn.classList.add("hidden");
  logoutBtn.classList.remove("hidden");

  if (
    currentUser.email.toLowerCase() === ADMIN_EMAIL.toLowerCase() &&
    currentUser.pass === ADMIN_PASS
  ) {
    adminMainBtn.classList.remove("hidden");
  } else {
    adminMainBtn.classList.add("hidden");
  }
} else {
  authBtn.classList.remove("hidden");
  logoutBtn.classList.add("hidden");
  adminMainBtn.classList.add("hidden");
}
