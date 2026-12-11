import { Building2, ExternalLink, HeartHandshake, Landmark, MapPin, Newspaper, Users } from "lucide-react";

const SITE = "https://kelurahanduriselatan.com";

const sections = [
  {
    id: "perangkat",
    title: "Perangkat wilayah",
    icon: Users,
    intro: "Kenali pimpinan, organisasi, tugas dan Lembaga Musyawarah Kelurahan.",
    links: [
      ["Profil pimpinan", "/perangkat/page-profil-pimpinan/"],
      ["Struktur organisasi", "/perangkat/page-struktur-organisasi/"],
      ["Tugas dan fungsi", "/perangkat/page-tugas-dan-fungsi/"],
      ["LMK dan perwakilan RW", "/perangkat/page-lmk/"],
    ],
  },
  {
    id: "ppid",
    title: "PPID & informasi publik",
    icon: Landmark,
    intro: "Akses keterbukaan informasi, prosedur permohonan, keberatan, sengketa dan daftar dokumen.",
    links: [
      ["Struktur PPID", "/ppid/page-struktur-ppid/"],
      ["Tugas dan fungsi PPID", "/ppid/page-tugas-dan-fungsi-ppid/"],
      ["Maklumat pelayanan", "/ppid/page-maklumat-pelayanan-informasi/"],
      ["Waktu dan biaya layanan", "/ppid/page-waktu-dan-biaya-layanan-informasi/"],
      ["Laporan penyelesaian PPID", "/ppid/page-laporan-penyelesaian-ppid/"],
      ["Visi dan misi PPID", "/ppid/page-visi-dan-misi-ppid/"],
      ["SOP PPID", "/ppid/page-sop-ppid/"],
      ["Form permohonan informasi publik", "https://ppid.jakarta.go.id/permohonan-informasi"],
      ["Form pengajuan keberatan", "https://ppid.jakarta.go.id/pengajuan-keberatan"],
      ["Cek status permohonan", "https://ppid.jakarta.go.id/cek-status-permohonan-informasi"],
      ["Cek status keberatan", "https://ppid.jakarta.go.id/cek-status-keberatan"],
      ["Permohonan informasi", "/ppid/page-prosedur-permohonan-pelayanan-informasi/"],
      ["Pengajuan keberatan", "/ppid/page-prosedur-pengajuan-keberatan-informasi/"],
      ["Penanganan sengketa", "/ppid/page-prosedur-penanganan-sengketa-informasi/"],
      ["Penyelesaian sengketa", "/ppid/page-prosedur-permohonan-penyelesaian-sengketa-informasi/"],
      ["Dokumen informasi publik", "/ppid/page-dokumen-informasi-publik/"],
      ["Informasi setiap saat", "/ppid/page-daftar-informasi-publik-setiap-saat/"],
      ["Informasi berkala", "/ppid/page-daftar-informasi-publik-berkala/"],
      ["Informasi serta merta", "/ppid/page-daftar-informasi-publik-serta-merta/"],
    ],
  },
  {
    id: "wilayah",
    title: "Informasi wilayah",
    icon: Building2,
    intro: "Program, agenda, data dan publikasi wilayah Duri Selatan.",
    links: [
      ["Inovasi dan prestasi", "/informasi-wilayah/page-inovasi-dan-prestasi/"],
      ["Kalender kegiatan wilayah", "/informasi-wilayah/page-kalender-kegiatan/"],
      ["Infografis", "/informasi-wilayah/page-infografis/"],
      ["Publikasi statistik", "/informasi-wilayah/page-publikasi-statistik/"],
      ["Satu Data Kelurahan", "/informasi-wilayah/page-satu-data-kelurahan/"],
    ],
  },
  {
    id: "fasilitas",
    title: "Fasilitas & akses",
    icon: MapPin,
    intro: "Temukan sarana layanan kesehatan, pendidikan, transportasi, PTSP dan ruang warga.",
    links: [
      ["Kesehatan", "/fasilitas/page-kesehatan/"],
      ["Pendidikan", "/fasilitas/page-pendidikan/"],
      ["Transportasi", "/fasilitas/page-transportasi/"],
      ["PTSP", "/fasilitas/page-ptsp/"],
      ["Kanal pengaduan", "/fasilitas/page-kanal-pengaduan/"],
      ["Tempat ibadah", "/fasilitas/page-tempat-ibadah/"],
      ["RPTRA", "/fasilitas/page-rptra/"],
    ],
  },
  {
    id: "pelayanan",
    title: "Pelayanan kependudukan",
    icon: HeartHandshake,
    intro: "Persyaratan dan alur layanan tetap merujuk ke situs kelurahan agar selalu mutakhir.",
    links: [
      ["Kartu Keluarga", "/pelayanan/page-kartu-keluarga/"],
      ["KTP elektronik", "/pelayanan/page-kartu-tanda-penduduk-elektronik/"],
      ["Kartu Identitas Anak", "/pelayanan/page-kartu-identitas-anak/"],
      ["Pindah penduduk", "/pelayanan/page-pindah-penduduk-antar-wilayah/"],
      ["Akta kelahiran", "/pelayanan/page-akta-kelahiran/"],
      ["Akta kematian", "/pelayanan/page-akta-kematian/"],
      ["Akta perkawinan", "/pelayanan/page-akta-perkawinan/"],
      ["Akta perceraian", "/pelayanan/page-akta-perceraian/"],
    ],
  },
] as const;

