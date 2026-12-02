import { useId, useState, type InputHTMLAttributes } from "react";
import { Eye, EyeOff } from "lucide-react";

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
    visible?: boolean;
    onToggleVisibility?: () => void;
};

export function PasswordInput({ id, className = "", disabled, visible, onToggleVisibility, ...props }: PasswordInputProps) {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const [localVisible, setLocalVisible] = useState(false);
    const isVisible = visible ?? localVisible;

    return (
        <span className="relative inline-flex max-w-full items-center">
            <input {...props} id={inputId} type={isVisible ? "text" : "password"} disabled={disabled}
                className={`w-full ${className} pr-12`} />
            <button
                type="button"
                aria-label={isVisible ? "Dölj lösenord" : "Visa lösenord"}
                aria-pressed={isVisible}
                aria-controls={inputId}
                disabled={disabled}
                onClick={onToggleVisibility ?? (() => setLocalVisible(value => !value))}
                className="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded text-[#526c62] hover:bg-[#e7efea] focus-visible:outline-2 focus-visible:outline-[#235e4f] disabled:opacity-50"
            >
                {isVisible ? <Eye size={20} aria-hidden="true" /> : <EyeOff size={20} aria-hidden="true" />}
            </button>
        </span>
    );
}
