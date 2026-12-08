import React from 'react';
import { ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppPage } from '../types';

interface AuthPageProps {
  onNavigate: (page: AppPage) => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ onNavigate }) => {
  const {
    firebaseUser,
    userProfile,
    authLoading,
    authError,
    signInWithGoogle,
    logout,
    apiFetch,
    refreshProfile,
  } = useAuth();

  const handleRoleUpdate = async (role: 'pembeli' | 'penjual' | 'keduanya') => {
    await apiFetch('/api/me', {
      method: 'PUT',
      body: JSON.stringify({ role }),
    });
    await refreshProfile();
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-14">
      <div className="p-8 rounded-3xl bg-white border border-[#E5E0D5] space-y-6">
        <div>
          <p className="text-xs font-semibold text-[#4F6F52]">Akun ReWear</p>
          <h1 className="mt-1 font-display font-bold text-2xl text-[#1D241E]">
            {firebaseUser ? 'Pengaturan Akun & Peran' : 'Masuk atau Daftar ke ReWear'}
          </h1>
          <p className="mt-2 text-sm text-[#5A655C]">
            Satu akun Google dapat digunakan sebagai Pembeli maupun Penjual
            secara bersamaan.
          </p>
        </div>

        {!firebaseUser ? (
          <div className="space-y-4">
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={authLoading}
              className="w-full py-3.5 px-6 rounded-full bg-[#4F6F52] text-white text-sm font-semibold hover:bg-[#3D5740] disabled:opacity-50 transition-colors"
            >
              {authLoading ? 'Menghubungkan...' : 'Masuk / Daftar dengan Google'}
            </button>

            {authError && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                {authError}
              </div>
            )}

            <div className="p-4 rounded-2xl bg-[#FAF8F3] border border-[#EFEAE0] flex items-start gap-2.5 text-xs text-[#5A655C]">
              <ShieldCheck className="w-4 h-4 text-[#4F6F52] shrink-0 mt-0.5" />
              <span>
                Autentikasi diamankan oleh Google Sign-In. Produk yang Anda
                publikasikan otomatis tersinkronisasi ke katalog seluruh
                pembeli.
              </span>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="p-4 rounded-2xl bg-[#F3F6F3] border border-[#C8D7C9] text-sm">
              <p className="font-semibold text-[#1D241E]">
                {userProfile?.name || firebaseUser.displayName}
              </p>
              <p className="text-xs text-[#5A655C]">{firebaseUser.email}</p>
            </div>

            <div>
              <p className="text-xs font-semibold text-[#1D241E] mb-2">
                Peran Aktif Akun Anda
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'keduanya', label: 'Pembeli & Penjual' },
                    { id: 'pembeli', label: 'Pembeli' },
                    { id: 'penjual', label: 'Penjual' },
                  ] as const
                ).map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleUpdate(r.id)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold border ${
                      (userProfile?.role || 'keduanya') === r.id
                        ? 'bg-[#4F6F52] text-white border-[#4F6F52]'
                        : 'bg-[#FAF8F3] text-[#1D241E] border-[#E5E0D5]'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('buyer-dashboard')}
                className="py-3 rounded-full bg-[#EFEAE0] text-[#1D241E] text-xs font-semibold"
              >
                Dashboard Pembeli
              </button>
              <button
                type="button"
                onClick={() => onNavigate('seller-dashboard')}
                className="py-3 rounded-full bg-[#4F6F52] text-white text-xs font-semibold"
              >
                Dashboard Penjual
              </button>
            </div>

            <button
              type="button"
              onClick={logout}
              className="w-full py-2.5 rounded-full border border-[#D4CEC2] text-xs font-semibold text-[#5A655C] hover:text-[#1D241E]"
            >
              Keluar dari Akun
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
