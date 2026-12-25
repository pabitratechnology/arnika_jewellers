import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShieldCheck, KeyRound, Mail, Eye, EyeOff } from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';
import { useCartStore } from '../store/useCartStore';

const DEMO_ACCOUNTS = [
  { label: 'Customer', email: 'customer@arnika-demo.com', pass: 'Customer@2026', dest: '/customer' },
  { label: 'Super Admin', email: 'superadmin@arnika-demo.com', pass: 'SuperAdmin@2026', dest: '/admin' },
  { label: 'Admin', email: 'admin@arnika-demo.com', pass: 'Admin@2026', dest: '/admin' },
  { label: 'Store Manager', email: 'manager@arnika-demo.com', pass: 'Manager@2026', dest: '/manager' },
  { label: 'Employee', email: 'employee@arnika-demo.com', pass: 'Employee@2026', dest: '/employee' },
  { label: 'Warehouse', email: 'warehouse@arnika-demo.com', pass: 'Warehouse@2026', dest: '/warehouse' },
  { label: 'Delivery', email: 'delivery@arnika-demo.com', pass: 'Delivery@2026', dest: '/delivery' },
];

export function LoginPage() {
  const navigate = useNavigate();
  const setAuth = useAuthStore((s) => s.setAuth);
  const { fetchCart, fetchWishlist } = useCartStore();

  const [mode, setMode] = useState<'password' | 'otp' | 'forgot'>('password');
  const [forgotMethod, setForgotMethod] = useState<'otp' | 'previous'>('otp');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [previousPassword, setPreviousPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  const completeLogin = async (data: { user: Parameters<typeof setAuth>[0]; accessToken: string; refreshToken: string }, dest?: string) => {
    setAuth(data.user, data.accessToken, data.refreshToken);
    await Promise.all([fetchCart(), fetchWishlist()]);
    if (dest) return navigate(dest);
    const roles = data.user.roles;
    if (roles.includes('super_admin') || roles.includes('admin')) return navigate('/admin');
    if (roles.includes('store_manager')) return navigate('/manager');
    if (roles.includes('warehouse_manager')) return navigate('/warehouse');
    if (roles.includes('employee')) return navigate('/employee');
    if (roles.includes('delivery')) return navigate('/delivery');
    navigate('/customer');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      if (mode === 'password') {
        const { data } = await api.post('/auth/login', { identifier, password });
        await completeLogin(data.data);
      } else if (mode === 'otp') {
        if (!otpSent) {
          const { data } = await api.post('/auth/otp/send', { target: identifier, channel: 'email', purpose: 'login' });
          setOtpSent(true);
          if (data.devOtpPreview) setDevOtp(data.devOtpPreview);
        } else {
          const { data } = await api.post('/auth/otp/verify', { target: identifier, otp, purpose: 'login' });
          await completeLogin(data.data);
        }
      } else if (mode === 'forgot') {
        if (forgotMethod === 'otp') {
          if (!otpSent) {
            const { data } = await api.post('/auth/otp/send', { target: identifier, channel: 'email', purpose: 'reset_password' });
            setOtpSent(true);
            if (data.devOtpPreview) setDevOtp(data.devOtpPreview);
          } else {
            if (newPassword !== confirmNewPassword) return setError('New passwords do not match.');
            await api.post('/auth/reset-password', { email: identifier, otp, newPassword });
            setSuccessMsg('Password reset via Email OTP. Please sign in.');
            setMode('password');
            setOtpSent(false);
          }
        } else {
          if (newPassword !== confirmNewPassword) return setError('New passwords do not match.');
          await api.post('/auth/change-password-with-previous', { email: identifier, previousPassword, newPassword });
          setSuccessMsg('Password updated using previous password. Please sign in.');
          setMode('password');
        }
      }
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Action failed');
    }
  };

  const quickDemoLogin = async (email: string, pass: string, dest: string) => {
    try {
      const { data } = await api.post('/auth/login', { identifier: email, password: pass });
      await completeLogin(data.data, dest);
    } catch {
      setError('Demo login failed');
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#FBF8F2] py-10 px-4 flex items-center justify-center">
      <div className="max-w-5xl w-full bg-white border border-[#E8E7DF] shadow-xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-[4px]">
        {/* Left Editorial Panel */}
        <div className="lg:col-span-5 bg-[#092522] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <img src="/images/hero-arnika.jpg" alt="Arnika" className="absolute inset-0 w-full h-full object-cover opacity-25" />
          <div className="relative z-10 space-y-4">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#E4D2B0]">Arnika Concierge</p>
            <h2 className="font-serif text-4xl text-white leading-tight">Welcome Back to Arnika</h2>
            <p className="text-xs text-[#D8E6DF]/85 leading-relaxed">
              Access your saved creations, insured order tracking, printable GST invoices, and exclusive patron privileges.
            </p>
          </div>
          <div className="relative z-10 space-y-3 pt-8 border-t border-white/15 text-xs text-[#D8E6DF]">
            <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#B99A62]" /> JWT &amp; Refresh Token Rotation</p>
            <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#B99A62]" /> Email OTP &amp; Previous-Password Recovery</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
          <div>
            <p className="text-[10px] uppercase tracking-[0.22em] text-[#B99A62]">Secure Portal</p>
            <h1 className="font-serif text-3xl text-[#0B4A44]">
              {mode === 'forgot' ? 'Recover Your Password' : 'Sign In'}
            </h1>
          </div>

          {/* Mode Tabs */}
          <div className="flex border border-[#E8E7DF] text-[11px]">
            <button type="button" onClick={() => { setMode('password'); setOtpSent(false); setError(''); }} className={`flex-1 py-2.5 uppercase tracking-wider ${mode === 'password' ? 'bg-[#0B4A44] text-white' : 'text-[#3C3C3C]'}`}>Password</button>
            <button type="button" onClick={() => { setMode('otp'); setOtpSent(false); setError(''); }} className={`flex-1 py-2.5 uppercase tracking-wider ${mode === 'otp' ? 'bg-[#0B4A44] text-white' : 'text-[#3C3C3C]'}`}>Email OTP</button>
            <button type="button" onClick={() => { setMode('forgot'); setOtpSent(false); setError(''); }} className={`flex-1 py-2.5 uppercase tracking-wider ${mode === 'forgot' ? 'bg-[#0B4A44] text-white' : 'text-[#3C3C3C]'}`}>Forgot Password</button>
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
          {successMsg && <div className="p-3 bg-[#D8E6DF] text-[#0B4A44] text-xs font-medium">{successMsg}</div>}
          {devOtp && <div className="p-3 bg-[#F6F2E9] border border-[#B99A62] text-[#0B4A44] text-xs">Dev Email OTP Preview: <strong>{devOtp}</strong></div>}

          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <input
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder={mode === 'password' ? 'Email or Mobile Number' : 'Registered Email Address'}
              className="w-full border border-[#E8E7DF] p-3 focus:outline-none focus:border-[#0B4A44]"
            />

            {mode === 'password' && (
              <div className="relative">
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full border border-[#E8E7DF] p-3 pr-10 focus:outline-none focus:border-[#0B4A44]"
                />
                <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-3 text-[#7A7468]">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            )}

            {mode === 'otp' && otpSent && (
              <input
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="Enter 6-digit Email OTP"
                className="w-full border border-[#E8E7DF] p-3 tracking-[0.2em] text-center font-semibold"
              />
            )}

            {mode === 'forgot' && (
              <div className="space-y-3 bg-[#FBF8F2] border border-[#E8E7DF] p-4">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setForgotMethod('otp'); setOtpSent(false); }}
                    className={`flex-1 py-2 border text-[11px] uppercase ${forgotMethod === 'otp' ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-white border-[#E8E7DF]'}`}
                  >
                    Via Email OTP
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotMethod('previous')}
                    className={`flex-1 py-2 border text-[11px] uppercase inline-flex items-center justify-center gap-1 ${forgotMethod === 'previous' ? 'bg-[#0B4A44] text-white border-[#0B4A44]' : 'bg-white border-[#E8E7DF]'}`}
                  >
                    <KeyRound className="w-3 h-3" /> Via Previous Password
                  </button>
                </div>

                {forgotMethod === 'otp' && otpSent && (
                  <>
                    <input required maxLength={6} value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="6-digit Email OTP" className="w-full bg-white border border-[#E8E7DF] p-3" />
                    <input required type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New Password (min 8 chars)" className="w-full bg-white border border-[#E8E7DF] p-3" />
                    <input required type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} placeholder="Confirm New Password" className="w-full bg-white border border-[#E8E7DF] p-3" />
                  </>
                )}

                {forgotMethod === 'previous' && (
                  <>
                    <input required type="password" value={previousPassword} onChange={(e) => setPreviousPassword(e.target.value)} placeholder="Previous Password" className="w-full bg-white border border-[#E8E7DF] p-3" />
                    <input required type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New Password (min 8 chars)" className="w-full bg-white border border-[#E8E7DF] p-3" />
                    <input required type="password" value={confirmNewPassword} onChange={(e) => setConfirmNewPassword(e.target.value)} placeholder="Confirm New Password" className="w-full bg-white border border-[#E8E7DF] p-3" />
                  </>
                )}
              </div>
            )}

            <button type="submit" className="btn-primary w-full">
              {mode === 'password'
                ? 'Sign In'
                : mode === 'otp'
                  ? otpSent ? 'Verify OTP & Sign In' : 'Send Email OTP'
                  : forgotMethod === 'otp'
                    ? otpSent ? 'Reset Password via OTP' : 'Send Reset OTP'
                    : 'Update Password Using Previous Password'}
            </button>
          </form>

          <p className="text-center text-xs text-[#7A7468]">
            New to Arnika? <Link to="/register" className="text-[#0B4A44] underline font-medium">Create Patron Account</Link>
          </p>

          {/* Development Demo Role Switcher */}
          <div className="pt-4 border-t border-[#E8E7DF]">
            <p className="text-[10px] uppercase tracking-[0.2em] text-[#B99A62] font-semibold mb-2.5">Development Demo Accounts</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  onClick={() => quickDemoLogin(d.email, d.pass, d.dest)}
                  className="text-left px-3 py-2 border border-[#E8E7DF] hover:border-[#0B4A44] text-[11px] transition-colors"
                >
                  <span className="font-semibold block text-[#0B4A44]">{d.label}</span>
                  <span className="text-[10px] text-[#7A7468] truncate block">{d.email}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
