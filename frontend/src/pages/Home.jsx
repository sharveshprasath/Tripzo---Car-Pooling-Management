import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, ShieldCheck, Car, Clock } from 'lucide-react';

const Home = () => {
  return (
    <div className="app-container" style={{ flexDirection: 'column' }}>
      <nav className="nav-wrap">
        <div className="nav-brand">Trip<span>zo</span></div>
        <div className="nav-links">
          <Link to="/login" className="btn btn-outline" style={{ padding: '0.4rem 1rem' }}>Log In</Link>
          <Link to="/register" className="btn btn-gold" style={{ padding: '0.4rem 1rem' }}>Sign Up</Link>
        </div>
      </nav>

      <section className="hero">
        <div className="hero-bg"></div>
        <div className="hero-orb"></div>
        <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', display: 'flex', zIndex: 1, position: 'relative' }}>
          <div style={{ flex: 1, paddingRight: '2rem' }}>
            <div className="hero-eyebrow">Smart Mobility</div>
            <h1>Share your journey,<br/><span>halve your costs.</span></h1>
            <p className="hero-sub">
              Experience the neatest, most luxurious carpooling platform for your daily commute. Lower emissions, share costs, and travel with verified professionals.
            </p>
            <div className="hero-actions">
              <Link to="/register" className="btn btn-gold">Get Started</Link>
            </div>

            <div className="hero-stats">
              <div className="stat-item">
                <span className="stat-num">10k+</span>
                <span className="stat-label">Active Users</span>
              </div>
              <div className="stat-item">
                <span className="stat-num">5k+</span>
                <span className="stat-label">Daily Rides</span>
              </div>
              <div className="stat-item">
                <span className="stat-num">100%</span>
                <span className="stat-label">Verified Profiles</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="features" className="features-section" style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '6rem 5%' }}>
        <div className="section-tag">Premium Features</div>
        <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>Why choose us?</h2>
        <p style={{ color: 'var(--text-muted)', maxWidth: '500px' }}>Our platform is designed to provide you with the most seamless and secure carpooling experience.</p>
        
        <div className="feature-grid">
          <div className="feature-card">
            <div className="feature-icon"><MapPin color="var(--accent-gold)" /></div>
            <h3>Smart Routing</h3>
            <p>Our algorithm matches you with drivers on your exact route to minimize detours and save time.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><ShieldCheck color="var(--accent-gold)" /></div>
            <h3>Verified Users</h3>
            <p>Every single user goes through strict identity and vehicle verification for your peace of mind.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><Car color="var(--accent-gold)" /></div>
            <h3>Premium Fleet</h3>
            <p>Travel in comfort. Our drivers maintain their vehicles to top standards ensuring a luxury feel.</p>
          </div>
          <div className="feature-card">
            <div className="feature-icon"><Clock color="var(--accent-gold)" /></div>
            <h3>Real-time Tracking</h3>
            <p>Know exactly where your driver is with our live map tracking functionality.</p>
          </div>
        </div>
      </section>

      <section id="how" className="how-section">
        <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%' }}>
          <div className="section-tag">Process</div>
          <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>How It Works</h2>
          <p style={{ color: 'var(--text-muted)' }}>Get from point A to B in just four simple steps.</p>

          <div className="steps-grid">
            <div className="step-card">
              <div className="step-num">01</div>
              <h4 style={{ marginBottom: '0.75rem' }}>Create Account</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Sign up as a driver or passenger. Verification takes under a minute.</p>
            </div>
            <div className="step-card">
              <div className="step-num">02</div>
              <h4 style={{ marginBottom: '0.75rem' }}>Find a Ride</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Browse available rides by source, destination, and date.</p>
            </div>
            <div className="step-card">
              <div className="step-num">03</div>
              <h4 style={{ marginBottom: '0.75rem' }}>Book & Confirm</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Request your seat. Driver accepts and you receive an OTP via email.</p>
            </div>
            <div className="step-card">
              <div className="step-num">04</div>
              <h4 style={{ marginBottom: '0.75rem' }}>Ride & Track</h4>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Track the driver live on the map. Share OTP to start your verified ride.</p>
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div style={{ maxWidth: '1200px', margin: '0 auto', width: '100%', padding: '0 5%' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '6rem' }}>
            <div>
              <div className="footer-brand">Trip<span style={{ color: 'var(--text-primary)' }}>zo</span></div>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: 1.6 }}>The premium, AI-powered carpooling network designed for verified professionals.</p>
            </div>
            
            <div>
              <h6>Company</h6>
              <div className="footer-links">
                <a href="#">About Us</a>
                <a href="#">Careers</a>
                <a href="#">Press</a>
                <a href="#">Contact</a>
              </div>
            </div>

            <div>
              <h6>Legal</h6>
              <div className="footer-links">
                <a href="#">Terms of Service</a>
                <a href="#">Privacy Policy</a>
                <a href="#">Cookie Policy</a>
                <a href="#">Driver Agreement</a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <div>&copy; 2026 Tripzo. All rights reserved.</div>
            <div>Built with React & Python</div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Home;
