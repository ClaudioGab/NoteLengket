# Prompt lanjutan StickyDesk

Salin prompt berikut ke chat pengembangan berikutnya.

---

Pembaruan 23 Desember 2026: kode tahap 1 sudah ditulis, tetapi belum di-build dengan Maven. Jalankan `clean verify` dan uji startup dulu. Lihat bagian terbaru di `docs/STATUS.md`, termasuk temuan untuk tahap 2.

Saya sedang mengembangkan StickyDesk, aplikasi desktop offline dengan Electron, HTML/CSS/JavaScript, Spring Boot, Maven, dan SQLite. Baca `AGENTS.md` serta `docs/STATUS.md`, lalu cocokkan dengan file dan status Git saat ini. Pertahankan perubahan pengguna.

Repository JDBC Notes dan Calendar sudah dibuat di `src/backend/src/main/java/io/github/username/stickydesk/repository/sqlite/`. Model Notes dan Checklist memiliki getter/setter. Tes repository memakai SQLite dalam memori. Pada pemeriksaan terakhir, `mvn -B -f src/backend/pom.xml clean verify` berhasil dengan 5 tes lulus. Verifikasi ulang bila berkas berubah. Keberhasilan build belum membuktikan startup atau integrasi frontend berhasil.

Kerjakan bertahap sesuai urutan berikut.

1. **Inisialisasi database aplikasi.** Hubungkan `application.properties` dengan skema `src/backend/src/main/resources/db/migration/V1__initial_schema.sql`. Siapkan mekanisme inisialisasi dan pencatatan versi yang aman untuk restart tanpa menghapus data. Aktifkan foreign key SQLite pada setiap koneksi. Uji database baru dan database yang sudah berisi data. Tentukan lokasi file database pengembangan dan catat bahwa lokasi permanen Windows akan diselaraskan saat integrasi Electron.
2. **Uji startup dan REST API.** Jalankan Spring Boot dengan database uji terpisah. Perbaiki masalah yang muncul, termasuk pemetaan JSON model/DTO dan tipe tanggal/jam bila diperlukan. Uji Notes dan checklist, soft delete, restore, permanent delete, serta event Calendar dan rentang tanggal. Periksa sinkronisasi status checklist dan task ber-deadline. Catat endpoint yang benar-benar tersedia dan hasil pengujian. Tambahkan tes otomatis yang relevan.
3. **Integrasikan frontend.** Setelah API stabil, hubungkan modul di `src/frontend/src/js/` ke REST API secara bertahap. Pertahankan pemisahan UI, service, dan penyimpanan. Tangani proses asinkron serta tampilkan kegagalan penyimpanan. Periksa data localStorage yang sudah ada sebelum mengubah perilaku penyimpanan. Uji Notes, Calendar, Deleted, dan sinkronisasi floating notes di Electron. Catat bagian lifecycle backend Electron yang masih perlu dikerjakan.

Jelaskan perubahan penting dengan bahasa sederhana agar saya bisa belajar. Jangan mengubah arsitektur atau menambah dependency besar tanpa mendiskusikannya. Jalankan verifikasi yang relevan dan laporkan kegagalan yang belum terselesaikan.

Jika batas penggunaan mendekati habis dan dapat diperiksa, perbarui `docs/STATUS.md` sebelum berhenti. Catat file yang diubah, pekerjaan selesai dan belum selesai, perintah beserta hasil tes, masalah yang masih terbuka, dan langkah berikutnya yang spesifik. Buat juga prompt lanjutan dalam bentuk dokumentasi yang dapat disalin ke chat baru. Jika batas tidak tersedia, jangan menebak jumlah token tersisa. Simpan catatan serah terima pada setiap tahap penting agar pekerjaan dapat dilanjutkan jika sesi terputus.
