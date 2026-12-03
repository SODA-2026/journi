import { PasswordInput } from "../../shared/components/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { Link, useNavigate } from "react-router";
import React, { useState } from 'react';
import { type UserRequestDTO } from "./UserFetch";
import { AuthShell, authFieldClass, authPasswordClass } from "../../shared/layout/AuthShell";

interface AddUserFormProps {
  isModal?: boolean;
  onClose?: () => void;
  onSwitchToLogin?: () => void;
}

export function AddUserForm({ isModal = false, onClose, onSwitchToLogin }: AddUserFormProps) {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [formData, setFormData] = useState<UserRequestDTO>({
    email: '',
    name: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPending(true);
    setError("");
    try {
      await register(formData);
      onClose?.();
      navigate("/trips");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kunde inte skapa konto");
    } finally {
      setPending(false);
    }
  };

  const form = (
    <form onSubmit={handleSubmit} className="w-full">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[#3b2d1a]">Skapa konto</h1>
        <span className="gold-rule mx-auto mt-3 block" aria-hidden="true" />
        <p className="mb-6 mt-3 text-[#77613f]">Ditt nästa äventyr väntar.</p>
      </div>
      <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
        <div className="flex flex-col gap-2">
          <label htmlFor="register-name" className="font-semibold text-[#77613f]">Namn</label>
          <input
            id="register-name" type="text" name="name" autoComplete="name" maxLength={100} required
            value={formData.name} onChange={handleChange} placeholder="Ange ditt namn"
            className={authFieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="register-email" className="font-semibold text-[#77613f]">E-post</label>
          <input
            id="register-email" type="email" name="email" autoComplete="email" maxLength={255} required
            value={formData.email} onChange={handleChange} placeholder="namn@exempel.se"
            className={authFieldClass}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="register-password" className="font-semibold text-[#77613f]">Lösenord</label>
          <PasswordInput
            id="register-password" name="password" autoComplete="new-password" minLength={8} required
            aria-describedby="password-requirements" value={formData.password}
            onChange={handleChange} placeholder="Välj ett lösenord"
            className={authPasswordClass}
          />
          <p id="password-requirements" className="text-sm text-[#77613f]">Lösenordet måste innehålla minst 8 tecken.</p>
        </div>
        <button type="submit" className="btn-primary mt-1 h-14 w-full text-lg disabled:opacity-50">
          {pending ? "Skapar konto…" : "Skapa konto"}
        </button>
      </fieldset>
      {error && <p role="alert" className="mt-3 text-[#8a2f1f]">{error}</p>}
      <p className="mt-5 border-t border-dashed border-[#c9b28a] pt-4 text-center">
        Har du redan ett konto? {onSwitchToLogin ? (
          <button type="button" onClick={onSwitchToLogin} className="font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Logga in</button>
        ) : (
          <Link to="/login" className="font-semibold text-[#5a3b26] hover:text-[#7a5614] hover:underline">Logga in</Link>
        )}
      </p>
    </form>
  );

  return isModal
    ? <section className="px-6 py-6 font-corm text-[#3b2d1a] sm:px-10">{form}</section>
    : <AuthShell>{form}</AuthShell>;
}
