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
    title: "Informasi Aplikasi",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "[Tambahkan informasi aplikasi di sini.]",
          },
        ],
      },
    ],
  },
  {
    id: "disclaimer",
    title: "Penafian",
    content: [
      {
        type: "paragraph",
        content: [
          {
            type: "text",
            text: "[Tambahkan penafian di sini.]",
          },
        ],
      },
    ],
  },
];
