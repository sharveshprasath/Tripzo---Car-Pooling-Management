import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Shield, Car, CheckCircle, Lock } from 'lucide-react';
import axios from 'axios';

// Configure axios for the whole app
axios.defaults.withCredentials = true;
const API_BASE = "http://localhost:5000";

const Login = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/api/login`, {
        email,
        password
      });

      if (response.data.status === 'otp_required') {
        setStep(2);
      } else if (response.data.status === 'success') {
        const { redirect_url } = response.data;
        navigate(redirect_url);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Login failed. Please check your credentials.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await axios.post(`${API_BASE}/api/verify_login_otp`, {
        otp
      });

      if (response.data.status === 'success') {
        navigate(response.data.redirect_url);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Invalid OTP. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-cinematic-sidebar">
        <div className="sidebar-header" style={{ marginBottom: '4rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <div className="nav-brand" style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--accent-gold)' }}>Trip<span>zo</span></div>
          <div className="logo-track" style={{ position: 'relative', width: '80px', height: '2px', background: '#fff', borderRadius: '4px', overflow: 'visible' }}>
            <div className="logo-car-icon" style={{ position: 'absolute', top: '-11px', left: 0, color: 'var(--accent-gold)', animation: 'rocketLaunch 3s infinite cubic-bezier(0.4, 0, 0.2, 1)' }}>
                <Car size={18} fill="currentColor" />
            </div>
          </div>
        </div>
        
        <div className="auth-feature">
          <div className="icon-box"><Shield size={20} /></div>
          <div>
            <h4 style={{ marginBottom: '0.25rem' }}>Verified Community</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Every member is verified for safe and trusted carpooling experiences.</p>
          </div>
        </div>

        <div className="auth-feature">
          <div className="icon-box"><Car size={20} /></div>
          <div>
            <h4 style={{ marginBottom: '0.25rem' }}>Real-time Tracking</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Live GPS map tracking so you always know where your ride is.</p>
          </div>
        </div>

        <div className="auth-feature">
          <div className="icon-box"><CheckCircle size={20} /></div>
          <div>
            <h4 style={{ marginBottom: '0.25rem' }}>Transparent Pricing</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Distance-based fare calculation. No surprises, no hidden fees.</p>
          </div>
        </div>

        <div className="auth-feature">
          <div className="icon-box"><Lock size={20} /></div>
          <div>
            <h4 style={{ marginBottom: '0.25rem' }}>OTP Security</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Every ride is OTP-verified before it begins. Your safety is priority.</p>
          </div>
        </div>
      </div>

      <div className="auth-content">
        <Link to="/" style={{ position: 'absolute', top: '2.5rem', left: '4rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          ← Back to Home
        </Link>
        
        <div className="auth-card" style={{ marginTop: '2rem' }}>
          <div style={{ marginBottom: '2.5rem', textAlign: 'center' }}>
            <h2 style={{ fontSize: '2.2rem', marginBottom: '0.5rem', fontWeight: '800' }}>Welcome Back</h2>
            <p style={{ color: 'var(--text-muted)' }}>
              {step === 1 ? "Log in to your account to continue" : "Enter the verification code sent to your email"}
            </p>
          </div>

          {error && (
            <div style={{ padding: '1rem', background: 'rgba(255, 0, 0, 0.1)', color: '#ff4444', borderRadius: '8px', marginBottom: '1.5rem', fontSize: '0.85rem', textAlign: 'center', border: '1px solid rgba(255,0,0,0.2)' }}>
              {error}
            </div>
          )}

          <form onSubmit={step === 1 ? handleLogin : handleVerifyOtp}>
            {step === 1 ? (
              <>
                <div style={{ marginBottom: '1.5rem' }}>
                  <label className="form-label" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>EMAIL ADDRESS</label>
                  <input 
                    type="email" 
                    className="form-input" 
                    style={{ background: 'var(--bg-black)' }} 
                    required 
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div style={{ marginBottom: '2.5rem' }}>
                  <label className="form-label" style={{ fontSize: '0.65rem', textTransform: 'uppercase' }}>PASSWORD</label>
                  <input 
                    type="password" 
                    className="form-input" 
                    style={{ background: 'var(--bg-black)' }} 
                    required 
                    placeholder="Your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </>
            ) : (
              <div style={{ marginBottom: '2.5rem' }}>
                <label className="form-label" style={{ fontSize: '0.65rem', textTransform: 'uppercase', textAlign: 'center', display: 'block' }}>OTP CODE</label>
                <input 
                  type="text" 
                  className="form-input" 
                  style={{ background: 'var(--bg-black)', textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.5em' }} 
                  required 
                  placeholder="0000"
                  maxLength="4"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  autoFocus
                />
              </div>
            )}

            <button 
              type="submit" 
              className="btn btn-gold" 
              disabled={loading}
              style={{ width: '100%', padding: '1rem', fontWeight: '700', borderRadius: '8px', opacity: loading ? 0.7 : 1 }}>
              {loading ? "Processing..." : step === 1 ? "Login to Account →" : "Verify Code"}
            </button>
            
            {step === 2 && (
              <button 
                type="button" 
                onClick={() => setStep(1)} 
                style={{ width: '100%', marginTop: '1rem', background: 'transparent', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer' }}>
                Change Email / Back
              </button>
            )}
          </form>

          <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.85rem' }}>
            <span style={{ color: 'var(--text-muted)' }}>New to Tripzo?</span> <Link to="/register" style={{ color: 'var(--accent-gold)', fontWeight: '700' }}>Sign up</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
