export interface WheelSliceColor {
  bg: string;
  text: string;
}

export interface WheelTheme {
  id: string;
  name: string;
  description: string;
  rimOuter: string;
  rimInner: string;
  pegColor: string;
  pointerFill: string;
  pointerStroke: string;
  slices: WheelSliceColor[];
}

export interface SpinnerPreset {
  id: string;
  label: string;
  eventTitle: string;
  entries: string[];
}

export const UMK_THEMES: WheelTheme[] = [
  {
    id: "umk-klasik",
    name: "UMK Klasik",
    description: "Biru Royal & Emas resmi Universitas Muria Kudus",
    rimOuter: "#153366",
    rimInner: "#F9BE2C",
    pegColor: "#FFF5D6",
    pointerFill: "#F9BE2C",
    pointerStroke: "#0D2246",
    slices: [
      { bg: "#2657A3", text: "#FFFFFF" },
      { bg: "#F9BE2C", text: "#0D2246" },
      { bg: "#153366", text: "#FFFFFF" },
      { bg: "#FFD466", text: "#0D2246" },
      { bg: "#3B73C8", text: "#FFFFFF" },
      { bg: "#E5A414", text: "#0D2246" },
    ],
  },
  {
    id: "umk-elegan",
    name: "UMK Gala",
    description: "Nuansa Navy, Emas & Mutiara untuk Dies Natalis / Wisuda",
    rimOuter: "#0D2246",
    rimInner: "#F9BE2C",
    pegColor: "#F9BE2C",
    pointerFill: "#F9BE2C",
    pointerStroke: "#0D2246",
    slices: [
      { bg: "#0D2246", text: "#F9BE2C" },
      { bg: "#F8FAFE", text: "#0D2246" },
      { bg: "#2657A3", text: "#FFFFFF" },
      { bg: "#F9BE2C", text: "#0D2246" },
      { bg: "#1B3F7B", text: "#FFFFFF" },
      { bg: "#E6EEF9", text: "#0D2246" },
    ],
  },
  {
    id: "umk-ceria",
    name: "UMK Ceria",
    description: "Palet meriah kampus untuk PKKMB & Doorprize",
    rimOuter: "#1B3F7B",
    rimInner: "#F9BE2C",
    pegColor: "#FFFFFF",
    pointerFill: "#EF4444",
    pointerStroke: "#FFFFFF",
    slices: [
      { bg: "#2657A3", text: "#FFFFFF" },
      { bg: "#F9BE2C", text: "#0D2246" },
      { bg: "#0D9488", text: "#FFFFFF" },
      { bg: "#F97316", text: "#FFFFFF" },
      { bg: "#153366", text: "#FFFFFF" },
      { bg: "#3B82F6", text: "#FFFFFF" },
      { bg: "#EAB308", text: "#0D2246" },
      { bg: "#E11D48", text: "#FFFFFF" },
    ],
  },
  {
    id: "umk-akademik",
    name: "Spektrum Fakultas",
    description: "Warna harmonis antar fakultas Universitas Muria Kudus",
    rimOuter: "#153366",
    rimInner: "#E5A414",
    pegColor: "#FEF5D6",
    pointerFill: "#F9BE2C",
    pointerStroke: "#0D2246",
    slices: [
      { bg: "#2657A3", text: "#FFFFFF" }, // Teknik / Utama
      { bg: "#F9BE2C", text: "#0D2246" }, // Ekonomi
      { bg: "#B91C1C", text: "#FFFFFF" }, // Hukum
      { bg: "#15803D", text: "#FFFFFF" }, // Pertanian
      { bg: "#6D28D9", text: "#FFFFFF" }, // Psikologi
      { bg: "#0369A1", text: "#FFFFFF" }, // FKIP
      { bg: "#153366", text: "#F9BE2C" }, // Pascasarjana
    ],
  },
];

export const UMK_PRESETS: SpinnerPreset[] = [
  {
    id: "fakultas-umk",
    label: "Fakultas di UMK",
    eventTitle: "Undian Fakultas — Universitas Muria Kudus",
    entries: [
      "Fakultas Ekonomi & Bisnis",
      "Fakultas Hukum",
      "Fakultas Keguruan & Ilmu Pendidikan",
      "Fakultas Pertanian",
      "Fakultas Teknik",
      "Fakultas Psikologi",
      "Sekolah Pascasarjana",
    ],
  },
  {
    id: "doorprize-umk",
    label: "Doorprize Dies Natalis",
    eventTitle: "Doorprize Dies Natalis UMK",
    entries: [
      "Tumbler Eksklusif UMK",
      "Hoodie Kampusnya Para Juara",
      "Powerbank Fast Charging",
      "Voucher Kantin UMK",
      "Tote Bag Menara Kudus",
      "Earbuds Wireless",
      "Saldo E-Wallet 100K",
      "Smartwatch Sport",
      "Merchandise Kit UMK",
      "Hadiah Utama Sepeda",
    ],
  },
  {
    id: "kelompok-kuliah",
    label: "Undian Presentasi Kelas",
    eventTitle: "Urutan Presentasi Mahasiswa UMK",
    entries: [
      "Kelompok 1",
      "Kelompok 2",
      "Kelompok 3",
      "Kelompok 4",
      "Kelompok 5",
      "Kelompok 6",
      "Kelompok 7",
      "Kelompok 8",
    ],
  },
  {
    id: "peserta-contoh",
    label: "Daftar Peserta (Contoh)",
    eventTitle: "Undian Peserta Acara UMK",
    entries: [
      "Ahmad Fauzan",
      "Siti Nurhaliza",
      "Dimas Pratama",
      "Putri Ayu Lestari",
      "Bagas Saputra",
      "Nadia Rahmawati",
      "Rizky Kurniawan",
      "Dewi Kartika",
      "Fajar Nugroho",
      "Aulia Zahra",
    ],
  },
];

export interface WheelFontOption {
  id: "fredoka" | "outfit" | "bricolage" | "jakarta";
  name: string;
  description: string;
  cssVar: string;
  weight: string;
}

export const WHEEL_FONTS: WheelFontOption[] = [
  {
    id: "fredoka",
    name: "Fredoka",
    description: "Tebal membulat & ceria khas game show",
    cssVar: "--font-fredoka",
    weight: "700",
  },
  {
    id: "bricolage",
    name: "Bricolage",
    description: "Ekspresif, unik & menonjol di layar besar",
    cssVar: "--font-bricolage",
    weight: "800",
  },
  {
    id: "outfit",
    name: "Outfit",
    description: "Geometris modern, tegas & elegan",
    cssVar: "--font-outfit",
    weight: "800",
  },
  {
    id: "jakarta",
    name: "Plus Jakarta",
    description: "Bersih, formal & rapi khas akademik",
    cssVar: "--font-jakarta",
    weight: "800",
  },
];

export function getWheelFontById(id: string): WheelFontOption {
  return WHEEL_FONTS.find((f) => f.id === id) ?? WHEEL_FONTS[0];
}

export function getThemeById(id: string): WheelTheme {
  return UMK_THEMES.find((t) => t.id === id) ?? UMK_THEMES[0];
}
