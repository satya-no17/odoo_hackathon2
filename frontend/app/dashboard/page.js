"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

const API_URL = "http://localhost:5000"

const Page = () => {
    const router = useRouter()

    const [user, setUser] = useState(null)
    const [kpis, setKpis] = useState(null)

    const [overdue, setOverdue] = useState({
        overdueReturns: [],
        overdueBookings: [],
        overdueMaintenance: [],
    })

    const [loading, setLoading] = useState(true)
    const [error, setError] = useState("")

    useEffect(() => {
        const loadDashboard = async () => {
            try {
                const storedUser = localStorage.getItem("user")

                if (!storedUser) {
                    router.replace("/")
                    return
                }

                const parsedUser = JSON.parse(storedUser)

                setUser(parsedUser)

                const params = new URLSearchParams({
                    role: parsedUser.role,
                    userId: parsedUser.id,
                    departmentId: parsedUser.department_id || "",
                })

                const [kpiRes, overdueRes] = await Promise.all([
                    fetch(
                        `${API_URL}/dash/kpis?${params.toString()}`
                    ),
                    fetch(
                        `${API_URL}/dash/overdue?${params.toString()}`
                    ),
                ])

                if (!kpiRes.ok) {
                    throw new Error(
                        "Failed to load dashboard KPIs"
                    )
                }

                if (!overdueRes.ok) {
                    throw new Error(
                        "Failed to load overdue items"
                    )
                }

                const [kpiData, overdueData] =
                    await Promise.all([
                        kpiRes.json(),
                        overdueRes.json(),
                    ])

                console.log("KPIs:", kpiData)
                console.log("Overdue:", overdueData)

                setKpis(kpiData)

                setOverdue({
                    overdueReturns:
                        overdueData.overdueReturns || [],

                    overdueBookings:
                        overdueData.overdueBookings || [],

                    overdueMaintenance:
                        overdueData.overdueMaintenance || [],
                })
            } catch (err) {
                console.error(err)

                setError(
                    err.message || "Failed to load dashboard"
                )
            } finally {
                setLoading(false)
            }
        }

        loadDashboard()
    }, [router])

    if (loading) {
        return (
            <main className="flex min-h-screen w-full items-center justify-center bg-slate-950 text-white">
                Loading dashboard...
            </main>
        )
    }

    if (error) {
        return (
            <main className="flex min-h-screen items-center justify-center bg-slate-950 text-red-400">
                {error}
            </main>
        )
    }

    return (
        <main className="w-full min-h-screen bg-slate-950 p-8 text-white">
            <div className="mx-auto max-w-7xl">
                <DashboardHeader user={user} />

                <KpiSection kpis={kpis} />

                <div className="mt-10 space-y-10">
                    <OverdueReturns
                        items={overdue.overdueReturns}
                    />

                    <OverdueBookings
                        items={overdue.overdueBookings}
                    />

                    <OverdueMaintenance
                        items={overdue.overdueMaintenance}
                    />
                </div>
            </div>
        </main>
    )
}

const DashboardHeader = ({ user }) => {
    return (
        <div className="mb-8">
            <h1 className="text-3xl font-bold">
                Welcome, {user?.name}
            </h1>

            <p className="mt-2 text-slate-400">
                {user?.email} · {formatLabel(user?.role || "")}
            </p>
        </div>
    )
}

const KpiSection = ({ kpis }) => {
    if (!kpis) {
        return null
    }

    return (
        <section className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            {Object.entries(kpis).map(([key, value]) => (
                <div
                    key={key}
                    className="rounded-2xl border border-white/10 bg-white/5 p-6"
                >
                    <p className="text-sm text-slate-400">
                        {formatLabel(key)}
                    </p>

                    <p className="mt-3 text-4xl font-bold">
                        {value}
                    </p>
                </div>
            ))}
        </section>
    )
}

