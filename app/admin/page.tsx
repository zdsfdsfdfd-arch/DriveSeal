import { Top } from "@/components/Brand";
import { local, owner } from "@/lib/server";
import { Account, Console } from "./Console";
export const metadata = { title: "Owner portal", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";
export default async function Admin({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const signed = await owner().catch(() => false);
  const id = Number((await searchParams).id);
  return (
    <>
      <Top>{signed ? <Account logout /> : undefined}</Top>
      <main className={"owner stack" + (!signed ? " login" : "")}>
        {local && <div className="notice">Local preview · Test data · Email delivery is disabled</div>}
        {signed ? <Console initial={Number.isInteger(id) && id > 0 ? id : 0} /> : <Account />}
      </main>
    </>
  );
}
