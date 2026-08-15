import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';

// Components
import Navbar from './components/Common/Navbar';
import Footer from './components/Common/Footer';
import FloatingChat from './components/Common/FloatingChat';

// Pages
import Home from './pages/Home';
import Flights from './pages/Flights';
import Hotels from './pages/Hotels';
import Buses from './pages/Buses';
import AITripPlanner from './pages/AITripPlanner';
import UserDashboard from './pages/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';
import Login from './pages/Login';
import Register from './pages/Register';
import ResetPassword from './pages/ResetPassword';

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
            
            {/* Navigation Header */}
            <Navbar />
            
            {/* Main Page Layout Container */}
            <main style={{ flex: 1 }}>
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/flights" element={<Flights />} />
                <Route path="/hotels" element={<Hotels />} />
                <Route path="/buses" element={<Buses />} />
                <Route path="/trip-planner" element={<AITripPlanner />} />
                <Route path="/dashboard" element={<UserDashboard />} />
                <Route path="/admin" element={<AdminDashboard />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/reset-password" element={<ResetPassword />} />
              </Routes>
            </main>

            {/* Floating AI Travel Bot */}
            <FloatingChat />

            {/* Sticky/Responsive Footer */}
            <Footer />
            
          </div>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
