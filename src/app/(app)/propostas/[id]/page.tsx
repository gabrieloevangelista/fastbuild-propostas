import Visualizar from "@/components/Visualizar";

export const metadata = { title: "Proposta | FASTBUILD" };

export default async function Page({ params }: PageProps<"/propostas/[id]">) {
  return <Visualizar id={(await params).id} />;
}
