# Status dan serah terima StickyDesk

## Kondisi awal

Catatan ini dibuat dari pemeriksaan struktur berkas dan README. Perubahan lokal yang sudah ada dipertahankan. Isi fitur dan hasil build belum diverifikasi dalam pemeriksaan ini.

## Sudah tersedia

- Kerangka frontend Electron dengan HTML, CSS, JavaScript, modul catatan dan kalender di `src/frontend/`.
- Kerangka Maven JavaFX di `src/backend/` dan berkas skema awal `src/backend/src/main/resources/db/migration/V1__initial_schema.sql`.
- Instruksi pemantauan batas penggunaan dan serah terima di `AGENTS.md`.
- Ambang pemantauan diubah menjadi 5% khusus batas harian. Layanan saat pemeriksaan hanya melaporkan jendela 30 hari.

## Perlu dilanjutkan

- Periksa perubahan lokal Git dan jalankan verifikasi frontend serta backend sesuai `README.md`.
- Periksa kesesuaian skema awal dengan kebutuhan integrasi penyimpanan.

## Belum dibuat atau belum terverifikasi

- Menurut README, migrasi backend ke Spring Boot dan integrasi SQLite belum dilakukan.
- Integrasi frontend dengan backend belum terverifikasi. README menyebut frontend memakai localStorage untuk data demo.

## Langkah berikutnya

Tinjau konfigurasi dan implementasi yang ada, jalankan pengujian yang tersedia, lalu catat hasil aktual di sini sebelum melanjutkan integrasi.

## Publikasi Git

- Branch lokal feature/update-frontend bersih dan mengikuti origin/feature/update-frontend pada pemeriksaan awal.
- Remote origin menunjuk ke ClaudioGab/NoteLengket di GitHub.
- Batas harian tidak tersedia dari layanan penggunaan. Hanya jendela 30 hari yang dilaporkan.
- Langkah berikutnya setelah publikasi catatan ini adalah memeriksa status branch dan hasil push.

## Koreksi build backend

- `src/backend/pom.xml` kini mendeklarasikan modul JavaFX Controls dan FXML yang sebelumnya dipakai oleh `module-info.java` tetapi tidak tersedia di Maven.
- Plugin Spring Boot repackage dihapus karena backend masih berupa kerangka tanpa main class; plugin tersebut tidak diperlukan untuk verifikasi Maven saat ini.
- Verifikasi `mvn -B -f src/backend/pom.xml verify` berhasil pada 22 Desember 2026. Tidak ada tes dinonaktifkan, assertion dilonggarkan, atau langkah CI dilewati.

