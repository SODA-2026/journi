import { useState } from "react";
import { UserRound } from "lucide-react";
import { API_BASE_URL } from "../../api/ApiClient";

interface UserAvatarProps {
    imageUrl: string | null;
    name: string;
    className?: string;
}

export function UserAvatar({ imageUrl, name, className = "h-10 w-10" }: UserAvatarProps) {
    const [failedImage, setFailedImage] = useState<string | null>(null);
    const isLocalImage = imageUrl?.startsWith("/api/profile-images/");
    const canShowImage = imageUrl && (isLocalImage || /^https?:\/\//i.test(imageUrl)) && imageUrl !== failedImage;

    if (canShowImage) {
        return (
            <img
                src={isLocalImage ? API_BASE_URL + imageUrl : imageUrl}
                alt={name}
                referrerPolicy="no-referrer"
                onError={() => setFailedImage(imageUrl)}
                className={`shrink-0 rounded-full object-cover ${className}`}
            />
        );
    }

    return (
        <span className={`flex shrink-0 items-center justify-center rounded-full bg-[#e7efea] text-[#235e4f] ${className}`}>
            <UserRound aria-hidden="true" className="h-1/2 w-1/2" />
        </span>
    );
}
