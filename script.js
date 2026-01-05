// When the page loads, check if the user is logged in (check for the token)
// window.onload = function () {
//   checkLoginStatus();

//   // Attach logout event listener if the button exists
//   const logoutBtn = document.getElementById('logout-btn');
//   if (logoutBtn) {
//     logoutBtn.addEventListener('click', logout);
//   }
// };

// // Check if the user is logged in
// function checkLoginStatus() {
//   const token = localStorage.getItem('token');
//   const user = JSON.parse(localStorage.getItem('user'));

//   if (token && user && user.name) {
//     const userNameEl = document.getElementById("user-name");
//     if (userNameEl) {
//       userNameEl.textContent = `Welcome To ShopEase, ${user.name}`;
//     }

//     const logoutBtn = document.getElementById("logout-btn");
//     if (logoutBtn) logoutBtn.style.display = 'inline-block';

//     const ordersLink = document.getElementById("orders-link");
//     if (ordersLink) ordersLink.style.display = 'inline-block';

//     const userGreeting = document.getElementById("userGreeting");
//     if (userGreeting) {
//       userGreeting.textContent = `Hello, ${user.name}!`;
//     }
//   } else {
//     const logoutBtn = document.getElementById("logout-btn");
//     if (logoutBtn) logoutBtn.style.display = 'none';

//     const ordersLink = document.getElementById("orders-link");
//     if (ordersLink) ordersLink.style.display = 'none';

//     const userNameEl = document.getElementById("user-name");
//     if (userNameEl) {
//       userNameEl.textContent = "Welcome To ShopEase";
//     }

//     const userGreeting = document.getElementById("userGreeting");
//     if (userGreeting) userGreeting.textContent = '';
//   }
// }

// Handle Login Form Submission
async function login(event) {
  event.preventDefault();
  const name = document.getElementById('name').value;
  const password = document.getElementById('password').value;

  const response = await fetch('/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, password })
  });

  const data = await response.json();
  if (data.success) {
    localStorage.setItem('token', data.token);
    // Assuming the backend sends user data like { name, email }
    localStorage.setItem('user', JSON.stringify(data.user));
    checkLoginStatus();
  }else {
    alert(data.message);
  }
}

// Handle Logout
// function logout() {
//   localStorage.removeItem('token');
//   localStorage.removeItem('user');
//   checkLoginStatus();
// }
//-------------------------------------------------------------------------------------------------------

document.addEventListener("DOMContentLoaded", async () => {
  const logoutBtn = document.getElementById("logout-btn");
  const userGreeting = document.getElementById("userGreeting");
  const signupHeading = document.getElementById("signupLink");

  try {
    const res = await fetch("/user-info");
    const data = await res.json();

    if (data.loggedIn) {
      userGreeting.textContent = `Hello, ${data.name}!`;
      logoutBtn.style.display = "inline-block";
      signupHeading.textContent = ""; // Clear default message
    } else {
      // If not logged in, show the welcome message in the signupLink h2
      signupHeading.textContent = "Welcome to ShopEase";
      logoutBtn.style.display = "none";
    }
  } catch (err) {
    console.error("Error fetching user info:", err);
    signupHeading.textContent = "Welcome to ShopEase";
  }

  logoutBtn.addEventListener("click", async () => {
    const res = await fetch("/logout", { method: "POST" });
    if (res.ok) {
      window.location.reload();
    }
  });
});
function handleSearch() {
  const query = document.getElementById("searchInput").value.trim();
  if (query) {
    window.location.href = `category.html?search=${encodeURIComponent(query)}`;
  }
}

