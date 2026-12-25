import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ChevronRight, Home } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.label,
      ...(item.to ? { item: `https://arnika.co${item.to}` } : {}),
    })),
  };

  return (
    <>
      <Helmet>
        <script type="application/ld+json">{JSON.stringify(schema)}</script>
      </Helmet>
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#7A7468] mb-6">
        <Link to="/" className="inline-flex items-center gap-1 hover:text-[#0B4A44] transition-colors">
          <Home className="w-3.5 h-3.5 text-[#B98E4C]" /> Home
        </Link>
        {items.slice(1).map((item, idx) => (
          <span key={item.label} className="inline-flex items-center gap-1.5">
            <ChevronRight className="w-3.5 h-3.5 text-[#B98E4C]/70" />
            {item.to && idx < items.length - 2 ? (
              <Link to={item.to} className="hover:text-[#0B4A44] transition-colors">
                {item.label}
              </Link>
            ) : (
              <span className="text-[#0B4A44] font-medium">{item.label}</span>
            )}
          </span>
        ))}
      </nav>
    </>
  );
}
