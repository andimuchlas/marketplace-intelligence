import Link from 'next/link';
import Image from 'next/image';
import { MarketplaceIcon } from '@/components/ui/MarketplaceIcon';
import { siteConfig } from '@/config/site';

export function Footer() {
  return (
    <footer className="border-t border-stone-200 bg-stone-100/60 text-primary-600">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-5">
          {/* Brand Col */}
          <div className="lg:col-span-2">
            <Link href="/" className="group flex items-center gap-2.5">
              <Image
                src="/logo-icon.png"
                alt="MarketplaceIntel Logo"
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 object-contain transition-transform group-hover:scale-105"
              />
              <span className="font-display text-base font-bold text-primary-900">
                Marketplace<span className="text-emerald-600">Intel</span>
              </span>
            </Link>
            <p className="mt-3 max-w-sm text-xs leading-relaxed text-primary-500">
              Platform intelijen harga dan utilitas finansial e-commerce Indonesia. Membantu konsumen menemukan harga termurah serta membantu UMKM menghitung margin laba bersih secara transparan.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs text-primary-500">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-white/80 px-2.5 py-1 font-medium text-stone-700 shadow-2xs">
                <MarketplaceIcon id="shopee" size={16} /> Shopee
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-white/80 px-2.5 py-1 font-medium text-stone-700 shadow-2xs">
                <MarketplaceIcon id="tokopedia" size={16} /> Tokopedia
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-white/80 px-2.5 py-1 font-medium text-stone-700 shadow-2xs">
                <MarketplaceIcon id="tiktok-shop" size={16} /> TikTok Shop
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200/80 bg-white/80 px-2.5 py-1 font-medium text-stone-700 shadow-2xs">
                <MarketplaceIcon id="lazada" size={16} /> Lazada
              </span>
            </div>
          </div>

          {/* Col 1: Portal Pembeli */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-primary-900">
              Untuk Pembeli
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/" className="hover:text-primary-900 hover:underline">
                  Radar Harga Termurah
                </Link>
              </li>
              <li>
                <Link href="/#trending" className="hover:text-primary-900 hover:underline">
                  Produk Populer & Deals
                </Link>
              </li>
              <li>
                <Link href="/#panduan" className="hover:text-primary-900 hover:underline">
                  Panduan Belanja Cerdas
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 2: Kalkulator Penjual */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-primary-900">
              Untuk Penjual
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/seller" className="hover:text-primary-900 hover:underline font-semibold text-emerald-800">
                  Portal Penjual (Hub)
                </Link>
              </li>
              <li>
                <Link href="/seller/kalkulator" className="hover:text-primary-900 hover:underline">
                  Kalkulator Universal
                </Link>
              </li>
              <li>
                <Link href="/seller/kalkulator/shopee" className="hover:text-primary-900 hover:underline">
                  Kalkulator Shopee
                </Link>
              </li>
              <li>
                <Link href="/seller/kalkulator/tokopedia" className="hover:text-primary-900 hover:underline">
                  Kalkulator Tokopedia
                </Link>
              </li>
              <li>
                <Link href="/seller/kalkulator/tiktok-shop" className="hover:text-primary-900 hover:underline">
                  Kalkulator TikTok Shop
                </Link>
              </li>
              <li>
                <Link href="/seller/kalkulator/lazada" className="hover:text-primary-900 hover:underline">
                  Kalkulator Lazada
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Panduan Biaya & Komparasi */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-primary-900">
              Biaya & Komparasi
            </h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/seller/biaya-admin/shopee" className="hover:text-primary-900 hover:underline">
                  Biaya Admin Shopee
                </Link>
              </li>
              <li>
                <Link href="/seller/biaya-admin/tokopedia" className="hover:text-primary-900 hover:underline">
                  Biaya Admin Tokopedia
                </Link>
              </li>
              <li>
                <Link href="/seller/biaya-admin/tiktok-shop" className="hover:text-primary-900 hover:underline">
                  Biaya Admin TikTok Shop
                </Link>
              </li>
              <li>
                <Link href="/seller/biaya-admin/lazada" className="hover:text-primary-900 hover:underline">
                  Biaya Komisi Lazada
                </Link>
              </li>
              <li>
                <Link href="/seller/komparasi-fee" className="hover:text-primary-900 hover:underline font-semibold">
                  Komparasi 4 Marketplace
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Disclaimer and Copyright */}
        <div className="mt-8 border-t border-stone-200/80 pt-6">
          <p className="text-xs leading-relaxed text-primary-600">
            <strong>Disclaimer:</strong> {siteConfig.disclaimer} Seluruh simulasi tarif komisi dihitung
            berdasarkan model prototype edukasi dan estimasi publik terakhir yang diverifikasi. Selalu
            periksa tagihan faktur settlement resmi pada seller center masing-masing marketplace.
          </p>
          <nav aria-label="Informasi situs" className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-primary-700">
            <Link href="/tentang" className="hover:text-primary-900 hover:underline">
              Tentang Kami
            </Link>
            <Link href="/kontak" className="hover:text-primary-900 hover:underline">
              Kontak
            </Link>
            <Link href="/kebijakan-privasi" className="hover:text-primary-900 hover:underline">
              Kebijakan Privasi
            </Link>
          </nav>
          <p className="mt-3 text-xs text-primary-600">
            © {new Date().getFullYear()} {siteConfig.name}. Hak cipta dilindungi undang-undang.
          </p>
        </div>
      </div>
    </footer>
  );
}
