export default function PageContainer({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="pt-14 pb-20 px-4 max-w-lg mx-auto min-h-screen">
      {children}
    </main>
  );
}
