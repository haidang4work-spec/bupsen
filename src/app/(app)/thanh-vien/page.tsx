import { getMembersWithCoverage } from "@/lib/data";
import { getRole } from "@/lib/auth";
import { PageHead } from "@/components/Page";
import { MemberList } from "./MemberList";

export default async function Page() {
  const [members, role] = await Promise.all([getMembersWithCoverage(), getRole()]);
  return (
    <div>
      <PageHead title="Thành viên" sub={`${members.filter((m) => m.active).length} đang tham gia · ${members.length} tổng`} />
      <MemberList
        canEdit={role === "admin"}
        members={members.map((m) => ({
          id: m.id,
          name: m.name,
          phone: m.phone,
          active: m.active,
          owed: m.cov.owedMonths.length,
          paidThrough: m.cov.paidThrough,
          start: m.cov.start,
          total: m.cov.totalMonthly + m.cov.totalExtra,
        }))}
      />
    </div>
  );
}