const OverdueReturns = ({ items }) => {
    return (
        <OverdueSection
            title="Overdue Returns"
            count={items.length}
        >
            {items.length === 0 ? (
                <EmptyState message="No overdue returns 🎉" />
            ) : (
                <Table>
                    <thead className="bg-white/5">
                        <tr>
                            <TableHeader>Asset</TableHeader>
                            <TableHeader>Employee</TableHeader>
                            <TableHeader>
                                Expected Return
                            </TableHeader>
                            <TableHeader>
                                Days Overdue
                            </TableHeader>
                        </tr>
                    </thead>

                    <tbody>
                        {items.map((item) => (
                            <tr
                                key={item.id}
                                className="border-t border-white/10"
                            >
                                <TableCell>
                                    <AssetInfo item={item} />
                                </TableCell>

                                <TableCell>
                                    {item.employee_name || "—"}
                                </TableCell>

                                <TableCell>
                                    {formatDate(
                                        item.expected_return_date
                                    )}
                                </TableCell>

                                <TableCell>
                                    <DangerBadge>
                                        {item.days_overdue} days
                                    </DangerBadge>
                                </TableCell>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            )}
        </OverdueSection>
    )
}

const OverdueBookings = ({ items }) => {
    return (
        <OverdueSection
            title="Overdue Bookings"
            count={items.length}
        >
            {items.length === 0 ? (
                <EmptyState message="No overdue bookings 🎉" />
            ) : (
                <Table>
                    <thead className="bg-white/5">
                        <tr>
                            <TableHeader>Asset</TableHeader>
                            <TableHeader>Booked By</TableHeader>
                            <TableHeader>Start Time</TableHeader>
                            <TableHeader>End Time</TableHeader>
                        </tr>
                    </thead>

                    <tbody>
                        {items.map((item) => (
                            <tr
                                key={item.id}
                                className="border-t border-white/10"
                            >
                                <TableCell>
                                    <AssetInfo item={item} />
                                </TableCell>

                                <TableCell>
                                    {item.booked_by_name || "—"}
                                </TableCell>

                                <TableCell>
                                    {formatDateTime(
                                        item.start_time
                                    )}
                                </TableCell>

                                <TableCell>
                                    {formatDateTime(
                                        item.end_time
                                    )}
                                </TableCell>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            )}
        </OverdueSection>
    )
}

const OverdueMaintenance = ({ items }) => {
    return (
        <OverdueSection
            title="Overdue Maintenance"
            count={items.length}
        >
            {items.length === 0 ? (
                <EmptyState message="No overdue maintenance 🎉" />
            ) : (
                <Table>
                    <thead className="bg-white/5">
                        <tr>
                            <TableHeader>Asset</TableHeader>
                            <TableHeader>Priority</TableHeader>
                            <TableHeader>Status</TableHeader>
                            <TableHeader>Created</TableHeader>
                            <TableHeader>Days Open</TableHeader>
                        </tr>
                    </thead>

                    <tbody>
                        {items.map((item) => (
                            <tr
                                key={item.id}
                                className="border-t border-white/10"
                            >
                                <TableCell>
                                    <AssetInfo item={item} />
                                </TableCell>

                                <TableCell>
                                    <StatusBadge
                                        value={item.priority}
                                    />
                                </TableCell>

                                <TableCell>
                                    <StatusBadge
                                        value={item.status}
                                    />
                                </TableCell>

                                <TableCell>
                                    {formatDateTime(
                                        item.created_at
                                    )}
                                </TableCell>

                                <TableCell>
                                    <DangerBadge>
                                        {item.days_open} days
                                    </DangerBadge>
                                </TableCell>
                            </tr>
                        ))}
                    </tbody>
                </Table>
            )}
        </OverdueSection>
    )
}

const OverdueSection = ({ title, count, children }) => {
    return (
        <section>
            <div className="mb-5 flex items-center gap-3">
                <h2 className="text-2xl font-semibold">
                    {title}
                </h2>

                {count > 0 && (
                    <span className="rounded-full bg-red-500/10 px-3 py-1 text-sm font-medium text-red-400">
                        {count}
                    </span>
                )}
            </div>

            {children}
        </section>
    )
}

const Table = ({ children }) => {
    return (
        <div className="overflow-x-auto rounded-2xl border border-white/10">
            <table className="w-full">
                {children}
            </table>
        </div>
    )
}

const TableHeader = ({ children }) => {
    return (
        <th className="whitespace-nowrap px-6 py-4 text-left text-sm font-medium text-slate-400">
            {children}
        </th>
    )
}

const TableCell = ({ children }) => {
    return (
        <td className="whitespace-nowrap px-6 py-4 text-slate-300">
            {children}
        </td>
    )
}

const AssetInfo = ({ item }) => {
    return (
        <div>
            <p className="font-medium text-white">
                {item.asset_name || "Unknown Asset"}
            </p>

            <p className="mt-1 text-sm text-slate-500">
                {item.asset_tag || "—"}
            </p>
        </div>
    )
}

const EmptyState = ({ message }) => {
    return (
        <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-slate-400">
            {message}
        </div>
    )
}

const DangerBadge = ({ children }) => {
    return (
        <span className="rounded-full bg-red-500/10 px-3 py-1 text-sm font-medium text-red-400">
            {children}
        </span>
    )
}

const StatusBadge = ({ value }) => {
    if (!value) {
        return "—"
    }

    return (
        <span className="rounded-full bg-amber-500/10 px-3 py-1 text-sm font-medium text-amber-400">
            {formatLabel(value)}
        </span>
    )
}

const formatLabel = (value) => {
    return value
        .replace(/_/g, " ")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/\b\w/g, (char) => char.toUpperCase())
}

const formatDate = (value) => {
    if (!value) {
        return "—"
    }

    return new Date(value).toLocaleDateString()
}

const formatDateTime = (value) => {
    if (!value) {
        return "—"
    }

    return new Date(value).toLocaleString()
}

export default Page