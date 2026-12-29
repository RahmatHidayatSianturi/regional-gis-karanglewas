export interface VillageOfficialProfile {
  kel_desa: string;
  websiteUrl: string;
  alamatKantor: string;
  jamPelayanan: string;
  email?: string;
  telepon?: string;
  kepalaDesa?: string;
  perangkatUtama: Array<{ nama: string; jabatan: string }>;
  pembagianWilayah: string;
  batasWilayah: {
    utara: string;
    timur: string;
    selatan: string;
    barat: string;
  };
  demografi: {
    periode: string;
    totalPenduduk: number;
    lakiLaki: number;
    perempuan: number;
    kepalaKeluarga: number;
    rataJiwaPerKk: number;
    umurMedian: number;
    lamaSekolahTahun: number;
    rekamKtpElPct: number;
    usiaMuda: number;
    usiaProduktif: number;
    usiaTua: number;
    angkatanKerja: number;
    bekerja: number;
    pelajarMahasiswa?: number;
  };
  saranaPendidikan: string[];
  layananKesehatan: string[];
  potensiUnggulan: string[];
  ringkasan: string;
}

export const VILLAGE_OFFICIAL_PROFILES: Record<string, VillageOfficialProfile> = {
  Pangebatan: {
    kel_desa: 'Pangebatan',
    websiteUrl: 'https://pangebatan.desa.id/',
    alamatKantor: 'Jl. Raya Pangebatan, RT 03 / RW 02, Kec. Karanglewas, Kab. Banyumas 53161',
    jamPelayanan: 'Senin – Jumat, 08.00 – 15.30 WIB',
    email: 'pemdes@pangebatan.desa.id',
    telepon: '(0281) 6840315',
    kepalaDesa: 'Agus Suroto, S.H.',
    perangkatUtama: [
      { nama: 'Agus Suroto, S.H.', jabatan: 'Kepala Desa' },
      { nama: 'Drs. Budi Susilo', jabatan: 'Sekretaris Desa' },
      { nama: 'Susilo, S.H.', jabatan: 'Kasi Pemerintahan' },
      { nama: 'Santi Herlina', jabatan: 'Kasi Kesejahteraan' },
      { nama: 'Solimah', jabatan: 'Kasi Pelayanan' },
    ],
    pembagianWilayah:
      '2 Dusun & 8 RW (Dusun I: Grumbul Wungudadi RW 05, Kembaran RW 06, Lemah Urug RW 07, Jomblang RW 08; Dusun II: Grumbul Pangebatan RW 01–02, Rawasalak RW 03, Lebak RW 04)',
    batasWilayah: {
      utara: 'Desa Karanglewas Kidul',
      timur: 'Kel. Pasirmuncang / Purwokerto Barat',
      selatan: 'Desa Kediri',
      barat: 'Desa Tamansari',
    },
    demografi: {
      periode: 'Data Agregat Kependudukan Banyumas (Jan 2026)',
      totalPenduduk: 7085,
      lakiLaki: 3583,
      perempuan: 3502,
      kepalaKeluarga: 2373,
      rataJiwaPerKk: 2.99,
      umurMedian: 33.8,
      lamaSekolahTahun: 7.9,
      rekamKtpElPct: 98.9,
      usiaMuda: 1413,
      usiaProduktif: 5146,
      usiaTua: 526,
      angkatanKerja: 2936,
      bekerja: 2479,
      pelajarMahasiswa: 1296,
    },
    saranaPendidikan: ['SDN Pangebatan', "MI Ma'arif NU Pangebatan", 'PAUD / TK & TPQ'],
    layananKesehatan: ['Posyandu Digital Berbasis Kader', 'Rumah Desa Sehat (45 Kader Kesehatan)', 'Polindes / Poskesdes'],
    potensiUnggulan: [
      'Juara 1 Lomba Tiga Pilar Tingkat Kab. Banyumas 2026',
      'Digitalisasi Posyandu & Rumah Desa Sehat',
      'Transparansi APBDes & Layanan Mandiri Warga',
    ],
    ringkasan:
      'Desa Pangebatan merupakan desa dengan keterisian permukiman padat di bagian timur-tengah Kecamatan Karanglewas, terbagi atas 2 dusun dan 8 RW dengan layanan aktif Posyandu digital serta Rumah Desa Sehat.',
  },
  Kediri: {
    kel_desa: 'Kediri',
    websiteUrl: 'https://kediri-karanglewas.desa.id/',
    alamatKantor: 'Jl. Raya Kediri No. 06, Kec. Karanglewas, Kab. Banyumas 53161',
    jamPelayanan: 'Senin – Jumat, 08.00 – 15.30 WIB',
    email: 'kedirikaranglewas24@gmail.com',
    kepalaDesa: 'Kusto',
    perangkatUtama: [
      { nama: 'Kusto', jabatan: 'Kepala Desa' },
      { nama: 'Edi Hastomo, S.E.', jabatan: 'Sekretaris Desa' },
      { nama: 'Romy Susilo Aji, S.I.Pust', jabatan: 'Kaur Perencanaan' },
      { nama: 'Imam Kasid', jabatan: 'Ketua BPD' },
    ],
    pembagianWilayah:
      '6 RW & 25 RT mencakup Dusun Kediri, Karangblimbing, Gunung Lempuyang, Danasri, dan Jambon',
    batasWilayah: {
      utara: 'Desa Tamansari & Desa Pangebatan',
      timur: 'Desa Sidabowa, Kedungwringin & Pangebatan',
      selatan: 'Desa Karanganyar',
      barat: 'Desa Panusupan, Kedungwuluh Lor & Tamansari',
    },
    demografi: {
      periode: 'Data Agregat Kependudukan Banyumas (Jan 2026)',
      totalPenduduk: 5010,
      lakiLaki: 2536,
      perempuan: 2474,
      kepalaKeluarga: 1704,
      rataJiwaPerKk: 2.94,
      umurMedian: 33.6,
      lamaSekolahTahun: 7.12,
      rekamKtpElPct: 99.0,
      usiaMuda: 1041,
      usiaProduktif: 3491,
      usiaTua: 478,
      angkatanKerja: 1874,
      bekerja: 1563,
      pelajarMahasiswa: 843,
    },
    saranaPendidikan: [
      'SD Negeri 1 Kediri',
      'SD Negeri 2 Kediri',
      'SD Negeri Danasri',
      'TK Pertiwi 5 Kediri',
      'TK Pertiwi Danasri',
    ],
    layananKesehatan: ['Poskesdes / Bidan Desa Kediri', 'Posyandu Dusun'],
    potensiUnggulan: [
      'Kuliner UMKM Dapur Mama Laurinda (Dusun Karangblimbing)',
      'Ketahanan Pangan & Pertanian Desa (Aliran Kali Logawa)',
      'BUMDes Desa Kediri & Kesiapsiagaan Satlinmas',
    ],
    ringkasan:
      'Desa Kediri berada di sisi selatan Kecamatan Karanglewas yang dilalui aliran Kali Logawa, memiliki 5 lembaga pendidikan dasar/TK terdaftar pada portal desa, serta penguatan ketahanan pangan dan UMKM kuliner.',
  },
  Tamansari: {
    kel_desa: 'Tamansari',
    websiteUrl: 'https://tamansari-bms.desa.id/',
    alamatKantor: 'Balai Desa Tamansari, Kec. Karanglewas, Kab. Banyumas 53161',
    jamPelayanan: 'Senin – Jumat, 08.00 – 15.30 WIB',
    kepalaDesa: 'Pemerintah Desa Tamansari',
    perangkatUtama: [
      { nama: 'Warsun Ghofirin', jabatan: 'Kasi Pemerintahan' },
      { nama: 'Tjipto Nurhadi', jabatan: 'Kasi Kesejahteraan' },
      { nama: 'Lekhan', jabatan: 'Kasi Pelayanan' },
      { nama: 'Windi Astuti', jabatan: 'Kaur Keuangan' },
      { nama: 'Usman Hidayat', jabatan: 'Kepala Dusun I' },
      { nama: 'Mahtum', jabatan: 'Kepala Dusun II' },
    ],
    pembagianWilayah: 'Terdiri atas Wilayah Dusun I, Dusun II, dan Dusun III',
    batasWilayah: {
      utara: 'Karanglewas Kidul, Karanglewas Lor, Pasir Kulon, Karanggude Kulon & Karangkemiri',
      timur: 'Desa Pangebatan',
      selatan: 'Desa Panusupan & Desa Kediri',
      barat: 'Desa Pejogol',
    },
    demografi: {
      periode: 'Data Agregat Kependudukan Banyumas (Jan 2026)',
      totalPenduduk: 7231,
      lakiLaki: 3701,
      perempuan: 3530,
      kepalaKeluarga: 2432,
      rataJiwaPerKk: 2.97,
      umurMedian: 34.7,
      lamaSekolahTahun: 7.01,
      rekamKtpElPct: 99.1,
      usiaMuda: 1500,
      usiaProduktif: 4986,
      usiaTua: 745,
      angkatanKerja: 2704,
      bekerja: 2304,
      pelajarMahasiswa: 1180,
    },
    saranaPendidikan: ['PAUD / TK Desa Tamansari', 'SD Negeri di Wilayah Tamansari'],
    layananKesehatan: ['Posyandu Dusun I–III', 'Akses Layanan Puskesmas Karanglewas'],
    potensiUnggulan: [
      'UMKM Olahan Mocaf: STIBAW (Stick Bawang Mocaf) & KRIBAW (Keripik Bawang Mocaf)',
      'Kemitraan Pengabdian Masyarakat UMP (Pelatihan Mocaf)',
      'Program Perlindungan Sosial Suntela Protect',
    ],
    ringkasan:
      'Desa Tamansari adalah desa dengan jumlah penduduk terbesar di antara 4 desa fokus (7.231 jiwa / 2.432 KK) yang dikenal aktif mengembangkan UMKM olahan tepung mocaf bersama mitra perguruan tinggi.',
  },
  'Karanglewas Kidul': {
    kel_desa: 'Karanglewas Kidul',
    websiteUrl: 'https://karanglewaskidul.desa.id/',
    alamatKantor: 'Balai Desa Karanglewas Kidul, Kec. Karanglewas, Kab. Banyumas 53161',
    jamPelayanan: 'Senin – Jumat, 08.00 – 15.30 WIB',
    kepalaDesa: 'Pemerintah Desa Karanglewas Kidul',
    perangkatUtama: [
      { nama: 'Slamet Mubarok', jabatan: 'Sekretaris Desa' },
      { nama: 'Erina Paramita', jabatan: 'Kasi Pemerintahan' },
      { nama: 'Ari Widiyanto', jabatan: 'Kasi Kesejahteraan' },
      { nama: 'Ira Prananingrum, S.Sos', jabatan: 'Kasi Pelayanan' },
    ],
    pembagianWilayah: 'Terbagi dalam satuan Dusun, RW, dan RT terintegrasi layanan surat online',
    batasWilayah: {
      utara: 'Desa Pasir Kidul',
      timur: 'Kel. Pasirmuncang / Rejasari',
      selatan: 'Desa Pangebatan',
      barat: 'Desa Tamansari / Karanglewas Lor',
    },
    demografi: {
      periode: 'Data Agregat Kependudukan Banyumas (Jan 2026)',
      totalPenduduk: 5137,
      lakiLaki: 2570,
      perempuan: 2567,
      kepalaKeluarga: 1752,
      rataJiwaPerKk: 2.93,
      umurMedian: 34.4,
      lamaSekolahTahun: 9.39,
      rekamKtpElPct: 99.0,
      usiaMuda: 1021,
      usiaProduktif: 3672,
      usiaTua: 444,
      angkatanKerja: 2079,
      bekerja: 1901,
      pelajarMahasiswa: 1107,
    },
    saranaPendidikan: ['Sekolah Dasar & Jenjang Menengah Wilayah Karanglewas Kidul'],
    layananKesehatan: ['Akses Layanan Primer Puskesmas Karanglewas', 'Posyandu RW/RT'],
    potensiUnggulan: [
      'Rata-rata Lama Sekolah Tertinggi di antara 4 Desa (9,39 tahun)',
      'Komposisi Pelajar/Mahasiswa Tinggi (21,5% penduduk)',
      'Layanan Administrasi Warga & Penyusunan RKPDes Partisipatif',
    ],
    ringkasan:
      'Desa Karanglewas Kidul terletak di bagian utara zona 4 desa berbatasan langsung dengan wilayah perkotaan Purwokerto Barat (Pasirmuncang/Rejasari), dengan rata-rata lama sekolah tertinggi (9,39 tahun).',
  },
};
