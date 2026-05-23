/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { QuizQuestion } from '../types';

export const ALL_REAL_QUIZZES: QuizQuestion[] = [
  // ==========================================
  // MUDAH (20 Questions - 10-15 XP)
  // ==========================================
  {
    id: 'q_m_1',
    question: 'Bahan sisa konsumsi rumah tangga manakah yang cocok diubah menjadi pupuk kompos organik?',
    options: [
      'Gelas kaca bekas sirup',
      'Sisa kulit jeruk manis & potongan sayuran',
      'Kemasan aluminium foil bekas snack',
      'Kaleng minuman bersoda bahan logam'
    ],
    correctAnswer: 1,
    explanation: 'Sisa kulit buah dan sayuran mengandung materi hayati yang mudah lapuk dan terurai secara mikrobial menjadi nutrisi penyubur tanah (kompos).',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_2',
    question: 'Berapa tahunkah waktu yang dibutuhkan bumi untuk menguraikan botol plastik sekali pakai secara alami?',
    options: [
      'Sekitar 2 sampai 5 tahun',
      'Mencapai 450 - 500 tahun lamanya',
      'Kurang lebih 20 tahun saja',
      'Hanya perlu waktu 6 bulan'
    ],
    correctAnswer: 1,
    explanation: 'Plastik jenis PET (botol plastik sekali pakai) memiliki jalinan polimer hidrofobik yang kokoh, sehingga mikroba membutuhkan waktu sekitar 450 tahun untuk mendegradasi strukturnya.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_3',
    question: 'Wadah tempat sampah berwarna biru di area publik dipersiapkan untuk menampung jenis sampah apa?',
    options: [
      'Pecahan kaca and sisa botol obat',
      'Sampah sisa makanan berkuah',
      'Kertas kering, dokumen bekas, dan karton cokelat',
      'Logam berat seperti baterai bekas'
    ],
    correctAnswer: 2,
    explanation: 'Wadah biru ditujukan khusus untuk mendaur ulang kertas kering bersih agar serat selulusanya terlindungi dari kelembaban dan sisa residu sampah lain.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_4',
    question: 'Aksi menggunakan tas kain kanvas berulang kali saat belanja menggantikan kantong plastik sekali pakai merepresentasikan langkah...',
    options: [
      'Recycle (Daur ulang)',
      'Re-create (Menciptakan kembali)',
      'Reduce (Pengurangan sampah di hulu)',
      'Replacement (Pembuangan limbah kota)'
    ],
    correctAnswer: 2,
    explanation: 'Menggunakan tas kain berulang adalah tindakan Reduce karena mencegah sampah kantong plastik tercipta sejak awal di hulu aktivitas belanja umum.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_5',
    question: 'Kelompok sisa metabolisme yang mudah terurai oleh bakteri tanah di pekarangan dinamakan...',
    options: [
      'Sampah Anorganik',
      'Sampah Organik',
      'Sampah B3 Industri',
      'Sampah Residu Sintetis'
    ],
    correctAnswer: 1,
    explanation: 'Sampah organik terbentuk dari sel-sel organisme hidup yang secara evolusi telah didampingi mikroba pengurai alami di permukaan tanah bumi.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_6',
    question: 'Apakah botol kaca bekas sirup atau stoples gelas dapat dilebur dan didaur ulang terus-menerus?',
    options: [
      'Ya, kualitas kaca murni tidak berkurang meskipun dilebur berulang kali',
      'Tidak, kaca hanya bisa didaur ulang maksimal dua kali peleburan',
      'Bisa, asalkan dicampur dengan plastik transparan',
      'Tidak bisa sama sekali karena serat kaca cepat retak'
    ],
    correctAnswer: 0,
    explanation: 'Kaca terbuat dari silika murni yang dapat dicairkan dan dibentuk ulang berulang kali tanpa mengalami kehilangan ketahanan molekular dan kejernihannya.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_7',
    question: 'Apa akibat buruk utama jika sampah plastik sekali pakai menutupi kawasan terumbu karang di dasar laut?',
    options: [
      'Terumbu karang menjadi lebih berwarna',
      'Karang terhalang dari cahaya matahari dan oksigen sehingga perlahan mati',
      'Ikan-ikan besar menjadikannya tempat bertelur aman',
      'Suhu dasar laut menjadi sangat dingin'
    ],
    correctAnswer: 1,
    explanation: 'Plastik yang terombang-ambing di laut dapat tersangkut di koloni karang, menghalangi fotosintesis zooxanthellae, serta menyebabkan infeksi bakteri pembunuh karang.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_8',
    question: 'Mengapa kita disarankan menghemat air bersih meskipun wilayah kita tidak sedang mengalami kemarau panjang?',
    options: [
      'Agar tagihan PDAM bulanan selalu nol rupiah',
      'Untuk meredam konsumsi energi listrik pompa dan kimia penjernihan air bersih di pusat pengolahan',
      'Agar air sungai meluap memicu pasangnya arus laut',
      'Sebab air bersih dapat melarutkan tabung plastik di pipa semen'
    ],
    correctAnswer: 1,
    explanation: 'Penyulingan, penjernihan pompa jarak jauh, dan distribusi air bersih mengonsumsi energi listrik yang sangat masif, sehingga hemat air turut mengurangi emisi pembangkit listrik batu bara.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_9',
    question: 'Logam ringan yang paling sering digunakan untuk membuat kaleng minuman bersoda dan dapat didaur ulang selamanya adalah...',
    options: [
      'Besi tuang karat',
      'Aluminium murni',
      'Timah solder',
      'Tembaga merah'
    ],
    correctAnswer: 1,
    explanation: 'Daur ulang aluminium menghemat hingga 95% energi dibanding menambang bijih boksit mentah dari perut bumi, menjadikannya salah satu material daur ulang paling bernilai.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_10',
    question: 'Di antara kebiasaan harian berikut, mana aktivitas sederhana yang melepaskan emisi gas karbon paling besar di udara?',
    options: [
      'Berjalan kaki di trotoar rindang',
      'Mengendarai mobil berbahan bakar bensin sendirian untuk jarak dekat',
      'Membaca e-book di tablet ramah lingkungan',
      'Menanam tanaman hias di pekarangan rumah'
    ],
    correctAnswer: 1,
    explanation: 'Kendaraan pribadi bermotor membakar bahan bakar fosil mentah secara kurang efisien per kapita jika hanya diisi satu orang, menyumbang emisi karbondioksida langsung ke udara.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_11',
    question: 'Mengapa keberadaan pohon di daerah perkotaan berperan vital dalam menjaga kesehatan atmosfer lokal?',
    options: [
      'Pohon menyerap karbondioksida untuk fotosintesis dan menghasilkan paru-paru oksigen jernih',
      'Batang pohon dapat meredam guncangan gempa bumi secara merata',
      'Daun pohon menyerap limbah plastik terbang dari udara',
      'Pohon memancarkan sinar ultraviolet penolak nyamuk DBD'
    ],
    correctAnswer: 0,
    explanation: 'Melalui proses fotosintesis alami merangsang daun, tanaman menyerap gas CO2 (penyebab utama pemanasan global) lalu mengunci karbon tersebut di batang kayu dan melepas oksigen segar.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_12',
    question: 'Warna tempat sampah bertema merah dalam manajemen limbah nasional disiapkan bagi barang bekas apa?',
    options: [
      'Kertas bekas kantor dan buku tulis usang',
      'Limbah B3 yang berisiko bahaya atau bahan beracun',
      'Kulit buah basah dan tulang ikan',
      'Botol minuman kemasan air mineral plastik'
    ],
    correctAnswer: 1,
    explanation: 'Merah melambangkan bahaya, digunakan khusus menyimpan baterai bekas, wadah toner, sisa pestisida, aerosol, agar penanganannya diisolasi demi keselamatan petugas.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_13',
    question: 'Aksi mempergunakan botol kaca sisa selai buah sebagai pot tanaman hias air di rumah terhitung sebagai contoh tindakan...',
    options: [
      'Rethink (Memikirkan ulang)',
      'Reuse (Menggunakan kembali)',
      'Recycle (Daur ulang material murni)',
      'Reduce (Pengurangan sumber limbah)'
    ],
    correctAnswer: 1,
    explanation: 'Reuse berfokus langsung menggunakan wadah kosmetika sisa tanpa merusak atau merubah komposisi kimianya dasar botol guna fungsionalitas berbeda.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_14',
    question: 'Apa kontribusi terburuk hilangnya area hutan basah akibat pembalakan liar liar terhadap sirkulasi panas bumi?',
    options: [
      'Angin badai bertiup lebih lambat',
      'Melemahnya penyerap gas rumah kaca alami sehingga mempercepat pemanasan global',
      'Ikan sungai bermigrasi ke samudra pasifik',
      'Kadar gas nitrogen meningkat secara ekstrem di gurun pasir'
    ],
    correctAnswer: 1,
    explanation: 'Hutan bertindak selaku penyerap karbon berskala raksasa (carbon sink). Deforestasi melepas kembali gigaton gas CO2 terperangkap ke langit bebas.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_15',
    question: 'Kategori sumber daya energi ramah lingkungan yang tidak akan pernah habis meskipun dieksploitasi terus-menerus adalah...',
    options: [
      'Batu bara hitam tambang dalam',
      'Energi panas matahari, gerak angin, dan gelombang laut',
      'Gas bumi cair mentah',
      'Minyak bumi kilang lepas pantai'
    ],
    correctAnswer: 1,
    explanation: 'Energi terbarukan (hijau) memanfaatkan hukum ketetapan sirkulasi alamiah bumi sehingga energinya terus ada tanpa menghasilkan emisi gas kotor.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_16',
    question: 'Mengapa sedotan plastik sekali pakai kini dilarang di berbagai restoran peduli alam dan disarankan diganti bambu atau stainless?',
    options: [
      'Sebab sedotan plastik rasanya sangat hambar',
      'Karena sedotan plastik sulit dipilah dan sering melukai saluran pernapasan burung air dan pencernaan penyu laut',
      'Karena sedotan stainless menyerap vitamin es teh',
      'Agar memotong biaya sedotan dari kas pimpinan resto'
    ],
    correctAnswer: 1,
    explanation: 'Sedotan plastik terlalu ringan dan tipis untuk disortir instalasi daur ulang besar. Meraka sering hanyut terbawa badai mengotori muara pantai laut.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_17',
    question: 'Manakah cara paling bijak saat membuang tumpukan koran dan kardus mie instan bekas di rumah kita?',
    options: [
      'Membakarnya langsung di tempat pembuangan terbuka agar halaman terlihat bersih seketika',
      'Melipat merata kardus secara pipih lalu mengikat sisa kertas agar bersih diserahkan bagi agen daur ulang',
      'Mencampurnya langsung dengan sisa kuah dapur sayuran',
      'Membuangnya satu per satu ke sela selokan sungai'
    ],
    correctAnswer: 1,
    explanation: 'Memipihkan kardus menghemat ruang wadah daur ulang, sementara memisahkan kertas basah dari pengotor minyak menjaga nilai serat selulosa daur ulang tinggi.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_18',
    question: 'Mengapa mematikan AC dan lampu kamar tidur ketika Anda pergi beraktivitas di luar rumah mendukung penyelamatan ekosistem?',
    options: [
      'AC mati terhindar dari karat cuaca tropis',
      'Mengurangi jumlah energi batu bara yang harus dibakar pembangkit listrik sehingga menurunkan emisi karbon global',
      'Agar pencuri mengira tidak ada penghuni di rumah',
      'Sebab lampu menyala lama melarutkan gas oksigen ruangan'
    ],
    correctAnswer: 1,
    explanation: 'Sebagian besar listrik perkotaan masih dibangkitkan dari batu bara fosil. Kurangnya pemakaian listrik berarti menurunkan jumlah asap karbon merusak kutub utara.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_19',
    question: 'Apa tujuan utama dilakukannya kampanye pemisahan jenis sampah sejak dari lingkungan keluarga kita?',
    options: [
      'Hanya mencari kesibukan tambahan bagi anggota keluarga',
      'Mencegah pencemaran silang sisa organik basah merusak bahan anorganik layak daur ulang',
      'Supaya kita mendapat pujian dari ketua rukun tetangga setempat',
      'Agar sisa makanan kotor terkumpul aman menghindari lalat'
    ],
    correctAnswer: 1,
    explanation: 'Sampah tercampur sulit sekali diurai dan didaur ulang industri. Memisahkan di rumah menjamin kertas tetap kering dan plastik bersih bebas busuk sisa masakan.',
    difficulty: 'Mudah'
  },
  {
    id: 'q_m_20',
    question: 'Apakah dampak buruk yang tidak terduga dari kebiasaan membuang sisa-sisa makanan piring secara sembarangan hingga busuk di tong sampah basah padat?',
    options: [
      'Serangga predator bermigrasi ke kebun kopi',
      'Sisa makanan membusuk tanpa udara melepas gas metana (pemicu pemanasan global kuat) ke atmosfer bebas',
      'Lalat punah akibat keracunan asam organik tinggi',
      'Suhu tanah pekarangan meningkat tajam terbakar'
    ],
    correctAnswer: 1,
    explanation: 'Limbah makanan basah padat di TPA menumpuk anaerobik menghasilkan metana (CH4), gas rumah kaca yang 25 kali lipat lebih dahsyat mengurung hawa panas dibanding CO2.',
    difficulty: 'Mudah'
  },

  // ==========================================
  // SEDANG (20 Questions - 20-25 XP)
  // ==========================================
  {
    id: 'q_s_1',
    question: 'Gas apa yang dibebaskan secara masif dari pembusukan timbunan sampah makanan anaerobik di dasar bukit TPA terbuka?',
    options: [
      'Gas Argon murni',
      'Gas Karbon Monoksida terlarut',
      'Gas Metana (CH4)',
      'Sintetis Kloro-fluorometana kental'
    ],
    correctAnswer: 2,
    explanation: 'Limbah organik basah padat yang terkubur tumpukan anorganik di TPA terurai tanpa paparan oksigen (anaerobik), menghasilkan metana bersuhu tinggi mudah terbakar.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_2',
    question: 'Nama cairan ajaib serbaguna hasil fermentasi sisa kulit buah manis dicampur gula merah adalah...',
    options: [
      'Bio-Solar biodiesel alami',
      'Eco-Enzyme ramah lingungan',
      'Kerosene etanol pekat',
      'Cairan Klorin reaktif'
    ],
    correctAnswer: 1,
    explanation: 'Eco-Enzyme diproses dari fermentasi sampah kulit buah masam/manis dengan air gula pasir/merah, bertindak sebagai pembersih alami, penolak hama, dan antiseptik.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_3',
    question: 'Plastik jenis nomor 1 dengan simbol segitiga PET atau PETE umumnya dimanfaatkan industri minuman ramah lingkungan sebagai...',
    options: [
      'Botol air mineral transparan fleksibel',
      'Styrofoam pembungkus mi rebus mangkok',
      'Pipa paralon saluran air mandi',
      'Wadah ember cuci baju tebal'
    ],
    correctAnswer: 0,
    explanation: 'Polyethylene Terephthalate (PET) bersifat kuat, jernih, dan aman untuk sekali pakai konsumsi, berkategori plastic paling ramah untuk dilelehkan kembali.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_4',
    question: 'Mengapa membuang sisa-sisa baterai alkali bekas atau ponsel mati ke dalam tempat sampah rumah tangga biasa dilarang keras?',
    options: [
      'Baterai bekas menghabiskan kuota bensin truk pengangkut',
      'Logam berat seperti kadmium, nikel, dan timbal di dalamnya dapat larut mencemari air bawah tanah tanah pemukiman',
      'Sisa energi di baterai bisa menarik sambaran petir ke truk sampah',
      'Baterai bekas menimbulkan aroma tidak sedap di pembuangan'
    ],
    correctAnswer: 1,
    explanation: 'Limbah elektronik mengandung logam berat neurotoksik yang sulit diurai alamiah, merusak ginjal manusia jika masuk ke rantai konsumsi sumur residu air.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_5',
    question: 'Kumpulan pecahan plastik sisa ukuran kurang dari 5 milimeter yang mencemari jaringan plankton dan lambung ikan laut disebut...',
    options: [
      'Polimer Makro',
      'Serat Silikon cair',
      'Mikroplastik',
      'Nano-Karbon nilon tebal'
    ],
    correctAnswer: 2,
    explanation: 'Mikroplastik adalah partikel pecahan kecil akibat abrasi air, erosi panas UV dari sampah plastik besar di laut yang kemudian tak sengaja termakan oleh ikan laut kecil.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_6',
    question: 'Gas Karbon Dioksida (CO2) yang kita lepaskan dari cerobong pabrik batu bara dan knalpot motor sanggup terperangkap bertahan di atmosfer bumi selama...',
    options: [
      'Kurang dari 24 jam saja',
      'Sekitar 3 sampai 5 hari angin bertiup',
      'Hingga puluhan sampai ratusan tahun lamanya',
      'Maksimal hanya 12 bulan kalender'
    ],
    correctAnswer: 2,
    explanation: 'Karbon dioksida memiliki ketahanan luar biasa di selubung stratosfer bumi, bertindak sebagai perangkap panas harian yang melarutkan pencairan gletser es kutub.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_7',
    question: 'Aksi kreasi merajut lembaran-lembaran gelas plastik kopi bekas sachet menjadi tikar karpet santai fungsional bernilai seni tinggi dinamakan...',
    options: [
      'Pre-cycling',
      'Re-branding',
      'Upcycling (Peningkatan kegunaan sampah)',
      'Downscaling bahan fiber harian'
    ],
    correctAnswer: 2,
    explanation: 'Upcycling mengedepankan kreativitas mengubah limbah sisa kosmetik secara langsung tanpa merusak bentuk dasar menjadi estetika benda pakai berharga ekonomis bagus.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_8',
    question: 'Mengapa area penanaman Hutan Mangrove (Bakau) di sepanjang muara pantai bertindak krusial bagi kehidupan pesisir dunia?',
    options: [
      'Akar pohon mangrove menangkap sisa minyak solar terbakar di pesisir pesisir',
      'Akar bakau menahan hantaman erosi ombak laut, badai tsunami, dan bertindak sebagai sarang bertelur aneka biota laut',
      'Menyebarkan gas nitrogen hangat pembasmi virus udara',
      'Menghasilkan kayu bakar terapung terbaik sepanjang pantai'
    ],
    correctAnswer: 1,
    explanation: 'Hutan mangrove menyerap karbon super-masif (Blue Carbon), menyaring zat sedimen kotor daratan agar air laut pesisir jernih terjaga kesehatan terumbu karangnya.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_9',
    question: 'Barang bekas tabung seng semprotan minyak wangi (aerosol) bekas di rumah digolongkan sebagai kategori sampah...',
    options: [
      'Plastik daur ulang lunak',
      'Sampah B3 korosif berisiko meledak',
      'Organik kering kayu lapuk',
      'Logam baja luncur murni sekali pakai'
    ],
    correctAnswer: 1,
    explanation: 'Kaleng aerosol bertekanan menyimpan sisa senyawa propelan yang mudah meledak jika terpapar api atau tergencet pisau penanganan mesin pemilah kota.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_10',
    question: 'Di antara energi berikut, mengapa energi angin dan kincir koral laut didapuk aman tanpa menghasilkan gas rumah kaca?',
    options: [
      'Pembangkit angin mengeluarkan oksigen cair dari kipasnya',
      'Generator turbin murni memutar energi mekanis alamiah magnet bumi tanpa proses pembakaran senyawa fosil kimiawi',
      'Turbin angin menyerap panas sinar surya secara langsung',
      'Angin mereduksi molekul debu semen di atmosfer'
    ],
    correctAnswer: 1,
    explanation: 'Turbin memanfaatkan putaran bilah udara murni memutar rotor tembaga menghasilkan beda potensial listrik nol emisi beracun.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_11',
    question: 'Simbol khusus sertifikasi "Ecolabel" berupa lambang daun atau tunas pada kardus buku tulis menandakan bahwa...',
    options: [
      'Produk tersebut rasanya aman dikonsumsi manusia',
      'Bahan kertas diperoleh dari hutan industri yang dikelola lestari lingkungan dan proses produksinya rendah polusi',
      'Kertas tersebut antikarat air meskipun direndam embun',
      'Harga kertas tersebut diatur pemerintah rukun tetangga setempat'
    ],
    correctAnswer: 1,
    explanation: 'Ecolabel menjamin rantai pasokan bahan ramah ekologi, mencegah penebangan hutan hujan asli ilegal dengan memprioritaskan sertifikasi kelestarian alam.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_12',
    question: 'Pembuatan lubang silindris tegak biopori di sela-sela tamah kebun perkotaan memiliki kegunaan hebat untuk...',
    options: [
      'Menyimpan persediaan minyak sumur untuk kebutuhan mendesak',
      'Meningkatkan daya serap air tanah pencegah banjir banjir lokal serta wadah pengolahan sisa makanan dahlia',
      'Mengurangi suhu tanah agar aspal tidak memuai',
      'Tempat perlundungan lalat buah liar dari teror hujan lebat'
    ],
    correctAnswer: 1,
    explanation: 'Biopori mengaktifkan fauna tanah (cacing dan mikroba) membuat terowongan alami yang luar biasa menyerap tumpahan limpasan hujan agar tidak menggenang.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_13',
    question: 'Senyawa kimia pengkondisi udara Freon lama (CFC atau Chlorofluorocarbon) kini dilarang karena...',
    options: [
      'Merusak kekuatan generator kelistrikan rumah tangga',
      'Bereaksi merusak lapisan ozon pelindung bumi pemicu peningkatan radiasi sinar UV dermatologis kanker kulit',
      'CFC mempercepat karat pipa tembaga dinding kamar tidur',
      'CFC mempercepat pertumbuhan lumut liar di teras semen'
    ],
    correctAnswer: 1,
    explanation: 'Molekul klorin bebas dari CFC lepas berikatan memotong ikatan gas ozon (O3) di stratosfer, melubangi kubah perisai bumi dari badai badai matahari.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_14',
    question: 'Apakah yang dimaksud dengan istilah "Jejak Karbon" (Carbon Footprint) yang saat ini sering disoroti ilmuwan dunia?',
    options: [
      'Jumlah partikel jelaga ban komuter yang menempel di aspal raya',
      'Total emisi gas rumah kaca akibat keseluruhan rekam jejak aktivitas harian, transportasi, dan konsumsi pangan kita sehari-hari',
      'Bekas telapak kaki hitam para pekerja pabrik batu bara',
      'Sisa pembusukan pohon purba jutaan tahun lalu'
    ],
    correctAnswer: 1,
    explanation: 'Mulai dari sarapan daging sapi, charger gawai semalaman, menaiki roda empat, menyuplai total sirkulasi gas rumah kaca yang dinamai timbunan jejak karbon personal.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_15',
    question: 'Sebutan bagi kemampuan daya tahan alamiah suatu barang atau material mentah agar bertahan lama menghindari cepat terbuang sebagai limbah serpihan sampah adalah...',
    options: [
      'Durabilitas (durability)',
      'Elastisitas polimer',
      'Korosivitas logam kimia',
      'Transparansi murni'
    ],
    correctAnswer: 0,
    explanation: 'Memprioritaskan durabilitas tinggi saat belanja barang mencegah pemborosan ekstraksi manufaktur barang baru yang merugikan kelestarian paru-paru bumi.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_16',
    question: 'Mengapa pembakaran sampah di ruang terbuka pemukiman (open burning) dilarang ketat oleh undang-undang perlindungan lingkungan?',
    options: [
      'Because abu pembakaran mengotori pagar rumah',
      'Sebab melepas zat kimiawi beracun karsinogen Dioksin dan Furan pembakar paru-paru hewan penyerangan asma manusia',
      'Karena menutup rute penerbangan pesawat komersial rute lokal',
      'Membakar sampah mengundang sambaran halilintar di siang terik'
    ],
    correctAnswer: 1,
    explanation: 'Pembakaran suhu rendah di pekarangan tidak sempurna mengoksidasi senyawa klorin plastik, menciptakan racun organoklorin mematikan di udara dingin harian.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_17',
    question: 'Pusaran sampah terapung raksasa di samudera lepas akibat arus putar arus air yang menumpuk berton-ton plastik dunia disebut...',
    options: [
      'Great Blue Lagoon',
      'Great Pacific Garbage Patch (Pusaran Plastik Pasifik)',
      'Mariana Trench Garbage Area',
      'Coral Swirl Zone'
    ],
    correctAnswer: 1,
    explanation: 'Arus pusar samudra pulau pasifik (Gyre) menjebak dan mengonsentrasikan polusi plastik dari aneka benua, menciptakan benua terapung toksik berbahaya bagi satwa.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_18',
    question: 'Konsep gaya hidup "Zero Waste" bertekad keras untuk...',
    options: [
      'Melarang pabrik mencetak bahan kebutuhan sandang selamanya',
      'Merancang siklus hidup produk yang meminimalkan timbulan sampah agar tidak ada sisa bahan dibuang ke TPA kota',
      'Memindahkan seluruh pabrik daur ulang ke daerah pegunungan sunyi',
      'Membayar jasa swasta untuk menimbun sampah anorganik di bawah laut'
    ],
    correctAnswer: 1,
    explanation: 'Zero waste mengupayakan penutupan arus limbah melingkar dengan mendesain barang siap daur, membatasi penggunaan barang pakai buang.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_19',
    question: 'Suhu permukaan air laut dunia bertambah panas secara bertahap akibat gas rumah kaca berlebih. Proses pemanasan konstan bumi ini dikenal sebagai...',
    options: [
      'Presipitasi Laut Tropis',
      'Pemanasan Global (Global Warming)',
      'Tektonik Lempeng Samudra',
      'Gelombang El-Nino murni'
    ],
    correctAnswer: 1,
    explanation: 'Radiasi infra merah matahari terjebak oleh partikel polutan gas rumah kaca di atas kubah awan bumi, memicu mencairnya tudung tundra es antartika.',
    difficulty: 'Sedang'
  },
  {
    id: 'q_s_20',
    question: 'Apa arti utama dari label kata "Biodegradable" yang sering terpampang pada kantong belanja modern?',
    options: [
      'Mengandung bahan pengawet agar tahan benturan setahun',
      'Kemampuan bahan tersebut hancur membusuk terurai alami dimakan aksi cacing atau jamur di dalam tanah basah',
      'Mengeluarkan bau wangi menyengat segar di ruang dapur',
      'Anti terhadap air hujan asam'
    ],
    correctAnswer: 1,
    explanation: 'Plastik biodegradable dirancang dari pati tanaman tebu/jagung agar lekas luluh oleh organisme dekomposer tanah dalam hitungan minggu.',
    difficulty: 'Sedang'
  },

  // ==========================================
  // SULIT (20 Questions - 30-35 XP)
  // ==========================================
  {
    id: 'q_su_1',
    question: 'Nama kesepakatan internasional mengikat yang diteken tahun 1997 di Jepang untuk memaksa negara industri menekan emisi gas CO2 adalah...',
    options: [
      'Protokol Kyoto',
      'Konvensi Jenewa Ekologi',
      'Perjanjian G20 Tokyo',
      'Pakta Montreal Hijau'
    ],
    correctAnswer: 0,
    explanation: 'Protokol Kyoto menetapkan batasan emisi berbasis hukum internasional bagi gas rumah kaca demi menghambat kerusakan atmosfer kelestarian bumi.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_2',
    question: 'Model ekonomi yang mengalihkan gaya linier "buat-pakai-buang" menjadi sirkulasi melingkar tertutup guna memaksimalkan siklus hidup bahan baku diistilahkan...',
    options: [
      'Sovereign Economy',
      'Circular Economy (Ekonomi Sirkular)',
      'Fossil-led Industrial Economy',
      'Monopoly Green Economy'
    ],
    correctAnswer: 1,
    explanation: 'Circular Economy mengembalikan semua sisa produksi kembali menjadi materi berharga fungsional, memutus eksploitasi bahan mentah alam.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_3',
    question: 'Ledakan pertumbuhan tanaman eceng gondok atau alga menutupi riak danau akibat kelebihan limpasan pupuk fosfat sisa limbah dinamakan...',
    options: [
      'Acidifikasi Laut',
      'Eutrofikasi (Eutrophication)',
      'Salinisasi Tundra',
      'Kavitasi Hidrologi'
    ],
    correctAnswer: 1,
    explanation: 'Limpasan nutrisi menyuburkan fito-plankton secara liar, menyedot habis seluruh oksigen terlarut dan memicu kematian masif ikan endemik di danau.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_4',
    question: 'Plastik jenis nomor 2 dengan kode segitiga HDPE (High-Density Polyethylene) paling sering dimanfaatkan pabrik ramah lingkungan untuk material...',
    options: [
      'Botol deterjen tebal, jerigen cairan susu, dan pipa air keras tebal',
      'Kertas bungkus nasi beralas minyak kelapa',
      'Serat fiber nilon peluncur benang konveksi',
      'Kantong kresek hitam tipis TPA'
    ],
    correctAnswer: 0,
    explanation: 'HDPE terkenal kuat dengan struktur jalinan rantai linier tebal tahan tumpahan zat asam dan bahan kimia dasar deterjen industri.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_5',
    question: 'Urutan gas rumah kaca berikut berdasarkan nilai GWP (Global Warming Potential) dari daya rusak tertinggi hingga terendah adalah...',
    options: [
      'Karbon Dioksida > Metana > Nitrogen Oksida',
      'Sulfur Heksafluorida (SF6) > Nitrogen Oksida (N2O) > Metana (CH4) > Karbon Dioksida (CO2)',
      'Air uap hangat > Gas Oksigen murni > Karbon Monoksida',
      'Metana > Karbon Dioksida > Kloro-form'
    ],
    correctAnswer: 1,
    explanation: 'SF6 memiliki daya kurung panas 23.500 kali lebih membakar dibanding CO2 standar, meskipun konsentrasinya di luar atmosfer sangat kecil berkala industri fusi daya pemicu.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_6',
    question: 'Perjanjian multilateral mengontrol ketat lintas perpindahan logistik sampah B3 berbahaya antarnegara di luar pulau demi mencegah buang sampah beracun ilegal adalah...',
    options: [
      'Konvensi Basel (Basel Convention)',
      'Traktat Versailles Ekologi',
      'Deklarasi Stockholm Raya',
      'Kesepakatan Protokol Montreal'
    ],
    correctAnswer: 0,
    explanation: 'Konvensi Basel membatasi ekspor limbah industri berbahaya beracun (seperti timbal e-waste) dari benua maju menumpuk ilegal di tanah berkembang.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_7',
    question: 'Mengapa lumut kerak (Lichens) berperan vital sebagai bioindikator dalam penilaian ekosistem alam pekarangan?',
    options: [
      'Mereka sangat rakus memakan sisa-sisa logam korosif besi',
      'Sangat sensitif terhadap belerang dioksida udara sehingga pertumbuhannya menunjukkan tingkat kualitas kesegaran udara sekitar',
      'Menyebarkan gas nitrogen hangat pembasmi virus udara',
      'Lumut kerak mencegah banjir dengan mengubah aspal menyerupai lumut'
    ],
    correctAnswer: 1,
    explanation: 'Lichens menyerap zat makanan murni langsung dari tumpahan udara bebas tanpa akar tanah asli, membuat sel jaringannya lekas mati rontok jika terpapar asap belerang batu bara cerobong.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_8',
    question: 'Energi panas bumi (geothermal) diproses bersih dengan cara menyadap magma planet bumi yang terletak pada kawasan...',
    options: [
      'Litosfer luar pegunungan dasar gurun pasir',
      'Kantung air panas hidrotermal bersuhu tinggi di wilayah terdalam busur vulkanis',
      'Penyulingan uap laut samudera lepas',
      'Putaran lempeng samudera atlantik utara'
    ],
    correctAnswer: 1,
    explanation: 'Suntikan air dingin ke batuan magma super-panas bawah bumi menghasilkan uap kering pendorong sudu-sudu turbin mekanik listrik yang bersih gas beracun emisi.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_9',
    question: 'Teknologi "Carbon Capture and Storage" (CCS) penawar emisi cerobong pembangkit batubara bekerja dengan metode...',
    options: [
      'Memadamkan kompor tungku menggunakan zat nilon tebal',
      'Menyaring gas CO2 cerobong pabrik lalu menyuntikkannya mengunci mati di formasi batuan geologi bawah tanah yang sangat dalam',
      'Mengubah gas CO2 menjadi briket arang untuk dibakar ulang',
      'Membuat hutan kubah plastik penyerap hawa gas di atas cerobong'
    ],
    correctAnswer: 1,
    explanation: 'CCS mengisolasi gas CO2 langsung di hulu cerobong, lalu dicairkan di bawah tekanan tinggi untuk dipompa mengendap selamanya di sumur minyak kosong.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_10',
    question: 'Gaya industri pakaian "Fast Fashion" dituding menyumbang polusi merusak bumi secara masif akibat...',
    options: [
      'Terlalu banyak benang jahit katun yang terbuang sia-sia',
      'Penggunaan kain poliester sintetis minyak bumi pelepas mikroplastik saat dibilas mesin cuci serta tumpahan limbah pewarna kimia beracun masif di sungai warga',
      'Harga pakaian yang sangat mahal tidak terjangkau kaum buruh rukun warga',
      'Pakaian tersebut cepat pudar terbakar hawa panas matahari perkotaan'
    ],
    correctAnswer: 1,
    explanation: 'Fast fashion memangkas harga jual dengan mengeksploitasi serat poliester murah sisa sulingan minyak fosil bumi yang sulit terdegradasi berabad-advad di tanah longsor.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_11',
    question: 'Apa arti dari parameter ilmiah BOD (Biochemical Oxygen Demand) dalam penilaian kebersihan kualitas sungai perkotaan?',
    options: [
      'Kadar kandungan racun pestisida pembunuh bakteri laut setempat',
      'Jumlah gas oksigen terlarut yang mendesak dibutuhkan oleh mikroba dekomposer tanah mengurai beban materi organik air tercemar',
      'Daya tahan molekul polimer hancur diguncang arus badai laut',
      'Nilai kelarutan garam batuan kapur di mata air pegunungan'
    ],
    correctAnswer: 1,
    explanation: 'Semakin tinggi nilai BOD, menunjukkan tingkat pencemaran bahan organik dari rumah tangga yang sangat pekat, sehingga membuat air berbau busuk nihil ikan hidup.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_12',
    question: 'Mengapa metode Sanitary Landfill merupakan solusi pembuangan sampah terbaik dibandingkan metode Open Dumping tradisional?',
    options: [
      'Sampah basah dihancurkan menggunakan bahan kimia asam sulfat di tempat terbuka',
      'Tumpukan sampah dipadatkan lapis demi lapis dilindungi membran geomembran kedap rembesan air lindi serta memiliki sirkulasi gas metan terkontrol',
      'Sampah dibuang ke dalam lubang kawah gunung berapi aktif',
      'Seluruh bukit sampah dilarutkan ke air sungai pasang kota'
    ],
    correctAnswer: 1,
    explanation: 'Sanitary Landfill mencegah pencemaran air tanah akibat lindi (cairan beracun sampah busuk) berkat adanya pengumpul pipa lindi dan lapisan membran tebal bawah pekarangan.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_13',
    question: 'Menurunnya kebekuan dan luas es kutub utara mengurangi kemampuan bumi memantulkan radiasi panas matahari kembali ke luar angkasa. Istilah hilangnya pantulan es ini dinamakan berkurangnya...',
    options: [
      'Tekanan Barometrik Kutub',
      'Efek Albedo Bumi (Earth Albedo Effect)',
      'Kavitasi Magnetosfer stratosfer',
      'Sirkulasi Termohalin kutub laut'
    ],
    correctAnswer: 1,
    explanation: 'Albedo adalah skala kemampuan permukaan mengembalikan sorot ultraviolet panas. Es kutub putih ber-pantulan tinggi digantikan samudera gelap penyerap hawa panas.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_14',
    question: 'Limbah abu terbang pembakaran batubara pembangkit listrik uap komersial (Fly Ash and Bottom Ash / FABA) digolongkan sebagai...',
    options: [
      'Bahan semen konstruksi lunak ramah pangan',
      'Limbah B3 toksik pemicu kerusakan pernapasan berat akibat arsenik dan silika kristal',
      'Organik padat berserat tinggi untuk media pakis hias',
      'Residu ramah daur ulang sekali pakai'
    ],
    correctAnswer: 1,
    explanation: 'Abu pembakaran sisa batu bara mengandung partikel oksida silika tajam berkadar mikroskopis tinggi yang membawa racun logam berat pemicu kanker silikosis paru-paru.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_15',
    question: 'Zat kimia polutan gas utama yang bersatu memicu turunnya air Hujan Asam ekologis merusak daun pohon akibat pembakaran batubara sulfur tinggi adalah...',
    options: [
      'Molekul Karbon Monoksida terikat zat Argon murni',
      'Sulfur Dioksida (SO2) dan senyawa Nitrogen Oksida (NOx) yang bercampur uap awan menjadi asam sulfat serta nitrat pekat',
      'Uap gas Amonia pekat dengan sisa metan rawa hutan',
      'CFC klorofluorokarbon dingin melarutkan gas helium'
    ],
    correctAnswer: 1,
    explanation: 'Gas SO2 dan NOx berinteraksi dengan uap basah stratosfer membentuk butiran air ber-pH masam asam kuat (pH di bawah 5.6) yang menggugurkan daun hutan rimbun.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_16',
    question: 'Mengapa wadah kemasan plastik busa Styrofoam (Polistirena) dilarang total dibakar mandiri serta dibuang secara bebas di alam terbuka perkotaan?',
    options: [
      'Sebab Styrofoam mempunyai pori-pori yang dapat memicu badai angin tropis',
      'Karena mengandung senyawa karsinogenik stirena merangsang kanker sel sela pernapasan manusia dan materialnya tidak terurai alami selamanya',
      'Karena bahan styrene menghapus warna pakaian saat tersentuh kain',
      'Sebab Styrofoam mudah larut di dalam air sirup hangat'
    ],
    correctAnswer: 1,
    explanation: 'Styrofoam dibuat dari polistirena yang tersusun atas monomer stirena (toksik merusak sistem saraf otak). Ia rapuh terpecah kecil tetapi tidak pernah dilebur tanah alami.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_17',
    question: 'Skema penyelamatan alam di mana entitas korporat menebus jumlah asap emisi operasional mereka dengan mendanai restorasi penanaman pohon mangrove diistilahkan...',
    options: [
      'Carbon Capture System',
      'Carbon Offset (Kompensasi Karbon Ekologis)',
      'Circular Greenwash Scheme',
      'Tax-Heavens Carbon Area'
    ],
    correctAnswer: 1,
    explanation: 'Carbon Offset memberi peluang penyeimbangan emisi tak terhindarkan dengan mendanai program penangkapan emisi setara di daerah pesisir mangrove dunia.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_18',
    question: 'Metode ekologi membersihkan areal tanah tercemar dari tumpahan minyak mentah dengan menginjeksikan koloni bakteri rakus pengurai hidrokarbon dinamakan...',
    options: [
      'Biopolimerisasi batuan tanah',
      'Bioremediasi (Bioremediation)',
      'Oksidasi Termal pekat pekarangan',
      'Saponifikasi kimia lepas pesisir'
    ],
    correctAnswer: 1,
    explanation: 'Bioremediasi adalah pemanfaatan jasa metabolisme canggih mikroba pembelah mengonsumsi minyak hidrokarbon panjang diubah menjadi uap lumat air non-toksik.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_19',
    question: 'Konvensi iklim bersejarah "Perjanjian Paris 2015" membulatkan komitmen negara anggota PBB untuk menjaga kenaikan suhu global abad ini di bawah...',
    options: [
      'Di bawah 5.0 derajat Celsius dari suhu zaman purba',
      'Di bawah 2.0 derajat Celsius pramodern, idealnya mengejar di bawah 1.5 derajat Celsius',
      'Maksimal 3.5 derajat Celsius saja di khatulistiwa',
      'Suhu global diusahakan tetap nol derajat Celsius rata-rata setahun'
    ],
    correctAnswer: 1,
    explanation: 'Pelewatan ambang batas suhu 1.5C memicu kepunahan terumbu karang tropis 90%, pencairan tundra siberia, serta penenggelaman pesisir pulau terluar.',
    difficulty: 'SULIT'
  },
  {
    id: 'q_su_20',
    question: 'Jenis kantong plastik ramah lingkungan jenis polimer PLA (Polylactic Acid) dibuat dengan material sirkular terbarukan berbasis tanaman...',
    options: [
      'Serat getah pinus belerang gunung',
      'Hasil fermentasi pati tumbuhan alami seperti pati jagung, singkong, atau tebu sirkular',
      'Minyak kelapa sawit olahan limbah sisa penggorengan',
      'Gumpalan jamur kayu kering tebal hutan rimbun'
    ],
    correctAnswer: 1,
    explanation: 'Asam polilaktat (PLA) ber-karakteristik persis termoplastik anorganik tetapi aman terurai di komposter industri menjadi gas CO2 ramah tanah tanpa meninggalkan mikroplastik sintetis.',
    difficulty: 'SULIT'
  }
];
