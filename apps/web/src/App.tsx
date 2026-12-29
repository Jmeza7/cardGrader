import { Link, Navigate, NavLink, Route, Routes } from 'react-router';
import { Catalog } from './pages/Catalog.tsx';

export function App() {
  return (
    <>
      <header className="topbar">
        <span className="brand">Card Grader</span>
        <nav aria-label="Main">
          <NavLink to="/catalog">Catalog</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/catalog" replace />} />
          <Route path="/catalog" element={<Catalog />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}

function NotFound() {
  return (
    <>
      <title>Page not found · Card Grader</title>
      <h1>Page not found</h1>
      <p>
        There is nothing at this address. <Link to="/catalog">Go to the catalog</Link>
      </p>
    </>
  );
}
