var userId = 0;
var foundId = 0;

// Send data to app.py and get the answer back
async function send(url, data) {
  var reply = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data || {})
  });
  return await reply.json();
}

async function load(url) {
  var reply = await fetch(url);
  return await reply.json();
}

function get(id) {
  return document.getElementById(id);
}

function openPage(pageId) {
  var pages = document.getElementsByClassName("page");
  for (var i = 0; i < pages.length; i++) {
    pages[i].style.display = "none";
  }
  get(pageId).style.display = "block";
  if (pageId == "loginPage") {
    get(pageId).style.display = "flex";
  }
  get("menu").style.display = "none";
  if (pageId == "booksPage") { showBooks(); }
  if (pageId == "requestsPage") { showRequests(); }
}

function toggleMenu() {
  if (get("menu").style.display == "block") {
    get("menu").style.display = "none";
  } else {
    get("menu").style.display = "block";
  }
}

async function login() {
  var answer = await send("/login", { uname: get("user").value, pwd: get("pass").value, userrole: get("role").value });
  if (!answer.ok) {
    alert("Wrong username, password or role");
    return;
  }
  userId = answer.id;
  get("pass").value = "";
  if (get("role").value == "Admin") {
    get("who").textContent = get("user").value + " (ID " + userId + ")";
    get("topBar").style.display = "block";
    openPage("booksPage");
  } else {
    get("result").textContent = "Search to see if a book is free.";
    get("sendBtn").style.display = "none";
    openPage("studentPage");
    showMyRequests();
  }
}

function logout() {
  get("topBar").style.display = "none";
  openPage("loginPage");
}

async function signup() {
  var name = get("newUser").value;
  var pass = get("newPass").value;
  if (name == "" || pass == "") {
    alert("Fill all fields");
    return;
  }
  var answer = await send("/signup", { uname: name, pwd: pass, userrole: get("newRole").value });
  if (answer.ok) {
    alert("Account created. Please log in.");
    openPage("loginPage");
  } else {
    alert("Username already taken");
  }
}

async function searchBook() {
  var name = get("sName").value.trim();
  get("sendBtn").style.display = "none";
  if (name == "") {
    alert("Book name is required");
    return;
  }
  var rows = await send("/search", { bookname: name, topic: get("sSubject").value, writer: get("sAuthor").value });
  if (rows.length == 0) {
    get("result").textContent = "Sorry, this book is not in the library.";
  } else if (rows[0][2] == "Issued") {
    get("result").textContent = "Sorry, this book is already issued to someone.";
  } else {
    foundId = rows[0][0];
    get("result").textContent = "Congrats, you can have this book: " + rows[0][1];
    get("sendBtn").style.display = "inline-block";
  }
}

async function sendRequest() {
  await send("/sendrequest", { sid: userId, bid: foundId });
  get("sendBtn").style.display = "none";
  get("result").textContent = "Request sent to admin.";
  showMyRequests();
}

async function showMyRequests() {
  var rows = await send("/myrequests", { sid: userId });
  var text = "";
  for (var i = 0; i < rows.length; i++) {
    var status = rows[i][1];
    if (status == "Waiting") { status = "Pending (book not available now)"; }
    text += "<p>" + rows[i][0] + ": " + status + "</p>";
  }
  get("myRequests").innerHTML = text || "No requests yet.";
}

async function showBooks() {
  var rows = await load("/books");
  var text = "";
  for (var i = 0; i < rows.length; i++) {
    var b = rows[i];
    text += "<tr><td>" + b[0] + "</td><td>" + b[1] + "</td><td>" + b[2] + "</td><td>" + b[3] +
      "</td><td>" + b[4] + "</td><td><button onclick='deleteBook(" + b[0] + ")'>Delete</button></td></tr>";
  }
  get("bookRows").innerHTML = text;
}

async function deleteBook(id) {
  var answer = await send("/deletebook", { bid: id });
  if (!answer.ok) {
    alert("This book is issued, so it cannot be deleted");
  }
  showBooks();
}

function addBook() {
  get("newRow").style.display = "table-row";
  get("saveBtn").style.display = "inline-block";
}

async function saveBook() {
  var name = get("aName").value;
  var author = get("aAuthor").value;
  var subject = get("aSubject").value;
  if (name == "" || author == "" || subject == "") {
    alert("Fill all fields");
    return;
  }
  await send("/addbook", { bookname: name, writer: author, topic: subject });
  get("aName").value = "";
  get("aAuthor").value = "";
  get("aSubject").value = "";
  get("newRow").style.display = "none";
  get("saveBtn").style.display = "none";
  showBooks();
}

async function showRequests() {
  var rows = await load("/requests");
  var text = "";
  for (var i = 0; i < rows.length; i++) {
    var r = rows[i];
    text += "<tr><td><input type='radio' name='req' value='" + r[0] + "'></td><td>" + r[1] +
      "</td><td>" + r[2] + "</td><td>" + r[3] + "</td></tr>";
  }
  get("requestRows").innerHTML = text || "<tr><td colspan='4'>No requests</td></tr>";
  get("panel").innerHTML = "";
}

async function viewIssued() {
  var chosen = document.querySelector("input[name='req']:checked");
  if (chosen == null) {
    alert("Select a request first");
    return;
  }
  var id = Number(chosen.value);
  var answer = await send("/check", { rid: id });
  if (answer.free) {
    get("panel").innerHTML = "<p>This book is available.</p><button onclick='issueBook(" + id + ")'>Issue to user</button>";
  } else {
    get("panel").innerHTML = "<p>This book is issued to someone.</p><button onclick='setPending(" + id + ")'>Tell student it is pending</button>";
  }
}

async function issueBook(id) {
  await send("/issue", { rid: id });
  showRequests();
}

async function setPending(id) {
  await send("/pending", { rid: id });
  alert("Student will see this message");
}
