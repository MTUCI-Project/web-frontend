import { Navigate, Outlet, createBrowserRouter, RouterProvider } from 'react-router-dom';
import { MainLayout } from '@app/layouts/main-layout';
import { AuthLayout } from '@app/layouts/auth-layout';
import { ProtectedRoute } from '@features/auth/ui/protected-route';
import { AdminPage } from '@pages/admin/admin-page';
import { AnnouncementsPage } from '@pages/announcements/announcements-page';
import { AuthPage } from '@pages/auth/auth-page';
import { DashboardPage } from '@pages/dashboard/dashboard-page';
import { ForbiddenPage } from '@pages/forbidden/forbidden-page';
import { LibraryPage } from '@pages/library/library-page';
import { ListenerPage } from '@pages/listener/listener-page';
import { NotFoundPage } from '@pages/not-found/not-found-page';
import { PlaylistsPage } from '@pages/playlists/playlists-page';
import { StationDetailsPage } from '@pages/station-details/station-details-page';
import { StationsPage } from '@pages/stations/stations-page';

const router = createBrowserRouter([
  {
    element: <Outlet />,
    children: [
      { path: '/listen/:slug', element: <ListenerPage /> },
      {
        element: <AuthLayout />,
        children: [
          { path: '/login', element: <AuthPage mode="login" /> },
          { path: '/register', element: <AuthPage mode="register" /> }
        ]
      },
      {
        element: (
          <ProtectedRoute>
            <MainLayout />
          </ProtectedRoute>
        ),
        children: [
          { path: '/', element: <DashboardPage /> },
          {
            path: '/stations',
            element: (
              <ProtectedRoute requiredPermissions={['stations.read']}>
                <StationsPage />
              </ProtectedRoute>
            )
          },
          {
            path: '/stations/:stationId',
            element: (
              <ProtectedRoute requiredPermissions={['stations.read', 'runtime.read']}>
                <StationDetailsPage />
              </ProtectedRoute>
            )
          },
          {
            path: '/playlists',
            element: (
              <ProtectedRoute requiredPermissions={['stations.read', 'playlists.read']}>
                <PlaylistsPage />
              </ProtectedRoute>
            )
          },
          {
            path: '/library',
            element: (
              <ProtectedRoute requiredPermissions={['library.read']}>
                <LibraryPage />
              </ProtectedRoute>
            )
          },
          {
            path: '/announcements',
            element: (
              <ProtectedRoute requiredPermissions={['announcements.manage']}>
                <AnnouncementsPage />
              </ProtectedRoute>
            )
          },
          {
            path: '/admin',
            element: (
              <ProtectedRoute requiredPermissions={['users.read', 'stations.read_all', 'roles.read', 'engine_events.read_all']} any>
                <AdminPage />
              </ProtectedRoute>
            )
          }
        ]
      },
      { path: '/forbidden', element: <ForbiddenPage /> },
      { path: '/404', element: <NotFoundPage /> },
      { path: '*', element: <Navigate to="/404" replace /> }
    ]
  }
]);

export const AppRouter = () => <RouterProvider router={router} />;
