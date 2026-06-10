export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <main className="min-h-screen bg-background">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_480px]">
        <section className="hidden bg-[linear-gradient(135deg,#164e4a_0%,#1f6f68_42%,#d9912b_100%)] p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div>
            <div className="text-4xl font-bold tracking-normal">NEXUS</div>
            <p className="mt-3 max-w-md text-base font-semibold text-white/85">
              Integrated Project Control Platform
            </p>
          </div>
          <div className="max-w-xl pb-4">
            <h1 className="text-5xl font-semibold leading-tight tracking-normal">
              Control inteligente para proyectos industriales.
            </h1>
            <p className="mt-5 text-lg leading-8 text-white/82">
              Una base SaaS segura para empresas, proyectos, roles, permisos y
              control ejecutivo.
            </p>
          </div>
        </section>
        <section className="flex items-center justify-center px-5 py-10">
          {children}
        </section>
      </div>
    </main>
  );
}
