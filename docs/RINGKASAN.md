# Ringkasan StickyDesk

StickyDesk adalah aplikasi desktop offline dengan Electron, HTML/CSS/JavaScript, Spring Boot, Maven, dan SQLite.

## Kondisi saat ini

- Backend memiliki migrasi skema V1/V2, API Notes dan Calendar, checklist, Deleted, serta pengaturan pin.
- Frontend memakai API melalui proses utama Electron. Pengujian browser sebelumnya menggunakan backend tiruan.
- Electron kini menjalankan JAR backend melalui `src/frontend/electron/backend.js`. Backend memilih port lokal yang tersedia, lalu Electron menunggu respons Notes sebelum membuka jendela.
- Database dan `backend.log` disimpan di folder data pengguna Electron. Database lama di direktori kerja tidak dipindahkan otomatis.
- Backend dihentikan saat aplikasi ditutup secara normal. Electron memakai single-instance lock.

## Verifikasi

- Build Maven bersih dan 18 tes Java lulus pada salinan sementara proyek.
- Tes Node dengan backend Java asli berhasil memulai, menyimpan catatan, menghentikan, memulai ulang, dan membaca catatan dari database sementara.
- Build di folder utama sempat gagal karena JAR sedang dipakai proses lain. Tutup backend manual yang masih berjalan sebelum membangun ulang.
- Smoke test Electron asli dengan profil terpisah berhasil memakai IPC, menyimpan/membaca note, dan membuka/menutup floating window. Proses Java sudah berhenti setelah aplikasi ditutup. Tampilan dan seluruh interaksi UI masih perlu diuji manual.

## Berikutnya

1. Bangun backend di lokasi utama setelah proses backend manual ditutup.
2. Jalankan `npm start` dari `src/frontend` dan uji alur Notes, Calendar, floating notes, penutupan, serta pembukaan ulang.
3. Pertimbangkan installer Windows dan bundling Java pada tahap berikutnya. Diskusikan alat packaging sebelum menambah dependency.

## Persiapan installer

- Pengujian visual Electron dilakukan dengan profil terpisah. Notes, editor, floating window, tampilan Calendar bulanan/mingguan/harian, dan pembuatan event diperiksa.
- `scripts/prepare-windows-runtime.ps1` menyiapkan runtime JDK 25 dengan `jlink` serta JAR. Electron siap membaca keduanya dari folder resources saat packaged.
- Runtime hasil `jlink` berhasil menjalankan tes simpan dan restart dengan database sementara. Installer belum dibuat.
- Keputusan berikutnya adalah memilih alat installer Windows sebelum menambah dependency.
# Installer Windows

Jalankan `npm run dist:win` dari `src/frontend` setelah memasang dependency dan menyiapkan JDK 25 serta Maven. Hasilnya `src/frontend/dist/StickyDesk-Setup.exe`. Build memakai folder terpisah sehingga backend pengembangan yang masih berjalan tidak terganggu. Paket membawa Java dan JAR. Tes backend dan penyimpanan dengan runtime paket berhasil. Instalasi Windows belum diuji. Ikon masih bawaan Electron dan installer belum ditandatangani.
