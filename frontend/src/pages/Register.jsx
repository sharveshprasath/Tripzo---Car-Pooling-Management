import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  ArrowLeft, 
  Shield, 
  Car, 
  CheckCircle, 
  Lock, 
  ShieldCheck,
  DollarSign,
  MapPin,
  User
} from 'lucide-react';
import axios from 'axios';

axios.defaults.withCredentials = true;
const API_BASE = "http://localhost:5000";

const Register = () => {
  const [step, setStep] = useState(1); // 1: Role, 2: Details, 3: OTP
  const [formData, setFormData] = useState({
    name: '', phone: '', email: '', password: '', role: '', 
    vehicle: '', vehicle_no: '', seats: '4'
  });
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!formData.name || !formData.email || !formData.phone || !formData.password) {
        setError("Please complete all details to continue.");
        return;
    }
    setLoading(true);
    setError('');
    try {
      const resp = await axios.post(`${API_BASE}/api/register`, formData);
      if (resp.data.status === 'otp_sent') setStep(3);
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API_BASE}/api/verify_register_otp`, { otp });
      if (response.data.status === 'success') {
        setShowSuccess(true);
        setTimeout(() => navigate('/login'), 2500);
      }
    } catch (err) {
      setError(err.response?.data?.error || "Invalid OTP. Please try again.");
    }
  };

  return (
    <div className="auth-split-screen">
      {/* Sidebar */}
      <div className="auth-cinematic-sidebar">
        <div className="sidebar-header" style={{ marginBottom: '4rem' }}>
          <div className="nav-brand">Trip<span>zo</span></div>
          <div className="logo-track">
            <div className="logo-car-icon"><Car size={16} fill="currentColor" /></div>
          </div>
        </div>

        <div className="sidebar-features-list">
          <div className="sidebar-feature-item">
            <div className="feature-icon-box" style={{ width: '40px', height: '40px' }}><ShieldCheck size={18} /></div>
            <div className="feature-info">
              <h4 style={{ fontSize: '1rem' }}>Verified Community</h4>
              <p style={{ fontSize: '0.8rem' }}>Safe and trusted carpooling experiences.</p>
            </div>
          </div>
          <div className="sidebar-feature-item">
            <div className="feature-icon-box" style={{ width: '40px', height: '40px' }}><MapPin size={18} /></div>
            <div className="feature-info">
              <h4 style={{ fontSize: '1rem' }}>Real-time Tracking</h4>
              <p style={{ fontSize: '0.8rem' }}>Live GPS map tracking for security.</p>
            </div>
          </div>
          <div className="sidebar-feature-item" style={{ border: 'none' }}>
            <div className="feature-icon-box" style={{ width: '40px', height: '40px' }}><Lock size={18} /></div>
            <div className="feature-info">
              <h4 style={{ fontSize: '1rem' }}>Secure OTP</h4>
              <p style={{ fontSize: '0.8rem' }}>Every ride is verified for your safety.</p>
            </div>
          </div>
        </div>
      </div>

      {/* Form Area */}
      <div className="auth-form-area">
        <div className="luxury-form-container" style={{ maxWidth: '380px' }}>
          
          {/* STEP 1: ROLE SELECTION */}
          {step === 1 && (
            <div className="reveal-section">
               <div style={{ marginBottom: '2.5rem' }}>
                  <Link to="/" style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <ArrowLeft size={14} /> Back to Home
                  </Link>
                  <h1 style={{ fontSize: '2.5rem', fontWeight: '900', letterSpacing: '-0.03em', marginBottom: '0.25rem', color: '#fff' }}>Get Started</h1>
                  <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>Choose your elite role to continue</p>
               </div>

               <div className="selection-tile-grid" style={{ gap: '1rem', marginBottom: '2.5rem' }}>
                  <label className="selection-tile">
                    <input type="radio" name="role" value="user" checked={formData.role === 'user'} onChange={(e) => setFormData({...formData, role: e.target.value})} />
                    <div className="tile-inner">
                        <div className="check-badge" style={{ width: '16px', height: '16px' }}><CheckCircle size={10} /></div>
                        <div className="tile-icon-box" style={{ background: 'transparent', width: 'auto', marginBottom: '4px' }}>
                            <User size={32} />
                        </div>
                        <h3>Passenger</h3>
                        <p style={{ fontSize: '0.7rem' }}>Find & book rides</p>
                    </div>
                  </label>
                  <label className="selection-tile">
                    <input type="radio" name="role" value="carowner" checked={formData.role === 'carowner'} onChange={(e) => setFormData({...formData, role: e.target.value})} />
                    <div className="tile-inner">
                        <div className="check-badge" style={{ width: '16px', height: '16px' }}><CheckCircle size={10} /></div>
                        <div className="tile-icon-box" style={{ background: 'transparent', width: 'auto', marginBottom: '4px' }}>
                            <Car size={32} />
                        </div>
                        <h3>Car Owner</h3>
                        <p style={{ fontSize: '0.7rem' }}>Offer rides & earn</p>
                    </div>
                  </label>
               </div>

               <button className="btn btn-gold" disabled={!formData.role} onClick={() => setStep(2)} style={{ width: '100%', padding: '1.1rem', borderRadius: '12px', fontSize: '1rem', fontWeight: '900', color: '#000' }}>
                  Continue to Details
               </button>

               <div style={{ marginTop: '2rem', textAlign: 'center', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--text-dim)' }}>Have an account?</span> <Link to="/login" style={{ color: 'var(--accent-gold)', fontWeight: '800', marginLeft: '0.5rem' }}>Login</Link>
               </div>
            </div>
          )}

          {/* STEP 2: ACCOUNT DETAILS */}
          {step === 2 && (
            <div className="reveal-section">
               <div style={{ marginBottom: '2.5rem' }}>
                  <button onClick={() => setStep(1)} style={{ color: 'var(--text-dim)', fontSize: '0.85rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '8px', background: 'transparent', border: 'none', cursor: 'pointer' }}>
                    <ArrowLeft size={14} /> Back to Role Selection
                  </button>
                  <h1 style={{ fontSize: '2.5rem', fontWeight: '900', letterSpacing: '-0.03em', marginBottom: '0.25rem', color: '#fff' }}>Account Details</h1>
                  <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem' }}>Fill in your information to join Tripzo</p>
               </div>

               {error && <div className="error-message" style={{ marginBottom: '1.5rem', fontSize: '0.85rem' }}>{error}</div>}

               <div className="form-grid-2" style={{ gap: '1rem', marginBottom: '1.25rem' }}>
                    <div className="form-group-premium">
                        <label style={{ fontSize: '0.65rem' }}>Full Name</label>
                        <input type="text" placeholder="John Doe" className="form-input-premium" style={{ padding: '0.9rem' }} required value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} />
                    </div>
                    <div className="form-group-premium">
                        <label style={{ fontSize: '0.65rem' }}>Phone</label>
                        <input type="tel" placeholder="+91..." className="form-input-premium" style={{ padding: '0.9rem' }} required value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} />
                    </div>
               </div>

               <div className="form-group-premium" style={{ marginBottom: '1.25rem' }}>
                    <label style={{ fontSize: '0.65rem' }}>Email Address</label>
                    <input type="email" placeholder="you@example.com" className="form-input-premium" style={{ padding: '0.9rem' }} required value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} />
               </div>

               <div className="form-group-premium" style={{ marginBottom: '1.5rem' }}>
                    <label style={{ fontSize: '0.65rem' }}>Password</label>
                    <input type="password" placeholder="Create password" className="form-input-premium" style={{ padding: '0.9rem' }} required value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} />
               </div>

               {formData.role === 'carowner' && (
                 <div className="reveal-section" style={{ marginBottom: '1.5rem', padding: '1.25rem', background: 'rgba(212,175,55,0.03)', border: '1px solid rgba(212,175,55,0.1)', borderRadius: '16px' }}>
                    <div className="section-label-premium" style={{ fontSize: '0.65rem', marginBottom: '1rem' }}>Vehicle Information</div>
                    <div className="form-grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                        <div className="form-group-premium">
                            <label style={{ fontSize: '0.65rem' }}>Car Model</label>
                            <input type="text" placeholder="e.g. BMW X5" className="form-input-premium" style={{ padding: '0.9rem' }} value={formData.vehicle} onChange={(e) => setFormData({...formData, vehicle: e.target.value})} />
                        </div>
                        <div className="form-group-premium">
                            <label style={{ fontSize: '0.65rem' }}>Seats</label>
                            <input type="number" placeholder="4" className="form-input-premium" style={{ padding: '0.9rem' }} min="1" value={formData.seats} onChange={(e) => setFormData({...formData, seats: e.target.value})} />
                        </div>
                    </div>
                    <div className="form-group-premium">
                        <label style={{ fontSize: '0.65rem' }}>Vehicle No</label>
                        <input type="text" placeholder="TN-01-XX-XXXX" className="form-input-premium" style={{ padding: '0.9rem' }} value={formData.vehicle_no} onChange={(e) => setFormData({...formData, vehicle_no: e.target.value})} />
                    </div>
                 </div>
               )}

               <button className="btn btn-gold" onClick={handleRegister} disabled={loading} style={{ width: '100%', padding: '1.1rem', borderRadius: '12px', fontSize: '1rem', fontWeight: '900', color: '#000', marginBottom: '1.5rem' }}>
                   {loading ? "Initializing..." : "Register Now"}
               </button>
            </div>
          )}

          {/* STEP 3: OTP VERIFY */}
          {step === 3 && (
            <div className="reveal-section" style={{ textAlign: 'center' }}>
               <div style={{ width: '60px', height: '60px', background: 'rgba(212, 175, 55, 0.1)', color: 'var(--accent-gold)', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 2rem' }}>
                  <Lock size={30} />
               </div>
               <h1 style={{ fontSize: '2.2rem', fontWeight: '900', color: '#fff', marginBottom: '0.5rem' }}>Verify OTP</h1>
               <p style={{ color: 'var(--text-dim)', fontSize: '0.9rem', marginBottom: '2.5rem' }}>Code sent to <br/><strong style={{ color: '#fff' }}>{formData.email}</strong></p>
               
               <form onSubmit={handleVerifyOtp} style={{ display: 'grid', gap: '1.5rem' }}>
                  <input 
                    type="text" maxLength="4" className="form-input-premium" placeholder="0 0 0 0"
                    style={{ textAlign: 'center', fontSize: '2rem', letterSpacing: '0.5rem', padding: '1.2rem', borderRadius: '16px' }}
                    value={otp} onChange={(e) => setOtp(e.target.value)} autoFocus
                  />
                  <button type="submit" className="btn btn-gold" style={{ width: '100%', padding: '1.1rem', borderRadius: '14px', fontSize: '1rem', fontWeight: '900', color: '#000' }}>
                    Complete
                  </button>
                  <button type="button" className="btn btn-outline" onClick={() => setStep(2)} style={{ width: 'fit-content', margin: '1rem auto', fontSize: '0.8rem' }}>Edit Details</button>
               </form>
            </div>
          )}

        </div>
      </div>
      {showSuccess && <div className="premium-toast reveal-section" style={{ position: 'fixed', bottom: '2rem', left: '50%', transform: 'translateX(-50%)', background: 'var(--accent-gold)', color: '#000', padding: '1rem 2rem', borderRadius: '12px', fontWeight: '800', boxShadow: '0 10px 40px rgba(212, 175, 55, 0.3)', zIndex: 10000 }}>Welcome to Tripzo!</div>}
    </div>
  );
};

export default Register;
