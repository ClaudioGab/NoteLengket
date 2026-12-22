# Instruksi proyek StickyDesk

Instruksi ini berlaku untuk semua chat yang bekerja di proyek ini.

## Pemantauan batas penggunaan

- Periksa batas penggunaan Codex melalui `get_usage_limits` jika tersedia pada awal pekerjaan, setelah tahap besar, dan sebelum mengakhiri pekerjaan. Gunakan `rateLimitsByLimitId` jika tersedia, dengan `100 - usedPercent` sebagai persentase tersisa.
- Pantau ambang hanya untuk jendela harian (24 jam). Batas berlaku untuk akun dan dapat berubah karena chat lain.
- Jika sisa batas harian 5% atau kurang, segera beri tahu pengguna di chat, lalu perbarui `docs/STATUS.md` sebelum melanjutkan. Perbarui lagi sebelum berhenti.
- Jika batas harian tidak tersedia, jangan gunakan batas bulanan atau jendela lain sebagai pengganti ambang. Sampaikan keterbatasannya bila relevan dan tetap perbarui catatan sebelum berhenti. Jangan menganggap data kosong sebagai 0% pemakaian.
- Pemeriksaan dilakukan saat agen aktif. Jangan menjanjikan pemantauan otomatis di latar belakang atau akses ke jumlah token yang tidak dilaporkan.

## Catatan serah terima

- Baca `docs/STATUS.md` pada awal pekerjaan dan cocokkan dengan kondisi berkas serta perubahan Git saat ini.
- Perbarui catatan setelah pekerjaan bermakna dan sebelum mengakhiri chat. Catat yang sudah selesai, hasil verifikasi, pekerjaan yang perlu dilanjutkan, dan yang belum dibuat.
- Sertakan lokasi berkas dan langkah berikutnya yang konkret. Bedakan hasil yang sudah diverifikasi dari dugaan. Pertahankan perubahan pengguna dan catat jika statusnya belum jelas.
