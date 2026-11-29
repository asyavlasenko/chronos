import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useAuth from '../hooks/useAuth';
import PageLoader from '../components/ui/PageLoader';
import GuestHomePage from '../pages/GuestHomePage';

const HOME_PATH = '/';

export default function RequireAuth() {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) return <PageLoader />;
  if (user) return <Outlet />;
  if (location.pathname === HOME_PATH) return <GuestHomePage />;
  return <Navigate to="/login" replace state={{ from: location }} />;
}
