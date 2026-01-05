const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const bodyParser = require("body-parser");
const cors = require("cors");
const bcrypt = require("bcrypt");
const session = require("express-session");

// Initialize Express app
const app = express();
const PORT = 3000;
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB connection
mongoose.connect('mongodb://localhost:27017/shopease', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
  .then(() => {
    console.log('Connected to MongoDB');
  })
  .catch((error) => {
    console.error('Error connecting to MongoDB', error);
  });

// ✅ Session Middleware
app.use(
  session({
    secret: "super-secret-key", // Change this to a strong secret
    resave: false,
    saveUninitialized: true,
    cookie: { secure: false }, // Use `true` for HTTPS in production
  })
);

// Define the Product Schema for MongoDB
const productSchema = new mongoose.Schema({
  ProductName: String,
  price: Number,
  category: String,
  Description: String,
  ProductBrand: String,
  Gender_Target: String,
  imageUrl: String
});


// Create the Product model
const Product = mongoose.model('Product', productSchema);

// Serve static files (your HTML, CSS, JS files)
app.use(express.static(path.join(__dirname, 'public')));

// Route for the Home page (index.html)
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Route for the Category page
app.get('/category', async (req, res) => {
  const category = req.query.category;  // Get category from URL parameter

  try {
    // Fetch products for the specific category from MongoDB
    const products = await Product.find({ category: category });

    if (products.length > 0) {
      res.json(products);  // Send the products data as JSON
    } else {
      res.status(404).send({ error: "No products found in this category" });
    }
  } catch (error) {
    res.status(500).send({ error: "Error fetching products from database" });
  }
});

const userSchema = new mongoose.Schema({
  name: String,
  mobile: String,
  email: String,
  address: { type: String, unique: true },
  password: String,
  totalCartPrice: {
    type: Number,
    default: 0
  }
});


const User = mongoose.model("User", userSchema);

// Signup Route
app.post("/signup", async (req, res) => {
  try {
    console.log("Received signup request:", req.body); // 🔍 Log incoming data

    const { name, mobile, email, address, password } = req.body;

    if (!name || !mobile || !email || !address || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    const existingUser = await User.findOne({ address });
    if (existingUser) {
      return res.status(400).json({ message: "User already exists!" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new User({
      name,
      mobile,
      email,
      address,
      password: hashedPassword
    });

    await newUser.save();
    res.status(201).json({ message: "User registered successfully!" });

  } catch (error) {
    console.error("Error during signup:", error); // 🪵 Log the actual error
    res.status(500).json({ message: "Internal server error" });
  }
});

// LOGIN ROUTE (Using session-based authentication)
app.post("/login", async (req, res) => {
  try {
    const { name, password } = req.body;
    if (!name || !password) {
      return res.status(400).json({ message: "Missing name or password" });
    }

    const user = await User.findOne({ name });
    if (!user) return res.status(401).json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ message: "Invalid password" });

    // Store user info in session
    req.session.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      address: user.address
    };

    res.status(200).json({ success: true, message: "Login successful!" });
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});
app.get("/user-info", (req, res) => {
  if (req.session.user) {
    res.json({ loggedIn: true, name: req.session.user.name });
  } else {
    res.json({ loggedIn: false });
  }
});

// LOGOUT ROUTE
app.post("/logout", (req, res) => {
  req.session.destroy((err) => {
    if (err) {
      return res.status(500).json({ message: "Failed to log out" });
    }
    res.status(200).json({ message: "Logged out successfully" });
  });
});
const cartSchema = new mongoose.Schema({
  email: String,
  product: Object,
  quantity: Number
});

const orderSchema = new mongoose.Schema({
  deliveryAddress: String,
  paymentMethod: String,
  items: Array, // Array of items in the cart
  totalAmount: Number,
  email: String, // Reference to the user's email
  datePlaced: { type: Date, default: Date.now }
});

const Cart = mongoose.model('Cart', cartSchema);
const Order = mongoose.model('Order', orderSchema);
app.get('/me', (req, res) => {
  if (!req.session.user) return res.status(401).json({ message: "Not logged in" });
  res.json(req.session.user);
});

// ✅ Add to Cart
app.post('/add-to-cart', async (req, res) => {
  const { product, quantity } = req.body;
  const user = req.session.user;
  if (!user) return res.status(401).json({ message: "Please login first" });

  await Cart.create({ email: user.email, product, quantity });
  res.json({ message: "Added to cart", success: true });
});

// ✅ Get Cart Items
app.get('/cart', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json([]);

  const cartItems = await Cart.find({ email: user.email });
  res.json(cartItems.map(item => ({
    ...item.product,
    _id: item._id,
    quantity: item.quantity
  })));
});

// ✅ Remove Item from Cart
app.post('/remove-from-cart', async (req, res) => {
  const user = req.session.user;
  const { productId } = req.body;
  if (!user) return res.status(401).json({ message: "Login required" });

  await Cart.deleteOne({ _id: productId, email: user.email });
  res.json({ message: "Removed from cart" });
});

// ✅ Clear Cart
app.post('/clear-cart', async (req, res) => {
  const user = req.session.user;
  if (!user) return res.status(401).json({ message: "Login required" });

  await Cart.deleteMany({ email: user.email });
  res.json({ message: "Cart cleared" });
});

// ✅ Place Order
app.post('/place-order', async (req, res) => {
  const user = req.session.user; // Get the session user
  const { deliveryAddress, paymentMethod, items, totalAmount } = req.body;

  // Ensure user is logged in and email exists in session
  if (!user) {
    return res.status(401).json({ success: false, message: "User is not logged in" });
  }

  // Fetch the email from the session
  const userEmail = user.email; // Access email from session

  console.log("User email from session:", userEmail); // Log the email to verify

  // Check if all required fields are present
  if (!userEmail || !deliveryAddress || !paymentMethod || !items || !totalAmount) {
    return res.status(400).json({ success: false, message: "Missing required fields" });
  }

  try {
    // Create a new order using the Order model
    const newOrder = new Order({
      email: userEmail, // Use the fetched email here
      deliveryAddress,
      paymentMethod,
      items,
      totalAmount,
      datePlaced: new Date()
    });

    await newOrder.save(); // Save the new order to the database
    res.json({ success: true, message: "Order placed successfully" });
  } catch (err) {
    console.error("Server error placing order:", err);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
});
// Serve the orders.html page
app.get('/orders', (req, res) => {
  if (!req.session.email) {
    return res.redirect('/login.html'); // Redirect if user is not logged in
  }
  res.sendFile(__dirname + '/orders.html'); // Send the orders.html page
});

// Route to get orders by email
app.get('/get-orders', async (req, res) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({ success: false, message: "Unauthorized: User not logged in" });
  }

  const userEmail = req.session.user.email;

  try {
    const orders = await Order.find({ email: userEmail });
    res.json({ success: true, orders });
  } catch (err) {
    console.error("Error fetching orders:", err);
    res.status(500).json({ success: false, message: "Server error" });
  }
});
app.post('/submit-payment', async (req, res) => {
  const payment = req.body;
  try {
    await db.collection("payments").insertOne(payment);
    res.json({ success: true, message: "Payment successful!" });
  } catch (err) {
    console.error("Payment Error:", err);
    res.status(500).json({ success: false, message: "Payment failed." });
  }
});
// Assuming Order is your Mongoose model
app.delete("/cancel-order/:orderId", async (req, res) => {
  try {
    const { orderId } = req.params;
    await Order.findByIdAndDelete(orderId);
    res.json({ success: true });
  } catch (err) {
    console.error("Error deleting order:", err);
    res.json({ success: false, message: "Could not cancel order" });
  }
});

app.get('/search', async (req, res) => {
  const query = req.query.query;
  if (!query) return res.status(400).json({ message: "Missing search query" });

  try {
    const products = await Product.find({
      $or: [
        { ProductName: { $regex: query, $options: 'i' } },
        { ProductBrand: { $regex: query, $options: 'i' } },
        { Description: { $regex: query, $options: 'i' } }
      ]
    });

    res.json(products);
  } catch (err) {
    console.error("Search failed:", err);
    res.status(500).json({ message: "Internal server error" });
  }
});

// ---------------------------------------------------------------------------------------Admin login
// ✅ Admin Schema & Model
const adminSchema = new mongoose.Schema({
  adminname: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

const Admin = mongoose.model("Admin", adminSchema);

// ✅ Admin Login Route
app.post("/adminlogin", async (req, res) => {
 const { adminname, password } = req.body;
 
     if (!adminname || !password) {
         return res.status(400).json({ error: "Please fill all fields" });
     }
 
     try {
         // ✅ Fix: Use the correct model name
         const admin = await Admin.findOne({ adminname });
 
         if (!admin) {
             console.log("❌ Admin not found in database");
             return res.status(400).json({ error: "Admin not found" });
         }
 
         if (admin.password !== password) {
             console.log("❌ Incorrect password");
             return res.status(400).json({ error: "Invalid password" });
         }
 
         req.session.adminname = admin.adminname;
         console.log("✅ Login successful!");
         res.json({ success: true, message: "Login successful", redirect: "/adminhome.html" });
 
     } catch (err) {
         console.error("❌ Server error:", err);
         res.status(500).json({ error: "Server error" });
     }
});
// ✅ Admin/User Logout Route
app.post("/logout1", (req, res) => {
  req.session.destroy((err) => {
      if (err) {
          console.error("❌ Logout error:", err);
          return res.status(500).json({ success: false, error: "Logout failed" });
      }
      res.clearCookie("connect.sid"); // optional: clear cookie
      res.json({ success: true, message: "Logged out successfully" });
  });
});
// ✅ Get all unique categories
app.get("/api/categories", async (req, res) => {
  try {
    const categories = await Product.distinct("category");
    res.json(categories);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch categories" });
  }
});

// ✅ Get products by category
app.get("/api/products", async (req, res) => {
  const { category } = req.query;
  try {
    const products = await Product.find({ category });
    res.json(products);
  } catch (err) {
    res.status(500).json({ error: "Failed to fetch products" });
  }
});
app.get('/api/orders', async (req, res) => {
  try {
    const orders = await Order.find();
    res.json(orders);
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
});
app.get('/api/users', async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (error) {
    console.error("❌ Error fetching users:", error);
    res.status(500).json({ error: "Failed to fetch users" });
  }
});

// Start the server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
app.get('/session-debug', (req, res) => {
  res.json({ session: req.session });
});