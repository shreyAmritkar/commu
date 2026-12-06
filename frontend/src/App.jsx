import { HashRouter, Link, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { AuthProvider, rememberReturnTo, useAuth } from './lib/auth';
import Layout from './components/Layout';
import Library from './pages/Library';
import Setup from './pages/Setup';
import Chat from './pages/Chat';
import Results from './pages/Results';
import Compare from './pages/Compare';
import History from './pages/History';
import Auth from './pages/Auth';
import Account from './pages/Account';
import AdminScenarios from './pages/AdminScenarios';

// Route guard: remember where the user was going, then send them to sign in.
function RequireAuth({ children }) {
  const { loggedIn } = useAuth();
  const location = useLocation();
  if (!loggedIn) {
    rememberReturnTo(location.pathname + location.search);
    return <Navigate to="/login" replace />;
  }
  return children;
}

function PublicOnly({ children }) {
  const { loggedIn } = useAuth();
  return loggedIn ? <Navigate to="/" replace /> : children;
}
// The backend enforces ADMIN too; this just keeps non-admins away from a page that would only show 403s.
function RequireAdmin({ children }) {
  const { user } = useAuth();
  return user?.role === 'ADMIN' ? children : <Navigate to="/" replace />;
}
// Remount a page when its URL params change, so no state leaks between sessions.
function Keyed({ render }) {
  const params = useParams();
  return <div key={Object.values(params).join('/')}>{render(params)}</div>;
}

const guard = (el) => <RequireAuth>{el}</RequireAuth>;

function NotFound() {
  return (
    <div className="empty">
      <h2>Page not found</h2>
      <Link className="btn primary" to="/">Back to scenarios</Link>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={guard(<Library />)} />
            <Route path="/setup/:id" element={guard(<Keyed render={(p) => <Setup id={p.id} />} />)} />
            <Route path="/chat/:id" element={guard(<Keyed render={(p) => <Chat id={p.id} />} />)} />
            <Route path="/results/:id" element={guard(<Keyed render={(p) => <Results id={p.id} />} />)} />
            <Route path="/compare/:sessionId/:altId" element={guard(<Keyed render={(p) => <Compare sessionId={p.sessionId} altId={p.altId} />} />)} />
            <Route path="/history" element={guard(<History />)} />
            <Route path="/account" element={guard(<Account />)} />
            <Route path="/admin/scenarios" element={guard(<RequireAdmin><AdminScenarios /></RequireAdmin>)} />
            <Route path="/login" element={<PublicOnly><Auth mode="login" key="login" /></PublicOnly>} />
            <Route path="/register" element={<PublicOnly><Auth mode="register" key="register" /></PublicOnly>} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </AuthProvider>
  );
}
