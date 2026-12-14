import { constructMetadata } from '@/lib/seo/metadata';
import { ContentPage, ContactEmail } from '@/components/layout/ContentPage';
import { siteConfig } from '@/config/site';
import Link from 'next/link';

export const metadata = constructMetadata({
  title: 'Kontak',
  description: `Hubungi tim ${siteConfig.name} untuk koreksi data tarif, kerja sama, atau pertanyaan privasi.`,
  path: '/kontak',
});

export default function ContactPage() {
  return (
    <ContentPage
      title="Kontak"
      breadcrumb="Kontak"
      intro={<p>Kami senang menerima masukan. Kirim email ke <ContactEmail /> untuk:</p>}
    >
      <ul>
        <li>
          <strong>Koreksi data:</strong> tarif komisi atau biaya layanan marketplace yang sudah berubah.
          Sertakan tautan ke sumber resmi bila ada.
        </li>
        <li>
          <strong>Kerja sama:</strong> kemitraan afiliasi, konten edukasi seller, atau integrasi data.
        </li>
        <li>
          <strong>Privasi:</strong> permintaan terkait data sesuai{' '}
          <Link href="/kebijakan-privasi">Kebijakan Privasi</Link>.
        </li>
        <li>
          <strong>Laporan masalah:</strong> halaman error, tautan rusak, atau hasil pencarian yang keliru.
        </li>
      </ul>
      <p>
        Kami bukan layanan pelanggan Shopee, Tokopedia, TikTok Shop, atau Lazada. Untuk masalah pesanan,
        pembayaran, atau akun, silakan hubungi pusat bantuan marketplace terkait.
      </p>
    </ContentPage>
  );
}
