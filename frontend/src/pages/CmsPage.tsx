import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Helmet } from 'react-helmet-async';
import { api } from '../services/api';

export function CmsPage() {
  const { slug } = useParams();
  const { data: page, isLoading } = useQuery({
    queryKey: ['cms-page', slug],
    queryFn: async () => (await api.get(`/cms/pages/${slug}`)).data.data,
  });

  if (isLoading) return <div className="max-w-4xl mx-auto p-16 text-center">Loading...</div>;
  if (!page) return <div className="max-w-4xl mx-auto p-16 text-center font-serif text-3xl">Page Not Found</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 py-16">
      <Helmet>
        <title>{page.seoTitle || page.title} | Arnika</title>
      </Helmet>
      <p className="text-[11px] uppercase tracking-[0.25em] text-[#B99A62]">Arnika Fine Jewellery</p>
      <h1 className="font-serif text-5xl mt-2 mb-8">{page.title}</h1>
      <div className="bg-white border border-[#E8E7DF] p-8 sm:p-12 text-sm leading-relaxed text-[#292522]/85 whitespace-pre-line">
        {page.content}
      </div>
    </div>
  );
}
