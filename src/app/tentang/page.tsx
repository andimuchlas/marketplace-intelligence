import { constructMetadata } from '@/lib/seo/metadata';
import { ContentPage } from '@/components/layout/ContentPage';
import { siteConfig } from '@/config/site';
import { getAllMarketplaceConfigs } from '@/data/marketplaces/registry';
import { formatVerifiedDate } from '@/lib/formatting/date';
import Link from 'next/link';

export const metadata = constructMetadata({
  title: 'Tentang Kami',
  description:
    'Radar Harga adalah alat independen untuk membandingkan harga belanja dan menghitung potongan biaya seller di Shopee, Tokopedia, TikTok Shop, dan Lazada.',
  path: '/tentang',
});

export default function AboutPage() {
  return (
    <ContentPage
      title={`Tentang ${siteConfig.name}`}
      breadcrumb="Tentang Kami"
      intro={
        <p>
          {siteConfig.name} adalah alat independen untuk dua kebutuhan: membantu pembeli membandingkan harga
          di Shopee, Tokopedia, TikTok Shop, dan Lazada, serta membantu penjual (UMKM) menghitung potongan
          biaya admin dan laba bersih sebelum menentukan harga jual.
        </p>
      }
    >
      <h2>Yang kami sediakan</h2>
      <ul>
        <li>
          <Link href="/">Radar Harga</Link>: perbandingan penawaran dari empat marketplace dalam satu layar.
        </li>
        <li>
          <Link href="/seller/kalkulator">Kalkulator Profit Seller</Link>: simulasi komisi, biaya layanan,
          program ongkir, dan titik impas (break-even).
        </li>
        <li>
          <Link href="/seller/komparasi-fee">Komparasi Biaya</Link> dan panduan biaya admin per marketplace.
        </li>
      </ul>

      <h2>Dari mana datanya</h2>
      <ul>
        <li>
          <strong>Harga produk:</strong> diambil dari API afiliasi marketplace bila tersedia, atau dari katalog
          produk afiliasi yang kami impor. Bila koneksi ke marketplace belum tersedia, kami menampilkan{' '}
          <strong>data contoh</strong> yang selalu diberi label jelas dan bukan penawaran nyata.
        </li>
        <li>
          <strong>Tarif biaya seller:</strong> dirangkum dari pengumuman dan pusat edukasi resmi masing-masing
          marketplace. Tanggal verifikasi terakhir per marketplace:
          <ul className="mt-2">
            {getAllMarketplaceConfigs().map((mp) => (
              <li key={mp.id}>
                {mp.name}: {formatVerifiedDate(mp.lastVerifiedDate)}
              </li>
            ))}
          </ul>
        </li>
      </ul>
      <p>
        Tarif dan harga dapat berubah sewaktu-waktu. Selalu pastikan angka akhir di aplikasi marketplace atau
        seller center resmi sebelum bertransaksi.
      </p>

      <h2>Independensi dan cara kami didanai</h2>
      <p>
        {siteConfig.disclaimer} Situs ini didanai oleh iklan Google AdSense dan komisi dari tautan afiliasi.
        Komisi tidak memengaruhi urutan harga: hasil diurutkan berdasarkan harga, bukan berdasarkan besar
        komisi. Detail pemrosesan data ada di <Link href="/kebijakan-privasi">Kebijakan Privasi</Link>.
      </p>

      <h2>Hubungi kami</h2>
      <p>
        Menemukan tarif yang sudah tidak berlaku atau ingin bekerja sama? Kunjungi halaman{' '}
        <Link href="/kontak">Kontak</Link>.
      </p>
    </ContentPage>
  );
}
