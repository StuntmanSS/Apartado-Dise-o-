import React, { useState } from 'react';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { ShitbidLogo } from '../components/ShitbidLogo';

interface LoginScreenProps {
  onLoginSuccess: (email: string, keepSignedIn: boolean) => void;
  onOpenRecoverPassword: () => void;
  onOpenRegister: () => void;
  onBack: () => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  onLoginSuccess,
  onOpenRecoverPassword,
  onOpenRegister,
  onBack,
}) => {
  const [email, setEmail] = useState('usuario.demo@shitbid.es');
  const [password, setPassword] = useState('••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [keepSignedIn, setKeepSignedIn] = useState(true);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMessage('Introduce un correo electrónico de demostración.');
      return;
    }
    if (!password.trim()) {
      setErrorMessage('Introduce una contraseña de demostración.');
      return;
    }
    setErrorMessage('');
    onLoginSuccess(trimmedEmail, keepSignedIn);
  };

  return (
    <section aria-label="Acceso simulado" className="py-4 sm:py-8 max-w-md mx-auto">
      <button
        type="button"
        onClick={onBack}
        className="mb-4 inline-flex items-center gap-2 h-10 px-3.5 rounded-xl bg-white shadow-[0_2px_8px_rgba(15,23,42,0.06)] text-[#111315] font-bold text-sm hover:bg-[#EDF1F4] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" strokeWidth={2.4} />
        Volver
      </button>

      <div className="bg-white rounded-[24px] p-6 sm:p-7 shadow-[0_4px_20px_rgba(15,23,42,0.08)]">
        <div className="flex flex-col items-center text-center">
          <ShitbidLogo variant="onLight" size="large" />
          <p className="mt-3 text-xs font-extrabold tracking-[0.12em] uppercase text-[#009AA6]">
            «QUE EMPIECE LA PUJA»
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-extrabold text-[#111315] mb-1.5"
            >
              Correo electrónico
            </label>
            <input
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              autoComplete="email"
              className="w-full h-12 px-3.5 rounded-xl bg-[#F5F7F9] border border-black/[0.08] text-sm font-semibold text-[#111315] placeholder:text-[#848E98] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-extrabold text-[#111315] mb-1.5"
            >
              Contraseña
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tu contraseña"
                autoComplete="current-password"
                className="w-full h-12 pl-3.5 pr-12 rounded-xl bg-[#F5F7F9] border border-black/[0.08] text-sm font-semibold text-[#111315] placeholder:text-[#848E98] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#00B5C2]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-lg flex items-center justify-center text-[#5B636B] hover:bg-black/5 cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="w-[18px] h-[18px]" />
                ) : (
                  <Eye className="w-[18px] h-[18px]" />
                )}
              </button>
            </div>
          </div>

          <label className="flex items-center gap-2.5 py-1 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={keepSignedIn}
              onChange={(e) => setKeepSignedIn(e.target.checked)}
              className="w-5 h-5 rounded accent-[#00B5C2] cursor-pointer"
            />
            <span className="text-sm font-semibold text-[#2E343A]">
              Mantener sesión iniciada
            </span>
          </label>

          {errorMessage && (
            <p className="text-xs font-bold text-[#B91C1C] bg-[#FEF2F2] rounded-lg px-3 py-2">
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            className="w-full h-12 rounded-xl bg-[#00B5C2] hover:bg-[#00A4B0] active:scale-[0.985] text-white font-extrabold text-sm tracking-wide shadow-[0_4px_14px_rgba(0,181,194,0.28)] transition-all cursor-pointer"
          >
            ACCEDER
          </button>
        </form>

        <div className="mt-5 pt-4 border-t border-black/[0.06] flex flex-col gap-2.5 text-center">
          <button
            type="button"
            onClick={onOpenRecoverPassword}
            className="h-10 rounded-xl text-sm font-bold text-[#009AA6] hover:bg-[#D7F5F7]/50 transition-colors cursor-pointer"
          >
            Recuperar contraseña
          </button>

          <button
            type="button"
            onClick={onOpenRegister}
            className="h-11 rounded-xl bg-[#111315] hover:bg-[#23272B] text-white text-sm font-extrabold transition-colors cursor-pointer"
          >
            Registro
          </button>
        </div>

        <p className="mt-4 text-[11px] text-center text-[#747E88]">
          Acceso simulado de demostración · No requiere credenciales reales
        </p>
      </div>
    </section>
  );
};
