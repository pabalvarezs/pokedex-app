import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { login, user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError(t("Tienes que ingresar usuario y contraseña, po."));
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login(username.trim(), password.trim());
      navigate("/");
    } catch (err: any) {
      setError(err?.message || t("Usuario o contraseña incorrectos."));
    } finally {
      setLoading(false);
    }
  };

  if (user) {
    return (
      <div className="glass-surface glass-blur max-w-md mx-auto my-12 rounded-3xl border border-gray-200 p-8 shadow-sm text-center">
        <span className="text-5xl mb-3 block">👋</span>
        <h2 className="text-2xl font-black text-gray-800">
          {t("¡Ya estás conectado,") + " " + user.name + "!"}
        </h2>
        <p className="text-sm text-gray-500 mt-1 mb-6">
          {t("Rol:")}{" "}
          <span className="font-semibold text-red-600">
            {user.role === "admin" ? t("Administrador") : t("Entrenador")}
          </span>
        </p>
        <Link
          to="/"
          className="inline-block w-full py-3 bg-red-600 text-white rounded-xl text-sm font-bold hover:bg-red-700 transition shadow-sm"
        >
          {t("Ir a explorar la Pokédex al tiro 👈")}
        </Link>
        {user.role === "admin" && (
          <Link
            to="/admin"
            className="inline-block w-full mt-3 py-3 bg-gray-800 text-white rounded-xl text-sm font-bold hover:bg-gray-900 transition shadow-sm"
          >
            {t("Ir al panel de admin 🛡️")}
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto my-8">
      {/* Formulario de Login */}
      <div className="glass-surface glass-blur rounded-3xl border border-gray-200 p-8 shadow-sm">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-3 text-2xl font-black shadow-inner">
            ⚡
          </div>
          <h1 className="text-2xl font-black text-gray-800">
            {t("Acceso de entrenadores")}
          </h1>
          <p className="text-xs text-gray-500 mt-1">
            {t("Ingresa a tu cuenta para administrar la Pokédex y tus regalones")}
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-center gap-2">
            <span>⚠️</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              {t("Nombre de usuario:")}
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder={t("Tu nombre de usuario")}
              className="w-full border border-gray-300 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              {t("Contraseña:")}
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-gray-300 rounded-xl px-4 py-2.5 pr-11 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500 bg-white"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={
                  showPassword ? t("Ocultar contraseña") : t("Mostrar contraseña")
                }
                aria-pressed={showPassword}
                className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-500 hover:text-red-600 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 rounded-lg"
              >
                {showPassword ? (
                  <EyeOff className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Eye className="w-5 h-5" aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="text-right mt-1.5">
              <Link
                to="/recuperar"
                className="text-xs font-semibold text-red-600 hover:text-red-700 transition"
              >
                {t("¿Olvidaste tu contraseña?")}
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-xl transition shadow-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-50"
          >
            <span>
              {loading ? t("Entrando al tiro...") : t("Entrar a la Pokédex 🚀")}
            </span>
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-gray-100 text-center">
          <Link
            to="/"
            className="text-xs font-semibold text-gray-500 hover:text-red-600 transition"
          >
            {t("← Volver a la portá sin conectarse")}
          </Link>
        </div>
      </div>
    </div>
  );
}
