export default function NotFound() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center h-[100dvh]">
      <h1 className="text-6xl font-extrabold text-primary mb-4">404</h1>
      <h2 className="text-2xl font-bold mb-2">Página não encontrada</h2>
      <p className="text-muted-foreground mb-8">O caminho que você está procurando não existe ou foi movido.</p>
      <a href="/" className="px-6 py-3 bg-primary text-white rounded-xl font-medium shadow-[0_0_20px_rgba(11,95,255,0.3)] hover:shadow-[0_0_30px_rgba(11,95,255,0.5)] transition-all">
        Voltar ao Início
      </a>
    </div>
  );
}