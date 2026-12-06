import Link from "next/link";
import { requireAccountType } from "@/lib/authorization";
import { listBackendProjects, getBackendDashboard } from "@/lib/backend-projects";
import { Card, CardBody, CardHeader } from "@/components/ui/Card";
import { PROJECT_ROLE_LABELS } from "@/lib/projects/types";
import { formatMoney } from "@/lib/workspace-client";

export const metadata = { title: "Your construction dashboard" };

function formatMaybeMoney(amountCents: number, currency: string) {
  return formatMoney(amountCents, currency || "KES");
}

export default async function OwnerDashboardPage() {
  const user = await requireAccountType("PROJECT_OWNER");
  const [projects, dash] = await Promise.all([listBackendProjects(), getBackendDashboard()]);
  const data = dash.ok ? dash.data : null;
  const dashboardProjects = data?.projects ?? [];

  const currencies = new Set(projects.map(({ project }) => project.currency || "KES"));
  const singleCurrency = currencies.size === 1 ? [...currencies][0] : null;
  const displayCurrency = singleCurrency ?? "KES";

  const totalBudgetCents = projects.reduce((sum, { project }) => sum + (project.budgetCents ?? 0), 0);
  const committedCents = dashboardProjects.reduce((sum, item) => sum + (item.summary.committedCents ?? 0), 0);
  const approvedExpenditureCents = dashboardProjects.reduce((sum, item) => sum + (item.summary.approvedExpenseCents ?? 0), 0);
  const pendingDecisions = dashboardProjects.reduce((sum, item) => sum + (item.summary.pendingApprovals ?? 0) + (item.summary.pendingExpenses ?? 0), 0);
  const pendingActions = data?.pendingActions ?? [];

  const moneyValue = (amount: number) => {
    if (!singleCurrency && currencies.size > 1) return "Multiple currencies";
    return formatMaybeMoney(amount, displayCurrency);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col gap-5 border-b border-navy/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">Welcome, {user.name}</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-[var(--text)] sm:text-4xl">Your construction dashboard</h1>
          <p className="mt-2 text-base font-medium text-[var(--text)]">Your projects, your decisions, your control.</p>
          <p className="mt-2 text-base text-[var(--muted)]">Plan your construction, manage your team, track costs, and stay informed at every stage.</p>
        </div>
        <Link href="/owner/projects" className="inline-flex items-center justify-center rounded-md bg-accent px-5 py-3 text-sm font-semibold text-[#0D1B2E] hover:bg-accent-dark">
          + Create new project
        </Link>
      </header>

      <section aria-labelledby="summary-heading" className="space-y-4">
        <div>
          <h2 id="summary-heading" className="text-lg font-semibold text-[var(--text)]">Project overview</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Real figures from your active project records.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Active projects</p><p className="mt-2 text-2xl font-bold text-[var(--text)]">{projects.length}</p><p className="mt-2 text-sm text-[var(--muted)]">Projects you can access</p></CardBody></Card>
          <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Total project budget</p><p className="mt-2 text-2xl font-bold text-[var(--text)]">{moneyValue(totalBudgetCents)}</p><p className="mt-2 text-sm text-[var(--muted)]">Sum of project budgets</p></CardBody></Card>
          <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Committed costs</p><p className="mt-2 text-2xl font-bold text-[var(--text)]">{moneyValue(committedCents)}</p><p className="mt-2 text-sm text-[var(--muted)]">Approved and pending expense records</p></CardBody></Card>
          <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Approved expenditure</p><p className="mt-2 text-2xl font-bold text-[var(--text)]">{moneyValue(approvedExpenditureCents)}</p><p className="mt-2 text-sm text-[var(--muted)]">Expenses approved in project records</p></CardBody></Card>
          <Card><CardBody><p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">Pending decisions</p><p className="mt-2 text-2xl font-bold text-[var(--text)]">{pendingDecisions}</p><p className="mt-2 text-sm text-[var(--muted)]">Approvals and expense decisions waiting</p></CardBody></Card>
        </div>
        {!singleCurrency && currencies.size > 1 && (
          <p className="text-sm text-[var(--muted)]">Financial totals are shown per recorded currency context where possible. Projects currently use multiple currencies.</p>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text)]">My construction projects</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">Manage your construction projects from planning to completion.</p>
          </div>
          <Link href="/owner/projects" className="text-sm font-semibold text-primary hover:underline dark:text-amber">View all projects</Link>
        </div>
        {projects.length === 0 ? (
          <Card>
            <CardBody className="py-8">
              <p className="text-base font-semibold text-[var(--text)]">No construction projects yet.</p>
              <p className="mt-2 max-w-2xl text-sm text-[var(--muted)]">Start by creating your project. Define what you want to build, establish your budget, and organize the professionals and resources needed to bring your plans to life.</p>
              <Link href="/owner/projects" className="mt-5 inline-block rounded-md bg-accent px-5 py-3 text-sm font-semibold text-[#0D1B2E] hover:bg-accent-dark">Create your first project</Link>
            </CardBody>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {projects.slice(0, 6).map(({ project, membership }) => {
              const summary = dashboardProjects.find((item) => item.project.id === project.id)?.summary;
              return (
                <Card key={project.id}>
                  <CardHeader
                    title={project.name}
                    subtitle={`${project.type} · ${project.location}`}
                    action={<span className="rounded-full bg-navy/10 px-3 py-1 text-xs font-bold text-navy dark:bg-white/10 dark:text-white">{PROJECT_ROLE_LABELS[membership.role as keyof typeof PROJECT_ROLE_LABELS] ?? membership.role}</span>}
                  />
                  <CardBody className="space-y-4">
                    <dl className="grid gap-3 text-sm sm:grid-cols-2">
                      <div><dt className="text-[var(--muted)]">Construction stage</dt><dd className="mt-1 font-medium text-[var(--text)]">{project.constructionStage?.replaceAll("_", " ") ?? "Not set"}</dd></div>
                      <div><dt className="text-[var(--muted)]">Approved budget</dt><dd className="mt-1 font-medium text-[var(--text)]">{formatMaybeMoney(project.budgetCents ?? 0, project.currency || "KES")}</dd></div>
                      <div><dt className="text-[var(--muted)]">Pending decisions</dt><dd className="mt-1 font-medium text-[var(--text)]">{(summary?.pendingApprovals ?? 0) + (summary?.pendingExpenses ?? 0)}</dd></div>
                      <div><dt className="text-[var(--muted)]">Last updated</dt><dd className="mt-1 font-medium text-[var(--text)]">{new Date(project.updatedAt).toLocaleDateString("en-GB")}</dd></div>
                    </dl>
                    <p className="text-sm text-[var(--muted)]">View project details, track progress, manage professionals, review costs, and make important decisions from one place.</p>
                    <div className="flex flex-wrap gap-3">
                      <Link href={`/dashboard/projects/${project.id}`} className="rounded-md border border-navy/15 px-3 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--bg-alt)]">View project</Link>
                      <Link href={`/dashboard/projects/${project.id}`} className="rounded-md bg-navy px-3 py-2 text-sm font-semibold text-white hover:bg-navy-deep">Manage project</Link>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-[var(--text)]">Decisions requiring your attention</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">Review proposals, work submissions, purchase requests, and payment approvals before making your next project commitment.</p>
        </div>
        {pendingActions.length === 0 ? (
          <Card><CardBody><p className="text-sm text-[var(--muted)]">No pending decisions right now. When approvals or expense requests need your review, they will appear here.</p></CardBody></Card>
        ) : (
          <div className="space-y-3">
            {pendingActions.slice(0, 8).map((action) => (
              <Card key={`${action.actionType}-${action.id}`}>
                <CardBody className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text)]">{action.title}</p>
                    <p className="mt-1 text-sm text-[var(--muted)]">{action.projectName} · {action.actionType === "EXPENSE" ? "Expense request" : "Approval request"} · {new Date(action.createdAt).toLocaleDateString("en-GB")}</p>
                    {typeof action.amountCents === "number" && <p className="mt-1 text-sm text-[var(--muted)]">Proposed amount: {formatMaybeMoney(action.amountCents, displayCurrency)}</p>}
                  </div>
                  <Link href={`/dashboard/projects/${action.projectId}/${action.actionType === "EXPENSE" ? "budget" : "approvals"}`} className="inline-flex items-center justify-center rounded-md border border-navy/15 px-3 py-2 text-sm font-semibold text-[var(--text)] hover:bg-[var(--bg-alt)]">Review</Link>
                </CardBody>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
