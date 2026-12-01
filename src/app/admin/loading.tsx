export default function AdminLoading() {
  return (
    <section aria-live="polite" className="admin-loading">
      <span className="admin-spinner" aria-hidden="true" />
      Carregando dados da administração...
    </section>
  );
}
