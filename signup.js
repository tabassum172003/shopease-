document.addEventListener("DOMContentLoaded", function () {
    // SIGNUP FORM
    const signupForm = document.getElementById("signupForm");
    if (signupForm) {
      signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();
  
        const formData = new FormData(signupForm);
        const data = Object.fromEntries(formData.entries());
  
        try {
          const res = await fetch("/signup", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
          });
  
          const result = await res.json();
          alert(result.message);
        } catch (err) {
          console.error("Signup Error:", err);
          alert("Signup failed. Check console for details.");
        }
      });
    }
  
    // LOGIN FORM
    const loginForm = document.getElementById("loginForm");
    if (loginForm) {
      loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();
  
        const formData = new FormData(loginForm);
        const data = Object.fromEntries(formData.entries());
  
        try {
          const res = await fetch("/login", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
          });
  
          const result = await res.json();
          alert(result.message);
  
          if (result.success) {

  localStorage.setItem("user", JSON.stringify({ name: data.name, email: data.email }));
  window.location.href = "/index.html";

          }
        } catch (err) {
          console.error("Login Error:", err);
          alert("Login failed. See console.");
        }
      });
    }
  });
  document.addEventListener("DOMContentLoaded", () => {
    const loginForm = document.getElementById("adminLoginForm");
  
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();
  
      const adminname = loginForm.adminname.value.trim();
      const password = loginForm.password.value;
  
      try {
        const res = await fetch("/adminlogin", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ adminname, password }),
        });
  
        const data = await res.json();
  
        if (data.success) {
          alert("✅ Admin Login successful!");
          window.location.href = "adminhome.html";
        } else {
          alert("❌ " + data.error);
        }
      } catch (error) {
        console.error("Login Error:", error);
        alert("❌ An error occurred during login.");
      }
    });
  });
  
  