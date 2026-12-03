import React from 'react';
import {
  BookOpen,
  Terminal,
  Database,
  Server,
  Layers,
  Code2,
  CheckCircle2,
} from 'lucide-react';

export const PanduanView: React.FC = () => {
  return (
    <div className="p-6 max-w-5xl mx-auto space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Panduan & Arsitektur SimPeg</h2>
        <p className="text-xs text-slate-500 mt-1">
          Dokumentasi teknis proyek Sistem Informasi Kepegawaian (Rust + React + PostgreSQL)
        </p>
      </div>

      {/* Tech Stack Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
            <Server className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Backend (Rust)</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Dibangun menggunakan <strong>Axum 0.7</strong>, <strong>Tokio</strong> async runtime,{' '}
            <strong>SQLx</strong> connection pool, serta tower-http untuk middleware CORS & Tracing.
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
            <Code2 className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Frontend (React + Vite)</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Dibangun dengan <strong>React 18</strong>, <strong>TypeScript</strong>,{' '}
            <strong>Tailwind CSS</strong>, dan <strong>Lucide React</strong> icons untuk antarmuka modern dan responsif.
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-2">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Database className="w-5 h-5" />
          </div>
          <h3 className="font-bold text-slate-900 text-sm">Database (PostgreSQL)</h3>
          <p className="text-xs text-slate-500 leading-relaxed">
            Schema relasional lengkap dengan Custom ENUM, relasi CASCADE, check constraints,
            serta index btree untuk performa query cepat.
          </p>
        </div>
      </div>

      {/* Database Schema Guide */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
          <Layers className="w-4 h-4 text-brand-600" />
          <span>Struktur Tabel & Relasi Kepegawaian</span>
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">karyawan</strong>
            <span className="text-slate-500 text-[11px]">
              Tabel induk seluruh pegawai (Dosen, Tendik, DTT). Menyimpan biodata, NIK, NIDN, kontak, alamat.
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">dosen</strong>
            <span className="text-slate-500 text-[11px]">
              1-to-1 dengan karyawan. Menyimpan jabatan akademik, struktural, golongan, serdos, link Sinta/Scopus.
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">pendidikan</strong>
            <span className="text-slate-500 text-[11px]">
              Riwayat jenjang S1, S2, S3, universitas, jurusan, IPK, no ijazah, file transkrip.
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">jabatan_fungsional</strong>
            <span className="text-slate-500 text-[11px]">
              Riwayat penetapan Jafung (Asisten Ahli, Lektor, dsb) beserta angka kredit (KUM) dan SK.
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">kepangkatan</strong>
            <span className="text-slate-500 text-[11px]">
              Riwayat golongan ruang kepangkatan (III/b, III/c, IV/a) dan TMT.
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">sk</strong>
            <span className="text-slate-500 text-[11px]">
              Arsip surat keputusan kenaikan pangkat, studi lanjut, kenaikan gaji berkala.
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">keluarga & anak</strong>
            <span className="text-slate-500 text-[11px]">
              Data tanggungan keluarga, pasangan (suami/istri), dan anak.
            </span>
          </div>
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
            <strong className="text-slate-800 block">info_tambahan</strong>
            <span className="text-slate-500 text-[11px]">
              Menyimpan nomor unik NUPTK, nomor registrasi Sertifikasi Dosen, dsb.
            </span>
          </div>
        </div>
      </div>

      {/* Cara Menjalankan Proyek */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
        <h3 className="font-bold text-slate-900 text-sm flex items-center space-x-2">
          <Terminal className="w-4 h-4 text-brand-600" />
          <span>Cara Menjalankan Proyek SimPeg</span>
        </h3>

        <div className="space-y-4 text-xs">
          <div>
            <div className="font-semibold text-slate-800 mb-1">
              1. Setup Database PostgreSQL:
            </div>
            <pre className="bg-slate-900 text-slate-100 p-3 rounded-xl overflow-x-auto font-mono text-[11px]">
              {`# Jalankan setup otomatis via PowerShell di folder database:
cd database
.\\setup_db.ps1

# Atau via psql manual:
psql -U postgres -c "CREATE DATABASE simpeg;"
psql -U postgres -d simpeg -f kepegawaian.sql`}
            </pre>
          </div>

          <div>
            <div className="font-semibold text-slate-800 mb-1">
              2. Menjalankan Backend Rust:
            </div>
            <pre className="bg-slate-900 text-slate-100 p-3 rounded-xl overflow-x-auto font-mono text-[11px]">
              {`cd backend
# Pastikan .env sudah terkonfigurasi dengan user dan password postgres Anda:
# DATABASE_URL=postgres://postgres:password@localhost:5432/simpeg

cargo run`}
            </pre>
          </div>

          <div>
            <div className="font-semibold text-slate-800 mb-1">
              3. Menjalankan Frontend React:
            </div>
            <pre className="bg-slate-900 text-slate-100 p-3 rounded-xl overflow-x-auto font-mono text-[11px]">
              {`cd frontend
npm install
npm run dev`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
