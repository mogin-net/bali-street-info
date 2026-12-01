export type InfoInlineContent =
  | { type: "text"; text: string }
  | { type: "emphasis"; text: string }
  | { type: "link"; text: string; href: string };

export type InfoContentBlock =
  | { type: "paragraph"; content: InfoInlineContent[] }
  | { type: "heading"; level: 3 | 4; content: InfoInlineContent[] }
  | { type: "steps"; items: InfoInlineContent[][] }
  | {
      type: "legend";
      items: {
        id: string;
        title: string;
        description: InfoInlineContent[];
        visual: "closed-marker" | "open-marker" | "red-line" | "green-line";
      }[];
    };

export interface InfoSection {
  id: string;
  title: string;
  variant?: "information" | "warning";
  content: InfoContentBlock[];
}

// Ganti placeholder dan susun ulang section ini saat konten final tersedia.
export const infoSections: InfoSection[] = [
  {
    id: "usage",
    title: "Cara Pakai",
    content: [
      {
        type: "heading",
        level: 4,
        content: [
          { type: "text", text: "Jika Anda Ingin Melihat Informasi Penutupan Jalan" },
        ],
      },
      {
        type: "steps",
        items: [
          [
            {
              type: "text",
              text: "Tekan pin ×/✓ berbentuk bulat yang berada di tengah ruas garis berwarna untuk melihat detail informasi penutupan jalan.",
            },
          ],
          [
            {
              type: "text",
              text: "Sedang berada di lokasi penutupan yang tercantum dalam laporan? Tekan ✓ jika jalan sudah dibuka atau × jika jalan masih ditutup. Konfirmasi Anda akan langsung memperbarui informasi pada peta yang dapat dilihat semua pengguna.",
            },
          ],
        ],
      },
      {
        type: "heading",
        level: 4,
        content: [
          { type: "text", text: "Jika Anda Ingin Membuat Laporan Penutupan Jalan" },
        ],
      },
      {
        type: "steps",
        items: [
          [
            { type: "text", text: "Tekan tombol " },
            { type: "emphasis", text: "Laporkan Penutupan" },
            { type: "text", text: " yang berada di pojok kanan bawah." },
          ],
          [
            {
              type: "text",
              text: "Isi lokasi jalan yang ditutup dengan menentukan titik awal dan titik akhir penutupan. Titik awal akan otomatis menggunakan lokasi Anda saat ini jika geolocation tersedia. Anda tetap dapat mengubah titik tersebut jika lokasinya kurang tepat.",
            },
          ],
          [
            {
              type: "text",
              text: "Pilih kategori penyebab penutupan, jenis kendaraan yang tidak diperbolehkan melewati jalan tersebut, serta isi Deskripsi Masalah jika diperlukan. Deskripsi bersifat opsional.",
            },
          ],
          [
            { type: "text", text: "Jika seluruh informasi sudah benar, tekan tombol " },
            { type: "emphasis", text: "Kirim Laporan" },
            {
              type: "text",
              text: ". Setelah Anda mengonfirmasi pengiriman, laporan akan disimpan dan ditampilkan pada peta.",
            },
          ],
        ],
      },
    ],
  },
  {
    id: "markers",
    title: "Arti Pin",
    content: [
      {
        type: "legend",
        items: [
          {
            id: "closed-marker",
            title: "Jalan Masih Ditutup",
            description: [
              {
                type: "text",
                text: "Menandakan jalan tersebut masih ditutup.",
              },
            ],
            visual: "closed-marker",
          },
          {
            id: "open-marker",
            title: "Jalan Sudah Dibuka",
            description: [
              {
                type: "text",
                text: "Menandakan jalan tersebut sudah dibuka.",
              },
            ],
            visual: "open-marker",
          },
          {
            id: "red-line",
            title: "Garis Jalan Merah",
            description: [
              {
                type: "text",
                text: "Panjang ruas jalan yang sedang ditutup pada laporan.",
              },
            ],
            visual: "red-line",
          },
          {
            id: "green-line",
            title: "Garis Jalan Hijau",
            description: [
              {
                type: "text",
                text: "Panjang ruas jalan yang sudah dibuka pada laporan",
              },
            ],
            visual: "green-line",
          },
        ],
      },
    ],
  },
  {
    id: "application",
    title: "Data & Lisensi",
    variant: "information",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Data ruas jalan dan informasi geografis berasal dari ",
          },
          {
            type: "link",
            text: "OpenStreetMap",
            href: "https://www.openstreetmap.org/",
          },
          { type: "text", text: ", © kontributor OpenStreetMap, berlisensi " },
          {
            type: "link",
            text: "Open Database License (ODbL)",
            href: "https://www.openstreetmap.org/copyright",
          },
          { type: "text", text: ". Peta memakai pustaka " },
          {
            type: "link",
            text: "Leaflet",
            href: "https://leafletjs.com/",
          },
          { type: "text", text: " berlisensi BSD-2-Clause." },
        ],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Pengguna mengirim informasi penutupan jalan, lokasi, deskripsi laporan, dan konfirmasi status jalan. Aplikasi menampilkan data itu secara publik agar pengguna lain tahu kondisi jalan di wilayah Sanur.",
          },
        ],
      },
    ],
  },
  {
    id: "disclaimer",
    title: "Penafian",
    variant: "warning",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Peta Penutupan Jalan Sanur adalah aplikasi web independen dan gratis untuk informasi umum. Pemerintah, kepolisian, dinas perhubungan, dan instansi berwenang lain tidak mengelola, mendukung, atau berafiliasi dengan aplikasi ini.",
          },
        ],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Laporan dan konfirmasi pengguna menjadi sumber informasi penutupan jalan. Jumlah konfirmasi \"masih ditutup\" atau \"sudah dibuka\" mencerminkan masukan pengguna, bukan verifikasi pihak berwenang. Informasi bisa tidak lengkap, usang, atau berbeda dari kondisi di lapangan.",
          },
        ],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Pengembang tidak menjamin akurasi lokasi, status penutupan, alasan penutupan, atau perkiraan waktu pembukaan jalan. Patuhi rambu lalu lintas dan arahan petugas, dan perhatikan kondisi di lapangan. Jangan jadikan aplikasi ini satu-satunya dasar untuk memilih rute atau mengambil keputusan di perjalanan.",
          },
        ],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Aplikasi tersedia \"sebagaimana adanya\" tanpa jaminan apa pun. Sejauh hukum mengizinkan, pengembang dan pengelola tidak bertanggung jawab atas kerugian, kerusakan, keterlambatan, biaya, atau ketidaknyamanan akibat penggunaan aplikasi atau ketergantungan pada informasinya.",
          },
        ],
      },
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "Dengan memakai aplikasi ini, Anda menyetujui ketentuan dan batasan di atas.",
          },
        ],
      },
    ],
  },
];
