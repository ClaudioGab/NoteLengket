# StickyDesk

Aplikasi desktop untuk sticky notes, checklist, dan kalender.

## Struktur proyek

- `src/frontend/` berisi HTML, CSS, JavaScript, dan Electron.
- `src/backend/` berisi proyek Maven serta kerangka Java dan resources.
- `docs/` berisi dokumentasi proyek.
- `src/backend/target/` dihasilkan Maven saat build.

## Menjalankan frontend

Jalankan dari root proyek menggunakan PowerShell.

```powershell
Set-Location src/frontend
npm install
npm start
```

Frontend saat ini menggunakan localStorage untuk data demo.

## Backend

Konfigurasi Maven yang dipindahkan masih menggunakan JavaFX. Migrasi ke Spring Boot dan integrasi SQLite belum dilakukan.

Setelah berada di root proyek, build Maven dapat dijalankan dengan

```powershell
mvn -f src/backend/pom.xml verify
```
