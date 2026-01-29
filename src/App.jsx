import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useState, useEffect } from "react";
import Home from "./pages/Home";
import FigureList from "./pages/FigureList";
import Header from "./components/Header";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProductDetail from "./pages/ProductDetail";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Profile from "./pages/Profile";
import Orders from "./pages/Orders";
import NotFound from "./pages/NotFound";
import "./App.css";

// Admin Components
import AdminLayout from "./components/admin/AdminLayout";
import Dashboard from "./components/admin/Dashboard";
import ProductManagement from "./components/admin/ProductManagement";
import CategoryManagement from "./components/admin/CategoryManagement";
import UserManagement from "./components/admin/UserManagement";
import OrderManagement from "./components/admin/OrderManagement";

// Component Protected Route
const ProtectedRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  return children;
};

// Component Admin Route (chỉ cho user có role ADMIN)
const AdminRoute = ({ children, user }) => {
  const token = localStorage.getItem("token");
  
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  
  // Kiểm tra xem user có role ADMIN không
  const isAdmin = user?.roles?.includes("ROLE_ADMIN");
  
  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

// Component Public Route (chỉ truy cập khi chưa đăng nhập)
const PublicRoute = ({ children }) => {
  const token = localStorage.getItem("token");
  
  if (token) {
    return <Navigate to="/" replace />;
  }
  
  return children;
};

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);

  // Kiểm tra trạng thái đăng nhập khi app khởi động
  useEffect(() => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");
    
    setIsAuthenticated(!!token);
    
    if (savedUser) {
      try {
        const parsedUser = JSON.parse(savedUser);
        setUser(parsedUser);
      } catch (error) {
        console.error("Error parsing user data:", error);
        localStorage.removeItem("user");
        localStorage.removeItem("token");
        setIsAuthenticated(false);
      }
    }
    
    // Lắng nghe sự kiện storage để cập nhật trạng thái đăng nhập
    const handleStorageChange = () => {
      const token = localStorage.getItem("token");
      const savedUser = localStorage.getItem("user");
      
      setIsAuthenticated(!!token);
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch (error) {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  // Hàm để cập nhật trạng thái đăng nhập từ các component con
  const updateAuthStatus = (newUser = null) => {
    const token = localStorage.getItem("token");
    const savedUser = localStorage.getItem("user");
    
    setIsAuthenticated(!!token);
    
    if (newUser) {
      setUser(newUser);
      // Lưu user vào localStorage để duy trì đăng nhập
      localStorage.setItem("user", JSON.stringify(newUser));
    } else if (savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch (error) {
        setUser(null);
      }
    } else {
      setUser(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setIsAuthenticated(false);
    setUser(null);
  };

  return (
    <BrowserRouter>
      <Routes>
        {/* Public routes với Header */}
        <Route path="/*" element={
          <>
            <Header 
              isAuthenticated={isAuthenticated} 
              user={user}
              updateAuthStatus={updateAuthStatus}
              onLogout={handleLogout}
            />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/figures" element={<FigureList />} />
              <Route path="/product/:id" element={<ProductDetail />} />
              <Route path="/forgot-password" element={<div>Forgot Password Page</div>} />
              <Route path="/terms" element={<div>Terms Page</div>} />
              <Route path="/privacy" element={<div>Privacy Page</div>} />
              
              {/* Auth routes - chỉ truy cập khi chưa đăng nhập */}
              <Route path="/login" element={
                <PublicRoute>
                  <Login updateAuthStatus={updateAuthStatus} />
                </PublicRoute>
              } />
              <Route path="/register" element={
                <PublicRoute>
                  <Register updateAuthStatus={updateAuthStatus} />
                </PublicRoute>
              } />
              
              {/* Protected routes - chỉ truy cập khi đã đăng nhập */}
              <Route path="/cart" element={
                <ProtectedRoute>
                  <Cart />
                </ProtectedRoute>
              } />
              <Route path="/checkout" element={
                <ProtectedRoute>
                  <Checkout />
                </ProtectedRoute>
              } />
              <Route path="/profile" element={
                <ProtectedRoute>
                  <Profile updateAuthStatus={updateAuthStatus} />
                </ProtectedRoute>
              } />
              <Route path="/orders" element={
                <ProtectedRoute>
                  <Orders />
                </ProtectedRoute>
              } />
              
              {/* 404 */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </>
        } />
        
        {/* Admin routes - Layout riêng không có Header chính */}
        <Route path="/admin/*" element={
          <AdminRoute user={user}>
            <AdminLayout user={user} onLogout={handleLogout} />
          </AdminRoute>
        }>
          <Route index element={<Dashboard />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="products" element={<ProductManagement />} />
          <Route path="categories" element={<CategoryManagement />} />
          <Route path="users" element={<UserManagement />} />
          <Route path="orders" element={<OrderManagement />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;