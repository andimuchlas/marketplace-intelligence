import type { ReactNode } from 'react';
import { Breadcrumbs } from '@/components/layout/Breadcrumbs';
import { siteConfig } from '@/config/site';

interface ContentPageProps {
  title: string;
  breadcrumb: string;
  intro?: ReactNode;
  updatedAt?: string;
  children: ReactNode;
}

/** Readable long-form layout for informational pages (privacy, about, contact). */
export function ContentPage({ title, breadcrumb, intro, updatedAt, children }: ContentPageProps) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
      <Breadcrumbs items={[{ label: breadcrumb }]} />

      <header className="mb-8">
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-primary-900 sm:text-4xl">
          {title}
        </h1>
        {updatedAt && (
          <p className="mt-2 text-sm text-primary-600">
            Terakhir diperbarui:{' '}
            <time dateTime={updatedAt}>
              {new Date(`${updatedAt}T00:00:00+07:00`).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
                timeZone: 'Asia/Jakarta',
              })}
            </time>
          </p>
        )}
        {intro && <div className="mt-4 text-base leading-relaxed text-primary-700">{intro}</div>}
      </header>

      <div className="space-y-4 text-[15px] leading-relaxed text-primary-800 [&_a]:font-medium [&_a]:text-emerald-800 [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:text-emerald-900 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-primary-900 [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
        {children}
      </div>
    </div>
  );
}

/** Renders the configured contact address, or a clear note when none is set. */
export function ContactEmail() {
  if (!siteConfig.contactEmail) {
    return <span className="font-semibold">(alamat email kontak belum dikonfigurasi)</span>;
  }
  return <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>;
}
