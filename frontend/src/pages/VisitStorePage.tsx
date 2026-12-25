import { useState } from 'react';
import { Breadcrumbs } from '../components/ui/Breadcrumbs';
import { SeoHead } from '../components/seo/SeoHead';
import { useQuery } from '@tanstack/react-query';
import { MapPin, Clock, Phone, CheckCircle2 } from 'lucide-react';
import { api } from '../services/api';

export function VisitStorePage() {
  const [booked, setBooked] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', store: 'Bhubaneswar — Janpath Road Flagship', date: '', purpose: 'Bridal Consultation' });

  const { data: stores = [] } = useQuery<Array<{ id: string; name: string; addressLine1: string; city: string; state: string; postalCode: string; phone: string; openingHours: string }>>({
    queryKey: ['stores'],
    queryFn: async () => (await api.get('/stores')).data.data,
  });

  return (
    <div>
      <SeoHead
        title="Visit Our Showrooms & Book Appointment — Bhubaneswar | Arnika"
        description="Visit Arnika at Janpath Road, Bhubaneswar or our flagship salons in Mumbai, New Delhi, and Bengaluru."
        canonicalPath="/visit"
      />

      <section className="bg-[#0B4A44] text-white py-16 px-4 text-center">
        <p className="text-[11px] uppercase tracking-[0.28em] text-[#E4D2B0]">Private Atelier Experience</p>
        <h1 className="font-serif text-5xl text-white mt-2">Visit Our Showrooms</h1>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="mb-4"><Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Visit Store' }]} /></div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-7 space-y-6">
          {/* Flagship Bhubaneswar Card */}
          <div className="bg-white border border-[#0B4A44]/20 p-6 space-y-3">
            <span className="text-[10px] uppercase tracking-[0.2em] bg-[#0B4A44] text-white px-2.5 py-1">Flagship Experience</span>
            <h2 className="font-serif text-3xl text-[#0B4A44]">Arnika — Janpath Road, Bhubaneswar</h2>
            <p className="text-xs text-[#3C3C3C] flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#B98E4C] shrink-0 mt-0.5" />
              H1, Maharishi College Square, Satya Nagar, Janpath Road, Saheed Nagar, Bhubaneswar, Odisha – 751007
            </p>
            <p className="text-xs text-[#3C3C3C] flex items-center gap-2"><Clock className="w-4 h-4 text-[#B98E4C]" /> 11:00 AM – 9:00 PM (All Days)</p>
            <p className="text-xs text-[#3C3C3C] flex items-center gap-2"><Phone className="w-4 h-4 text-[#B98E4C]" /> 070083 18008</p>
            <iframe
              className="w-full h-56 border-0 rounded-[3px] mt-3"
              src="https://www.google.com/maps?q=Arnika%20Janpath%20Road%20Bhubaneswar&output=embed"
              loading="lazy"
              title="Bhubaneswar Showroom Map"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stores.map((s) => (
              <div key={s.id} className="bg-white border border-[#E8E7DF] p-5 space-y-1.5 text-xs">
                <h3 className="font-serif text-xl text-[#0B4A44]">{s.name}</h3>
                <p className="text-[#7A7468]">{s.addressLine1}, {s.city} - {s.postalCode}</p>
                <p className="text-[#B98E4C]">{s.openingHours} • {s.phone}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Private Appointment Form */}
        <div className="lg:col-span-5">
          <div className="bg-white border border-[#E8E7DF] p-8 space-y-5">
            <h2 className="font-serif text-3xl text-[#0B4A44]">Book a Private Viewing</h2>
            <p className="text-xs text-[#7A7468]">Reserve a dedicated jewellery stylist for bridal trousseau curation or custom orders.</p>
            {booked ? (
              <div className="p-6 bg-[#F6F2E9] text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#0B4A44] mx-auto" />
                <p className="font-serif text-xl text-[#0B4A44]">Appointment Confirmed</p>
                <p className="text-xs text-[#7A7468]">Our concierge will reach out to confirm your viewing slot.</p>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setBooked(true);
                }}
                className="space-y-3 text-xs"
              >
                <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full border border-[#E8E7DF] p-3" />
                <input required placeholder="Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full border border-[#E8E7DF] p-3" />
                <select value={form.store} onChange={(e) => setForm({ ...form, store: e.target.value })} className="w-full border border-[#E8E7DF] p-3">
                  <option>Bhubaneswar — Janpath Road Flagship</option>
                  {stores.map((s) => <option key={s.id}>{s.name}</option>)}
                </select>
                <input type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} className="w-full border border-[#E8E7DF] p-3" />
                <select value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} className="w-full border border-[#E8E7DF] p-3">
                  <option>Bridal Consultation</option>
                  <option>Solitaire & Diamond Viewing</option>
                  <option>Everyday Gold Styling</option>
                  <option>Bespoke Design</option>
                </select>
                <button type="submit" className="btn-primary w-full">Request Private Viewing</button>
              </form>
            )}
          </div>
        </div>
        </div>
      </div>
    </div>
  );
}
