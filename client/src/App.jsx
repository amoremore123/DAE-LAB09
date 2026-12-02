import { Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import Footer from "./components/Footer/Footer.jsx";
import Header from "./components/Header/Header.jsx";
import ProtectedRoute from "./components/ProtectedRoute/ProtectedRoute.jsx";
import CartPage from "./pages/CartPage/CartPage.jsx";
import CatalogPage from "./pages/CatalogPage/CatalogPage.jsx";
import CinemaPage from "./pages/CinemaPage/CinemaPage.jsx";
import LoginPage from "./pages/LoginPage/LoginPage.jsx";
import OrdersPage from "./pages/OrdersPage/OrdersPage.jsx";
import ProductDetailPage from "./pages/ProductDetailPage/ProductDetailPage.jsx";
import ProductFormPage from "./pages/ProductFormPage/ProductFormPage.jsx";
import "./styles/index.css";

export default function App() {
  return (
    <>
      <Toaster position="bottom-right" richColors />
      <Header />
      <main id="home">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/orders" element={<ProtectedRoute><OrdersPage /></ProtectedRoute>} />
          <Route path="/products/new" element={<ProtectedRoute staffOnly><ProductFormPage /></ProtectedRoute>} />
          <Route path="/products/:id/edit" element={<ProtectedRoute staffOnly><ProductFormPage /></ProtectedRoute>} />
          <Route path="/cartelera" element={<CinemaPage />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