const news = [
  ["Kader PKK semarakkan HUT RI", "/berita/kader-pkk-duri-selatan-semarakkan-hut-ri-dengan-beragam-perlombaan/"],
  ["Pemilahan sampah RW 04", "/berita/petugas-tempeli-stiker-pilah-sampah-di-rumah-warga-rw-04-duri-selatan/"],
  ["Kebun hidroponik RW 05", "/berita/perangkat-kecamatan-tambora-tinjau-kebun-hidroponik-rw-05-duri-selatan/"],
  ["Siskamling RW 05", "/berita/penerapan-siskamling-one-gate-system-di-rw-05-duri-selatan/"],
  ["Kegiatan Tampan di RW 05 dan 06", "/berita/ratusan-petugas-gabungan-lakukan-tampan-di-rw-05-dan-6-duri-selatan/"],
  ["Posbindu lansia RW 01", "/berita/warga-lansia-duri-selatan-antusias-ikut-layanan-kesahatan-posbindu-rw-01/"],
  ["Pembinaan kader PKK", "/berita/kunjungan-ke-duri-selatan-ketua-pkk-jakbar-tegaskan-sme-untuk-pembinaan/"],
  ["Bantuan PMI untuk penyintas kebakaran", "/berita/pmi-jakbar-distribusi-bantuan-buat-penyintas-kebakaran-di-duri-selatan/"],
  ["Bantuan Sudis Sosial untuk penyintas kebakaran", "/berita/sudis-sosial-jakbar-salurkan-bantuan-penyintas-kebakaran-di-duri-selatan/"],
] as const;

function SourceLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href.startsWith("https://") ? href : `${SITE}${href}`} target="_blank" rel="noopener noreferrer" className="kelurahan-link">
      <span>{children}</span><ExternalLink className="h-4 w-4 shrink-0" aria-hidden />
    </a>
  );
}

