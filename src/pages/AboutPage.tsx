import React from 'react';
import { AppPage } from '../types';

interface AboutPageProps {
  onNavigate: (page: AppPage) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <header className="space-y-4">
        <p className="text-xs font-semibold text-[#4F6F52]">
          Tentang ReWear · Give Your Clothes a Second Life
        </p>
        <h1 className="font-display font-bold text-3xl sm:text-4xl text-[#1D241E] text-balance">
          Menciptakan Ekosistem Preloved yang Transparan, Objektif, dan Sirkular
        </h1>
        <p className="text-base text-[#5A655C] leading-relaxed">
          ReWear adalah platform jual beli fashion dan barang pakai preloved
          yang mengintegrasikan analisis kondisi barang dan sistem rekomendasi
          harga berbasis AI untuk membantu penjual menentukan harga wajar
          sekaligus memberi kejelasan kondisi bagi pembeli.
        </p>
      </header>

      <div className="space-y-8 text-sm sm:text-base text-[#5A655C] leading-relaxed">
        <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-3">
          <h2 className="font-display font-bold text-xl text-[#1D241E]">
            01. Latar Belakang & Permasalahan Harga Preloved
          </h2>
          <p>
            Banyak pakaian, sepatu, tas, dan hijab layak pakai menumpuk di
            lemari karena pemiliknya bingung menentukan harga jual yang adil.
            Jika dipatok terlalu tinggi, barang sulit laku; jika terlalu murah,
            penjual merasa dirugikan. Di sisi lain, calon pembeli kerap ragu
            karena deskripsi kondisi bersifat subjektif.
          </p>
        </section>

        <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-3">
          <h2 className="font-display font-bold text-xl text-[#1D241E]">
            02. Solusi ReWear & Cara Kerja Teknologi AI
          </h2>
          <p>
            Sebelum produk ditayangkan, ReWear memvalidasi foto agar hanya
            kategori fashion dan barang pakai personal yang masuk ke katalog.
            Selanjutnya, sistem menilai aspek kondisi spesifik sesuai kategori
            (misalnya sol dan keausan untuk sepatu, resleting dan sudut tas
            untuk tas, atau tarikan benang untuk hijab) menjadi skor 0–100.
          </p>
          <p>
            Berdasarkan skor kondisi, harga beli awal, lama penggunaan, merek,
            dan data pembanding contoh, sistem menyarankan rentang harga jual
            dalam Rupiah. Apabila model AI Vision belum aktif pada lingkungan
            server, ReWear secara terbuka menyediakan mode simulasi berbasis
            aturan yang tetap transparan dan dapat dikoreksi oleh penjual.
          </p>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="p-6 rounded-3xl bg-[#F3F6F3] border border-[#C8D7C9] space-y-2">
            <h3 className="font-display font-bold text-lg text-[#1D241E]">
              Manfaat bagi Penjual
            </h3>
            <ul className="space-y-1.5 text-sm text-[#5A655C]">
              <li>• Penentuan harga lebih cepat dan terstruktur.</li>
              <li>• Formulir dinamis sesuai kategori barang.</li>
              <li>• Katalog langsung terhubung ke seluruh pembeli.</li>
              <li>• Manajemen stok dan resi pengiriman terpadu.</li>
            </ul>
          </div>

          <div className="p-6 rounded-3xl bg-[#EFEAE0] border border-[#E5E0D5] space-y-2">
            <h3 className="font-display font-bold text-lg text-[#1D241E]">
              Manfaat bagi Pembeli
            </h3>
            <ul className="space-y-1.5 text-sm text-[#5A655C]">
              <li>• Rincian kondisi per bagian yang transparan.</li>
              <li>• Perbandingan harga penjual vs rekomendasi sistem.</li>
              <li>• Tanya jawab langsung seputar data produk.</li>
              <li>• Pelacakan status pesanan hingga barang diterima.</li>
            </ul>
          </div>
        </section>

        <section className="p-6 sm:p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-3">
          <h2 className="font-display font-bold text-xl text-[#1D241E]">
            03. Kontribusi terhadap Sustainable Fashion & Ekonomi Sirkular
          </h2>
          <p>
            Setiap barang preloved yang kembali dipakai membantu memperpanjang
            siklus hidup tekstil dan mengurangi limbah mode. Melalui ReWear,
            ekonomi sirkular menjadi kebiasaan harian yang praktis bagi Generasi
            Z, mahasiswa, dan masyarakat umum.
          </p>
        </section>

        <section className="p-6 rounded-2xl bg-[#FAF8F3] border border-[#E5E0D5] text-xs text-[#5A655C] space-y-2">
          <p className="font-semibold text-[#1D241E]">
            Transparansi Sistem Terintegrasi vs Simulasi
          </p>
          <p>
            Katalog produk, akun pengguna, keranjang, pesanan, dan riwayat
            transaksi tersimpan terpusat di basis data PostgreSQL sehingga
            sinkron antar pengguna. Pembayaran (QRIS/COD), tarif ongkos kirim,
            data harga pembanding contoh, dan pelacakan nomor resi berjalan
            dalam mode simulasi interaktif tanpa koneksi ke API gerbang
            pembayaran atau ekspedisi eksternal.
          </p>
        </section>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => onNavigate('marketplace')}
          className="px-6 py-3 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740]"
        >
          Jelajahi Produk
        </button>
        <button
          type="button"
          onClick={() => onNavigate('sell')}
          className="px-6 py-3 rounded-full bg-white border border-[#D4CEC2] text-sm font-semibold text-[#1D241E]"
        >
          Mulai Jual Barang
        </button>
      </div>
    </div>
  );
};
