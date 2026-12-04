import Editor from "@/components/Editor";

export const metadata = { title: "Editar proposta | FASTBUILD" };

export default async function Page({ params }: PageProps<"/propostas/[id]/editar">) {
  return <Editor id={(await params).id} />;
}
