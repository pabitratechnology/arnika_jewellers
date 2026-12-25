import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { ShieldCheck, CheckCircle2, Mail, Eye, EyeOff, MapPin } from 'lucide-react';
import { api } from '../services/api';
import { useAuthStore } from '../store/useAuthStore';

export function RegisterPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setAuth = useAuthStore((s) => s.setAuth);

  const [step, setStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [emailOtp, setEmailOtp] = useState('');
  const [otpVerified, setOtpVerified] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [isOver18, setIsOver18] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const sendEmailOtp = async () => {
    setError('');
    if (!firstName.trim() || !phone.trim() || !email.trim()) {
      setError('Please enter your first name, mobile number, and email address.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/otp/send', { target: email, channel: 'email', purpose: 'register' });
      setOtpSent(true);
      if (data.devOtpPreview) setDevOtp(data.devOtpPreview);
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Failed to send OTP');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtpAndContinue = async () => {
    setError('');
    if (emailOtp.trim().length !== 6) {
      setError('Please enter the 6-digit OTP sent to your email.');
      return;
    }
    setOtpVerified(true);
    setStep(2);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!isOver18 || !acceptTerms) {
      setError('Please confirm that you are 18+ years old and accept the Terms & Conditions.');
      return;
    }

    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        password,
        confirmPassword,
        isOver18: true,
        acceptTerms: true,
        emailOtp: otpVerified ? emailOtp.trim() : undefined,
        address: {
          addressLine1: addressLine1.trim(),
          city: city.trim(),
          state: state.trim(),
          postalCode: postalCode.trim(),
        },
      });
      setAuth(data.data.user, data.data.accessToken, data.data.refreshToken);
      queryClient.invalidateQueries({ queryKey: ['admin-customers'] });
      navigate('/customer');
    } catch (err: unknown) {
      setError((err as { response?: { data?: { message?: string } } })?.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] bg-[#FBF8F2] py-10 px-4 flex items-center justify-center">
      <div className="max-w-5xl w-full bg-white border border-[#E8E7DF] shadow-xl grid grid-cols-1 lg:grid-cols-12 overflow-hidden rounded-[4px]">
        {/* Left Editorial Panel */}
        <div className="lg:col-span-5 bg-[#092522] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <img src="/images/hero-arnika.jpg" alt="Arnika" className="absolute inset-0 w-full h-full object-cover opacity-25" />
          <div className="relative z-10 space-y-4">
            <p className="text-[10px] uppercase tracking-[0.28em] text-[#E4D2B0]">Patron Membership</p>
            <h2 className="font-serif text-4xl text-white leading-tight">Begin Your Arnika Journey</h2>
            <p className="text-xs text-[#D8E6DF]/85 leading-relaxed">
              Create your verified patron account for insured express delivery, live bullion rate locks, digital BIS/IGI certificates, and priority bridal appointments.
            </p>
          </div>
          <div className="relative z-10 space-y-3 pt-8 border-t border-white/15 text-xs text-[#D8E6DF]">
            <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-[#B99A62]" /> Email OTP Verified Account Security</p>
            <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#B99A62]" /> Saved Address &amp; Armoured Delivery</p>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
          <div className="flex items-center justify-between border-b border-[#E8E7DF] pb-4">
            <div>
              <p className="text-[10px] uppercase tracking-[0.22em] text-[#B99A62]">Step {step} of 2</p>
              <h1 className="font-serif text-3xl text-[#0B4A44]">Create Patron Account</h1>
            </div>
            <div className="flex gap-1.5">
              <span className={`h-1.5 w-8 rounded-full ${step === 1 ? 'bg-[#0B4A44]' : 'bg-[#B99A62]'}`} />
              <span className={`h-1.5 w-8 rounded-full ${step === 2 ? 'bg-[#0B4A44]' : 'bg-[#E8E7DF]'}`} />
            </div>
          </div>

          {error && <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs">{error}</div>}
          {devOtp && (
            <div className="p-3 bg-[#F6F2E9] border border-[#B99A62] text-[#0B4A44] text-xs">
              Email OTP Sent (Dev Preview): <strong>{devOtp}</strong>
            </div>
          )}

          {step === 1 ? (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block mb-1 text-[#7A7468]">First Name *</label>
                  <input required value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="Ananya" className="w-full border border-[#E8E7DF] p-3 focus:outline-none focus:border-[#0B4A44]" />
                </div>
                <div>
                  <label className="block mb-1 text-[#7A7468]">Last Name</label>
                  <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Sharma" className="w-full border border-[#E8E7DF] p-3 focus:outline-none focus:border-[#0B4A44]" />
                </div>
              </div>

              <div>
                <label className="block mb-1 text-[#7A7468]">Mobile Number *</label>
                <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98000 00000" className="w-full border border-[#E8E7DF] p-3 focus:outline-none focus:border-[#0B4A44]" />
              </div>

              <div>
                <label className="block mb-1 text-[#7A7468]">Email Address *</label>
                <div className="flex gap-2">
                  <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="flex-1 border border-[#E8E7DF] p-3 focus:outline-none focus:border-[#0B4A44]" />
                  <button type="button" onClick={sendEmailOtp} disabled={loading} className="btn-outline py-2 px-4 whitespace-nowrap inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" /> {otpSent ? 'Resend OTP' : 'Send Email OTP'}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div className="bg-[#FBF8F2] border border-[#E8E7DF] p-4 space-y-3">
                  <label className="block font-medium text-[#0B4A44]">Enter 6-Digit Email OTP *</label>
                  <div className="flex gap-2">
                    <input
                      maxLength={6}
                      value={emailOtp}
                      onChange={(e) => setEmailOtp(e.target.value)}
                      placeholder="6-digit OTP"
                      className="flex-1 bg-white border border-[#E8E7DF] p-3 tracking-[0.25em] text-center font-semibold"
                    />
                    <button type="button" onClick={verifyOtpAndContinue} className="btn-primary px-6">
                      Verify &amp; Continue →
                    </button>
                  </div>
                </div>
              )}

              {!otpSent && (
                <button type="button" onClick={sendEmailOtp} disabled={loading} className="btn-primary w-full">
                  {loading ? 'Sending OTP...' : 'Send Email OTP to Continue'}
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-4 text-xs">
              <div className="flex items-center justify-between bg-[#D8E6DF]/50 p-3 border border-[#0B4A44]/20 text-[#0B4A44]">
                <span className="flex items-center gap-2 font-medium">
                  <CheckCircle2 className="w-4 h-4" /> Email OTP ready ({email})
                </span>
                <button type="button" onClick={() => setStep(1)} className="underline text-[11px]">Edit</button>
              </div>

              <div className="space-y-3">
                <p className="text-[11px] uppercase tracking-wider text-[#0B4A44] font-semibold">Delivery Address</p>
                <input required value={addressLine1} onChange={(e) => setAddressLine1(e.target.value)} placeholder="House / Flat / Street Address *" className="w-full border border-[#E8E7DF] p-3" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input required value={city} onChange={(e) => setCity(e.target.value)} placeholder="City *" className="border border-[#E8E7DF] p-3" />
                  <input required value={state} onChange={(e) => setState(e.target.value)} placeholder="State *" className="border border-[#E8E7DF] p-3" />
                  <input required value={postalCode} onChange={(e) => setPostalCode(e.target.value)} placeholder="PIN Code *" className="border border-[#E8E7DF] p-3" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="relative">
                  <input
                    required
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password (min 8 chars) *"
                    className="w-full border border-[#E8E7DF] p-3 pr-10"
                  />
                  <button type="button" onClick={() => setShowPass(!showPass)} className="absolute right-3 top-3 text-[#7A7468]">
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                <input
                  required
                  type={showPass ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm Password *"
                  className="w-full border border-[#E8E7DF] p-3"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={isOver18} onChange={(e) => setIsOver18(e.target.checked)} className="mt-0.5" />
                  <span><strong>Age 18+ Declaration:</strong> I confirm that I am 18 years of age or older and legally eligible to purchase fine jewellery.</span>
                </label>
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input type="checkbox" checked={acceptTerms} onChange={(e) => setAcceptTerms(e.target.checked)} className="mt-0.5" />
                  <span>I accept the <Link to="/page/terms-and-conditions" className="text-[#0B4A44] underline">Terms &amp; Conditions</Link> and <Link to="/page/privacy-policy" className="text-[#0B4A44] underline">Privacy Policy</Link>.</span>
                </label>
              </div>

              <button type="submit" disabled={loading} className="btn-primary w-full">
                {loading ? 'Creating Verified Account...' : 'Complete Registration'}
              </button>
            </form>
          )}

          <p className="text-center text-xs text-[#7A7468]">
            Already an Arnika patron? <Link to="/login" className="text-[#0B4A44] underline font-medium">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