export default function KelurahanPage() {
  return (
    <div className="space-y-6 pb-8">
      <header className="kelurahan-hero">
        <div className="relative z-10 max-w-2xl space-y-3">
          <p className="text-xs font-black uppercase tracking-[.22em] text-fam-ink/70">Ruang warga · Tambora, Jakarta Barat</p>
          <h1 className="text-3xl font-black leading-tight sm:text-5xl">Kenali Kelurahan<br />Duri Selatan</h1>
          <p className="max-w-xl text-sm font-semibold leading-relaxed sm:text-base">
            Hal-hal kecil yang menghubungkan keluarga dan lingkungan. Profil, layanan, informasi publik dan kegiatan wilayah dalam satu tempat.
          </p>
          <a className="btn-puffy px-5 py-3 text-sm" href={SITE} target="_blank" rel="noopener noreferrer">
            Kunjungi situs kelurahan <ExternalLink className="h-4 w-4" />
          </a>
        </div>
        <img src="/icons/icon-512.png" alt="" className="absolute -bottom-10 -right-10 w-40 rotate-12 rounded-[3rem] opacity-30 sm:right-4 sm:w-56" />
      </header>

      <div className="grid min-w-0 gap-4 sm:grid-cols-3">
        {[["34,3 Ha", "Luas wilayah"], ["6 RW / 70 RT", "Lingkungan"], ["16.598", "Penduduk (data 2025)"]].map(([value, label]) => (
          <div key={label} className="card-3d p-5">
            <p className="text-2xl font-black text-[#aa3d76]">{value}</p>
            <p className="text-sm font-bold text-muted-foreground">{label}</p>
          </div>
        ))}
      </div>
      <div className="grid min-w-0 gap-4 lg:grid-cols-2">
        <section className="card-3d space-y-3 p-5 sm:p-7">
          <h2 className="text-xl font-black">Cerita wilayah</h2>
          <p className="text-sm leading-relaxed">Nama Duri berasal dari tumbuhan berduri yang digunakan masyarakat Betawi sebagai perlindungan. Wilayah ini dahulu dikenal sebagai Angke Duri; pada 1966, wilayah Angke Duri dibagi menjadi kelurahan Duri dan Angke.</p>
          <p className="text-sm leading-relaxed">Duri Selatan berada di Kecamatan Tambora, Jakarta Barat. Batas wilayahnya: Duri Utara di utara, Duri Pulo di selatan, Kalianyar di barat dan Tanah Sereal di timur.</p>
          <SourceLink href="/">Baca sejarah, geografi & demografi lengkap</SourceLink>
        </section>
        <section className="card-3d space-y-3 p-5 sm:p-7">
          <h2 className="text-xl font-black">Pelayanan sepenuh hati</h2>
          <p className="text-sm leading-relaxed">Arah pelayanan wilayah: cepat, tepat, efisien, transparan; memperkuat SDM aparatur, menjaga lingkungan padat penduduk tetap bersih dan asri, serta memberdayakan ekonomi warga.</p>
          <p className="text-sm font-bold">Lurah: Dwi Cahyono, S.H.</p>
          <SourceLink href="/perangkat/page-profil-pimpinan/">Lihat profil pimpinan</SourceLink>
        </section>
      </div>

      <section className="card-3d space-y-3 p-5 sm:p-7">
        <h2 className="text-xl font-black">Kantor & kontak</h2>
        <p className="text-sm leading-relaxed">Jl. Duri Selatan VIII No.9 RT.04 RW.05, Kelurahan Duri Selatan, Kecamatan Tambora, Jakarta Barat, DKI Jakarta 11270.</p>
        <p className="text-sm text-muted-foreground">Informasi publik PPID: Senin–Kamis 08.00–16.00 WIB, Jumat 08.00–16.30 WIB. Konfirmasi jam layanan langsung sebelum berkunjung.</p>
        <SourceLink href="/ppid/page-waktu-dan-biaya-layanan-informasi/">Jam & biaya resmi layanan informasi</SourceLink>
      </section>

      <nav aria-label="Bagian halaman kelurahan" className="flex flex-wrap gap-2">
        {sections.map((section) => <a key={section.id} href={`#${section.id}`} className="btn-soft px-4 py-2 text-xs">{section.title}</a>)}
        <a href="#berita" className="btn-soft px-4 py-2 text-xs">Berita</a>
      </nav>
      {sections.map(({ id, title, icon: Icon, intro, links }) => (
        <section key={id} id={id} className="card-3d scroll-mt-24 space-y-4 p-5 sm:p-7">
          <div className="flex min-w-0 items-start gap-3">
            <div className="kelurahan-icon"><Icon className="h-5 w-5" /></div>
            <div className="min-w-0">
              <h2 className="text-xl font-black">{title}</h2>
              <p className="text-sm text-muted-foreground">{intro}</p>
            </div>
          </div>
          <div className="grid min-w-0 gap-2 sm:grid-cols-2">
            {links.map(([label, href]) => <SourceLink key={href} href={href}>{label}</SourceLink>)}
          </div>
        </section>
      ))}
      <section id="berita" className="card-3d scroll-mt-24 space-y-4 p-5 sm:p-7">
        <div className="flex items-center gap-3"><div className="kelurahan-icon"><Newspaper className="h-5 w-5" /></div><h2 className="text-xl font-black">Kabar wilayah</h2></div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
          {news.map(([label, href]) => <SourceLink key={href} href={href}>{label}</SourceLink>)}
          <SourceLink href="/berita/">Seluruh berita terbaru</SourceLink>
        </div>
      </section>
      <p className="text-center text-xs text-muted-foreground">
        Ringkasan data dari <a href={SITE} target="_blank" rel="noopener noreferrer" className="underline">kelurahanduriselatan.com</a>; angka, pejabat dan persyaratan dapat berubah. Tautan menuju informasi resmi yang diperbarui oleh pengelola situs.
      </p>
    </div>
  );
}
