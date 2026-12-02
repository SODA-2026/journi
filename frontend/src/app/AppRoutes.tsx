import { useLayoutEffect } from "react";
import { Navigate, Outlet, Route, Routes, useLocation } from "react-router";
import { useAuth } from "../context/AuthContext";
import { HomePage } from "../pages/HomePage";
import { LoginForm } from "../features/users/LoginForm";
import { CreateAccountPage } from "../features/users/RegisterPage";
import { InvitationsPage } from "../pages/InvitationsPage";
import { MyDashboard } from "../pages/MyDashboard";
import { MyTripsPage } from "../pages/MyTripsPage";
import { CreateTripPage } from "../pages/CreateTripPage";
import { TripDetailsPage } from "../pages/TripDetailsPage";
import { ExplorePage } from "../features/explore/ExplorePage";

import { PublicLayout } from "../shared/layout/PublicLayout";
import { AppLayout } from "../shared/layout/AppLayout";
import { ProfilePage } from "../pages/ProfilePage";
import { ForgotPasswordPage } from "../features/users/ForgotPasswordPage";
import { ResetPasswordPage } from "../features/users/ResetPasswordPage";
import { CityPage } from "../pages/CityPage";
import "../shared/appTheme.css";

// Wait for the session check before showing protected pages.
function Protected() {
    const { user, loading, error } = useAuth();

    if (loading) {
        return <p role="status">Laddar session...</p>;
    }

    if (error) {
        return <p role="alert">{error}</p>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}

export function AppRoutes() {
    const { pathname } = useLocation();

    useLayoutEffect(() => {
        const themeClass = "journi-app-theme";
        document.body.classList.toggle(themeClass, pathname !== "/");
        return () => document.body.classList.remove(themeClass);
    }, [pathname]);

    return (
        <Routes>
            {/* Public pages with NavBar */}
            <Route element={<PublicLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route path="/login" element={<LoginForm />} />
                <Route path="/register" element={<CreateAccountPage />} />
                <Route
                    path="/forgot-password"
                    element={<ForgotPasswordPage />}
                />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>

            {/* Pages requiring login, with the shared sidebar */}
            <Route element={<Protected />}>
                <Route element={<AppLayout />}>
                    <Route path="/dashboard" element={<MyDashboard />} />
                    <Route path="/profile" element={<ProfilePage />} />
                    <Route path="/invitations" element={<InvitationsPage />} />
                    <Route path="/trips" element={<MyTripsPage />} />
                    <Route path="/trips/new" element={<CreateTripPage />} />
                    <Route path="/trips/:id" element={<TripDetailsPage />} />

                    <Route path="/explore" element={<ExplorePage />} />
                    <Route path="/cities/:id" element={<CityPage />} />
                </Route>
            </Route>
        </Routes>
    );
}
