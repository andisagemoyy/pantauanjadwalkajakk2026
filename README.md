# Pantauan Jadwal KA — Stasiun Jakarta Kota (GAPEKA 2026)

Website pantauan otomatis **KRL** dan **KA Jarak Jauh** yang **datang** dan **berangkat** di Stasiun Jakarta Kota (JAKK), mengikuti jam perangkat. Dibuat dengan HTML, CSS, dan JavaScript biasa (tanpa framework).

- **KA Datang** → nomor KA ganjil, jam datang di JAKK
- **KA Berangkat** → nomor KA genap, jam berangkat dari JAKK

## Fitur
- Jam & tanggal perangkat secara langsung
- Dua bagian: KRL dan KA Jarak Jauh, masing-masing tab Datang / Berangkat
  (`#krl-datang`, `#krl-berangkat`, `#kajj-datang`, `#kajj-berangkat`)
- Filter relasi KRL (Bogor, Depok, Nambo, dst.)
- Pantauan terdekat dengan hitung mundur
- Status tiap KA (sudah lewat, menit lagi, tiba/diberangkatkan)
- Cari berdasarkan nomor KA, nama KA, atau relasi
- Tombol Refresh untuk kembali ke jadwal jam sekarang

## Struktur
| File | Isi |
|---|---|
| `index.html` | Halaman utama |
| `style.css` | Tampilan |
| `script.js` | Logika jam, status, pencarian |
| `data-krl.js` | Data jadwal KRL |
| `data-kajj.js` | Data jadwal KA Jarak Jauh |
| `logo-kai.png` | Logo KAI (header + ikon tab browser) — upload sendiri |

## Deploy
Cukup hubungkan repo ini ke Netlify / GitHub Pages — tidak perlu build command, publish directory = root.

## Logo KAI
Upload file logo resmi KAI dengan nama **`logo-kai.png`** ke root repo ini. Logo otomatis tampil di header dan sebagai ikon tab browser. Selama file belum ada, header menampilkan kotak "KA" sebagai pengganti.
