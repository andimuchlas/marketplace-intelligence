import { GoogleIcon } from '@/components/ui/Icon';

/**
 * Shown whenever a result contains generated sample offers, so visitors are never
 * led to believe illustrative prices are real listings.
 */
export function SampleDataNotice({ className = '' }: { className?: string }) {
  return (
    <div
      role="note"
      className={`flex items-start gap-2.5 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs leading-relaxed text-sky-950 ${className}`}
    >
      <GoogleIcon name="science" size={16} className="mt-0.5 shrink-0 text-sky-700" />
      <p>
        <strong className="font-semibold">Sebagian hasil adalah data contoh.</strong> Kartu berlabel{' '}
        <span className="rounded bg-sky-100 px-1 font-semibold">Data contoh</span> berisi harga ilustrasi,
        bukan penawaran nyata, karena koneksi langsung ke marketplace tersebut belum tersedia. Tombolnya
        membuka halaman pencarian di marketplace terkait agar Anda dapat mengecek harga sebenarnya.
      </p>
    </div>
  );
}

export function SampleDataBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded bg-sky-700 px-1.5 py-0.5 text-[11px] font-semibold text-white shadow-xs">
      <GoogleIcon name="science" size={12} className="text-white" />
      <span>Data contoh</span>
    </span>
  );
}
