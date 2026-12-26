export default function Template({ children }: { children: React.ReactNode }) {
  return (
    // Fondu seul (en CSS) : un transform ici décalerait les éléments fixes des pages.
    // [&>*]:w-full : les pages en "max-w-* mx-auto" ne sont pas étirées dans un flex-col
    // et un carrousel horizontal élargissait alors toute la page sur mobile
    <div className="animate-fade-in flex-1 flex flex-col w-full min-w-0 [&>*]:w-full [&>*]:min-w-0">
      {children}
    </div>
  );
}
