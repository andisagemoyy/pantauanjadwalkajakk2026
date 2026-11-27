# Pantauan Jadwal KA — Stasiun Jakarta Kota (GAPEKA 2026)

Website pantauan otomatis kereta **datang** dan **berangkat** di Stasiun Jakarta Kota (JAKK), mengikuti jam perangkat. Dibuat dengan HTML, CSS, dan JavaScript biasa (tanpa framework).

- **KA Datang** → nomor KA ganjil, jam datang di JAKK
- **KA Berangkat** → nomor KA genap, jam berangkat dari JAKK

## Fitur
- Jam & tanggal perangkat secara langsung
- Tab KA Datang / KA Berangkat (`#datang`, `#berangkat`)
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
| `data.js` | Data jadwal (ubah file ini kalau jadwal berubah) |

## Deploy
Cukup hubungkan repo ini ke Netlify / GitHub Pages — tidak perlu build command, publish directory = root.
