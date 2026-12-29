import AppRouter from './routes/router';

export default function App({ path, search }: { path: string; search?: string }) {
  return <AppRouter initialPath={path} initialSearch={search} />;
}
