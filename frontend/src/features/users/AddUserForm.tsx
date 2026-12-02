import { PasswordInput } from "../../shared/components/PasswordInput";
import { useAuth } from "../../context/AuthContext";
import { Link, useNavigate } from "react-router";
import React, { useState } from 'react';
import { type UserRequestDTO } from "./UserFetch";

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
  const labelClass = isModal ? "font-medium text-[#1d4237]" : "font-medium text-muted/70";
  const inputClass = isModal
    ? "border-amber-700/30 bg-white/60 text-[#1d4237] placeholder:text-[#1d4237]"
    : "bg-transparent placeholder:text-muted/40";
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

  return (
    <section className={isModal ? "px-6 py-6 font-corm text-[#1d4237] sm:px-10" : "min-h-screen bg-canvas px-6 pb-12 pt-40"}>
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-sm">
        <h1 className={`text-center font-play text-2xl font-bold text-ink ${isModal ? "mt-2" : ""}`}>Skapa konto</h1>
        <p className={`mb-6 mt-2 text-center ${isModal ? "text-[#1d4237]" : "text-muted/70"}`}>Ditt nästa äventyr väntar.</p>
        <fieldset disabled={pending} className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-3">
            <label htmlFor="register-name" className={labelClass}>Namn</label>
            <input
              id="register-name" type="text" name="name" autoComplete="name" maxLength={100} required
              value={formData.name} onChange={handleChange} placeholder="Ange ditt namn"
              className={`h-12 w-full min-w-0 rounded-[10px] px-4 text-base focus:outline-2 focus:outline-primary ${inputClass}`}
            />
          </div>
          <div className="flex flex-col gap-3">
            <label htmlFor="register-email" className={labelClass}>E-post</label>
            <input
              id="register-email" type="email" name="email" autoComplete="email" maxLength={255} required
              value={formData.email} onChange={handleChange} placeholder="namn@exempel.se"
              className={`h-12 w-full min-w-0 rounded-[10px] px-4 text-base focus:outline-2 focus:outline-primary ${inputClass}`}
            />
          </div>
          <div className="flex flex-col gap-3">
            <label htmlFor="register-password" className={labelClass}>Lösenord</label>
            <PasswordInput
              id="register-password" name="password" autoComplete="new-password" minLength={8} required
              aria-describedby="password-requirements" value={formData.password}
              onChange={handleChange} placeholder="Välj ett lösenord"
              className={`h-12 rounded-[10px] px-4 text-base focus:outline-2 focus:outline-primary ${inputClass}`}
            />
            <p id="password-requirements" className={`text-sm ${isModal ? "text-[#1d4237]" : "text-muted/70"}`}>Lösenordet måste innehålla minst 8 tecken.</p>
          </div>
                      <button type="submit" className={`mt-1 h-14 w-full rounded-[10px] px-4 text-lg text-white disabled:opacity-50 ${isModal ? "bg-[#365f53] hover:bg-[#235e4f]" : "bg-primary-strong hover:bg-primary"}`}>
            {pending ? "Skapar konto…" : "Skapa konto"}
          </button>
        </fieldset>
        {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
        <p className="mt-4 text-center">Har du redan ett konto? {onSwitchToLogin ? (
          <button type="button" onClick={onSwitchToLogin} className={`font-medium hover:underline ${isModal ? "text-[#1d4237]" : "text-primary-strong"}`}>Logga in</button>
        ) : (
          <Link to="/login" className="font-medium hover:underline">Logga in</Link>
        )}</p>
      </form>
    </section>
  );
}
