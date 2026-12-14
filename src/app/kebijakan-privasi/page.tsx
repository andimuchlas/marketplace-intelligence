import { constructMetadata } from '@/lib/seo/metadata';
import { ContentPage, ContactEmail } from '@/components/layout/ContentPage';
import { siteConfig } from '@/config/site';
import Link from 'next/link';

export const metadata = constructMetadata({
  title: 'Kebijakan Privasi',
  description:
    'Bagaimana Radar Harga mengumpulkan, menggunakan, dan melindungi data saat Anda memakai situs ini, termasuk cookie iklan Google AdSense dan tautan afiliasi.',
  path: '/kebijakan-privasi',
});

export default function PrivacyPolicyPage() {
  return (
    <ContentPage
      title="Kebijakan Privasi"
      breadcrumb="Kebijakan Privasi"
      updatedAt={siteConfig.privacyPolicyUpdatedAt}
      intro={
        <p>
          Kebijakan ini menjelaskan data apa yang diproses oleh {siteConfig.name} ({siteConfig.url}) saat
          Anda menggunakan situs ini, untuk apa data tersebut dipakai, dan pilihan apa yang Anda miliki.
          Kami berupaya mematuhi Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.
        </p>
      }
    >
      <h2>1. Ringkasan</h2>
      <ul>
        <li>Anda tidak perlu membuat akun. Kami tidak meminta nama, email, nomor telepon, atau data pembayaran.</li>
        <li>Perhitungan kalkulator dijalankan di browser Anda; angka yang Anda masukkan tidak kami simpan.</li>
        <li>Situs ini menampilkan iklan Google AdSense dan memuat tautan afiliasi ke marketplace.</li>
      </ul>

      <h2>2. Data yang kami proses</h2>
      <ul>
        <li>
          <strong>Kata kunci pencarian</strong> di Radar Harga, tanpa identitas pengguna, untuk menampilkan
          pencarian populer dan meningkatkan hasil.
        </li>
        <li>
          <strong>Klik ke marketplace</strong>: marketplace tujuan, ID produk, dan kata kunci terkait, untuk
          menghitung performa tautan. Alamat IP tidak disimpan bersama data ini.
        </li>
        <li>
          <strong>Alamat IP sementara</strong> untuk membatasi permintaan berlebihan (anti-spam). Data ini
          disimpan paling lama 15 menit lalu terhapus otomatis.
        </li>
        <li>
          <strong>Statistik kunjungan dan performa</strong> melalui Vercel Web Analytics dan Speed Insights,
          yang bersifat agregat dan tidak memakai cookie pelacak.
        </li>
        <li>
          <strong>Log teknis server</strong> (misalnya waktu permintaan dan pesan galat) untuk menjaga
          keamanan dan memperbaiki masalah.
        </li>
      </ul>

      <h2>3. Cookie dan iklan Google AdSense</h2>
      <p>
        Kami menggunakan Google AdSense untuk menampilkan iklan. Vendor pihak ketiga, termasuk Google,
        menggunakan cookie untuk menayangkan iklan berdasarkan kunjungan Anda sebelumnya ke situs ini atau
        situs lain di internet. Penggunaan cookie iklan memungkinkan Google dan mitranya menayangkan iklan
        kepada Anda berdasarkan kunjungan tersebut.
      </p>
      <ul>
        <li>
          Anda dapat menonaktifkan iklan yang dipersonalisasi melalui{' '}
          <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">
            Setelan Iklan Google
          </a>
          , atau menonaktifkan cookie vendor pihak ketiga melalui{' '}
          <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">
            aboutads.info
          </a>
          .
        </li>
        <li>
          Penjelasan lengkap tersedia di halaman Google{' '}
          <a
            href="https://policies.google.com/technologies/partner-sites"
            target="_blank"
            rel="noopener noreferrer"
          >
            Cara Google menggunakan informasi dari situs atau aplikasi yang menggunakan layanannya
          </a>
          .
        </li>
        <li>Anda juga dapat memblokir atau menghapus cookie melalui pengaturan browser.</li>
      </ul>

      <h2>4. Tautan afiliasi</h2>
      <p>
        Sebagian tautan ke Shopee, Tokopedia, TikTok Shop, dan Lazada adalah tautan afiliasi. Jika Anda
        berbelanja melalui tautan tersebut, kami dapat menerima komisi dari marketplace tanpa biaya tambahan
        bagi Anda. Setelah Anda berpindah ke marketplace, pemrosesan data tunduk pada kebijakan privasi
        marketplace tersebut.
      </p>

      <h2>5. Penyimpanan dan keamanan</h2>
      <ul>
        <li>Data pencarian dan klik disimpan paling lama 90 hari, lalu dihapus otomatis.</li>
        <li>Data dikirim melalui koneksi terenkripsi (HTTPS) dan disimpan pada penyedia infrastruktur tepercaya.</li>
        <li>Kami tidak menjual data pribadi kepada pihak mana pun.</li>
      </ul>

      <h2>6. Hak Anda</h2>
      <p>
        Sesuai UU Pelindungan Data Pribadi, Anda berhak meminta informasi, akses, koreksi, atau penghapusan
        data pribadi yang berkaitan dengan Anda. Karena kami tidak mengumpulkan identitas pengguna, sebagian
        besar data di atas tidak dapat dikaitkan dengan Anda secara pribadi. Untuk permintaan apa pun,
        hubungi kami di <ContactEmail />.
      </p>

      <h2>7. Anak-anak</h2>
      <p>
        Situs ini tidak ditujukan untuk anak di bawah 13 tahun, dan kami tidak dengan sengaja mengumpulkan
        data dari mereka.
      </p>

      <h2>8. Perubahan kebijakan</h2>
      <p>
        Kebijakan ini dapat diperbarui sewaktu-waktu. Tanggal &quot;Terakhir diperbarui&quot; di atas akan
        berubah setiap kali ada perubahan. Lihat juga halaman <Link href="/tentang">Tentang Kami</Link> dan{' '}
        <Link href="/kontak">Kontak</Link>.
      </p>
    </ContentPage>
  );
}
