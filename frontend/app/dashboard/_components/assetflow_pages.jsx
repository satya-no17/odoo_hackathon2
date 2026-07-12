"use client"

import { useEffect, useState } from "react"

const API_URL = "http://localhost:5000"

const empty = {
  departments: [],
  categories: [],
  employees: [],
  assets: [],
  allocations: [],
  transfers: [],
  bookings: [],
  maintenance: [],
  audits: [],
  notifications: [],
  report: null,
}

export function OrgPage() {
  const [data, setData, loading] = useData(["departments", "categories", "employees"])
  const [message, setMessage] = useState("")

  const createDepartment = (event) => submit(event, "/org/departments", setMessage, () => reload(setData, ["departments", "categories", "employees"]))
  const createCategory = (event) => submit(event, "/org/categories", setMessage, () => reload(setData, ["departments", "categories", "employees"]), (form) => ({
    name: form.name,
    custom_fields: safeJson(form.custom_fields, {}),
  }))
  const updateEmployee = (event, id) => submit(event, `/org/employees/${id}`, setMessage, () => reload(setData, ["departments", "categories", "employees"]), (form) => form, "PUT")

  return (
    <Shell title="Organization" message={message} loading={loading}>
      <Panel title="Departments">
        <form onSubmit={createDepartment} className="grid gap-3 md:grid-cols-4">
          <Input name="name" placeholder="Department name" required />
          <Select name="parent_department_id" options={data.departments} placeholder="No parent" />
          <Select name="head_id" options={data.employees} placeholder="No head" />
          <Button>Create</Button>
        </form>
        <Table rows={data.departments} columns={["name", "parent_name", "head_name", "status"]} />
      </Panel>
      <Panel title="Asset Categories">
        <form onSubmit={createCategory} className="grid gap-3 md:grid-cols-3">
          <Input name="name" placeholder="Category name" required />
          <Input name="custom_fields" placeholder='{"warranty_months":24}' />
          <Button>Create</Button>
        </form>
        <Table rows={data.categories} columns={["name", "custom_fields"]} />
      </Panel>
      <Panel title="Employees">
        <div className="space-y-3">
          {data.employees.map((employee) => (
            <form key={employee.id} onSubmit={(event) => updateEmployee(event, employee.id)} className="grid gap-3 rounded-xl border border-white/10 p-3 md:grid-cols-5">
              <div className="text-sm"><b>{employee.name}</b><br />{employee.email}</div>
              <Select name="role" value={employee.role} options={["employee", "department_head", "asset_manager", "admin"]} />
              <Select name="department_id" value={employee.department_id || ""} options={data.departments} placeholder="No department" />
              <Select name="status" value={employee.status} options={["active", "inactive"]} />
              <Button>Update</Button>
            </form>
          ))}
        </div>
      </Panel>
    </Shell>
  )
}

export function AssetsPage() {
  const [data, setData, loading] = useData(["assets", "categories"])
  const [message, setMessage] = useState("")
  const createAsset = (event) => submit(event, "/assets", setMessage, () => reload(setData, ["assets", "categories"]), (form) => ({ ...form, is_bookable: form.is_bookable === "on" }))
  return (
    <Shell title="Assets" message={message} loading={loading}>
      <Panel title="Register Asset">
        <form onSubmit={createAsset} className="grid gap-3 md:grid-cols-4">
          <Input name="name" placeholder="Asset name" required />
          <Select name="category_id" options={data.categories} placeholder="Category" />
          <Input name="serial_number" placeholder="Serial" />
          <Input name="acquisition_cost" placeholder="Cost" type="number" />
          <Input name="location" placeholder="Location" />
          <Input name="condition" placeholder="Condition" defaultValue="Good" />
          <label className="flex items-center gap-2 text-sm"><input name="is_bookable" type="checkbox" /> Bookable</label>
          <Button>Create</Button>
        </form>
      </Panel>
      <Panel title="Asset Inventory">
        <Table rows={data.assets} columns={["asset_tag", "name", "category_name", "status", "location", "is_bookable"]} />
      </Panel>
    </Shell>
  )
}

export function AllocationPage() {
  const [data, setData, loading] = useData(["assets", "employees", "departments", "allocations", "transfers"])
  const [message, setMessage] = useState("")
  const refresh = () => reload(setData, ["assets", "employees", "departments", "allocations", "transfers"])
  return (
    <Shell title="Allocations & Transfers" message={message} loading={loading}>
      <Panel title="Allocate Asset">
        <form onSubmit={(event) => submit(event, "/allocations", setMessage, refresh)} className="grid gap-3 md:grid-cols-5">
          <Select name="asset_id" options={data.assets} placeholder="Asset" required />
          <Select name="employee_id" options={data.employees} placeholder="Employee" />
          <Select name="department_id" options={data.departments} placeholder="Department" />
          <Input name="expected_return_date" type="date" />
          <Button>Allocate</Button>
        </form>
      </Panel>
      <Panel title="Active Allocations">
        <ActionTable rows={data.allocations} columns={["asset_name", "asset_tag", "employee_name", "department_name", "status"]} action={(row) => row.status === "active" && <Button onClick={() => post(`/allocations/${row.id}/return`, {}, setMessage, refresh)}>Return</Button>} />
      </Panel>
      <Panel title="Transfer Requests">
        <ActionTable rows={data.transfers} columns={["asset_name", "from_employee_name", "to_employee_name", "status"]} action={(row) => row.status === "requested" && <div className="flex gap-2"><Button onClick={() => post(`/transfers/${row.id}/approve`, {}, setMessage, refresh)}>Approve</Button><Button onClick={() => post(`/transfers/${row.id}/reject`, {}, setMessage, refresh)}>Reject</Button></div>} />
      </Panel>
    </Shell>
  )
}

export function BookingPage() {
  const [data, setData, loading] = useData(["assets", "employees", "bookings"])
  const [message, setMessage] = useState("")
  const bookable = data.assets.filter((asset) => asset.is_bookable)
  const refresh = () => reload(setData, ["assets", "employees", "bookings"])
  return (
    <Shell title="Resource Booking" message={message} loading={loading}>
      <Panel title="Book Shared Asset">
        <form onSubmit={(event) => submit(event, "/bookings", setMessage, refresh)} className="grid gap-3 md:grid-cols-5">
          <Select name="asset_id" options={bookable} placeholder="Bookable asset" required />
          <Select name="booked_by" options={data.employees} placeholder="Booked by" required />
          <Input name="start_time" type="datetime-local" required />
          <Input name="end_time" type="datetime-local" required />
          <Button>Book</Button>
        </form>
      </Panel>
      <Panel title="Bookings">
        <ActionTable rows={data.bookings} columns={["asset_name", "booked_by_name", "start_time", "end_time", "status"]} action={(row) => row.status !== "cancelled" && <Button onClick={() => post(`/bookings/${row.id}/cancel`, {}, setMessage, refresh)}>Cancel</Button>} />
      </Panel>
    </Shell>
  )
}

export function MaintenancePage() {
  const [data, setData, loading] = useData(["assets", "employees", "maintenance"])
  const [message, setMessage] = useState("")
  const refresh = () => reload(setData, ["assets", "employees", "maintenance"])
  return (
    <Shell title="Maintenance" message={message} loading={loading}>
      <Panel title="Raise Request">
        <form onSubmit={(event) => submit(event, "/maintenance", setMessage, refresh)} className="grid gap-3 md:grid-cols-5">
          <Select name="asset_id" options={data.assets} placeholder="Asset" required />
          <Select name="raised_by" options={data.employees} placeholder="Raised by" required />
          <Input name="issue_description" placeholder="Issue" required />
          <Select name="priority" options={["low", "medium", "high", "critical"]} />
          <Button>Raise</Button>
        </form>
      </Panel>
      <Panel title="Requests">
        <ActionTable rows={data.maintenance} columns={["asset_name", "raised_by_name", "priority", "status", "technician_name"]} action={(row) => <Workflow base={`/maintenance/${row.id}`} setMessage={setMessage} refresh={refresh} actions={["approve", "reject", "assign", "resolve"]} />} />
      </Panel>
    </Shell>
  )
}

export function AuditPage() {
  const [data, setData, loading] = useData(["audits", "employees"])
  const [items, setItems] = useState([])
  const [message, setMessage] = useState("")
  const refresh = () => reload(setData, ["audits", "employees"])
  return (
    <Shell title="Audits" message={message} loading={loading}>
      <Panel title="Create Audit Cycle">
        <form onSubmit={(event) => submit(event, "/audits", setMessage, refresh, (form) => ({ ...form, auditor_ids: form.auditor_id ? [form.auditor_id] : [] }))} className="grid gap-3 md:grid-cols-5">
          <Input name="name" placeholder="Cycle name" required />
          <Input name="scope_location" placeholder="Location scope" />
          <Input name="start_date" type="date" required />
          <Input name="end_date" type="date" required />
          <Select name="auditor_id" options={data.employees} placeholder="Auditor" />
          <Button>Create</Button>
        </form>
      </Panel>
      <Panel title="Audit Cycles">
        <ActionTable rows={data.audits} columns={["name", "scope_location", "start_date", "end_date", "status"]} action={(row) => <div className="flex gap-2"><Button onClick={() => get(`/audits/${row.id}/items`).then(setItems)}>Items</Button><Button onClick={() => post(`/audits/${row.id}/close`, {}, setMessage, refresh)}>Close</Button></div>} />
      </Panel>
      <Panel title="Audit Items">
        <ActionTable rows={items} columns={["asset_name", "asset_tag", "location", "status"]} action={(row) => <Workflow base={`/audits/items/${row.id}`} method="PUT" setMessage={setMessage} refresh={() => {}} actions={["verified", "missing", "damaged"]} field="status" />} />
      </Panel>
    </Shell>
  )
}

export function ReportsPage() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    setLoading(true)
    get("/reports/summary")
      .then(setReport)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])
  return (
    <Shell title="Reports" loading={loading}>
      <Panel title="Summary Metrics">
        {["assetStatus", "maintenance", "allocations", "bookings"].map((key) => (
          <div key={key} className="mb-6">
            <h3 className="mb-2 text-lg font-semibold capitalize">{key}</h3>
            <Table rows={report?.[key] || []} columns={Object.keys(report?.[key]?.[0] || {})} />
          </div>
        ))}
      </Panel>
    </Shell>
  )
}

export function NotificationsPage() {
  const [data, setData, loading] = useData(["notifications"])
  const [message, setMessage] = useState("")
  const refresh = () => reload(setData, ["notifications"])
  return (
    <Shell title="Notifications" message={message} loading={loading}>
      <Panel title="Inbox">
        <ActionTable rows={data.notifications} columns={["title", "message", "type", "is_read", "created_at"]} action={(row) => !row.is_read && <Button onClick={() => post(`/notifications/${row.id}/read`, {}, setMessage, refresh, "PUT")}>Mark Read</Button>} />
      </Panel>
    </Shell>
  )
}

function useData(keys) {
  const [data, setData] = useState(empty)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    setLoading(true)
    reload((updater) => {
      if (active) {
        setData(updater)
      }
    }, keys)
      .catch(console.error)
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [keys.join(",")])

  return [data, setData, loading]
}

async function reload(setData, keys) {
  const map = {
    departments: "/org/departments",
    categories: "/org/categories",
    employees: "/org/employees",
    assets: "/assets",
    allocations: "/allocations",
    transfers: "/transfers",
    bookings: "/bookings",
    maintenance: "/maintenance",
    audits: "/audits",
    notifications: "/notifications",
  }
  const entries = await Promise.all(keys.map(async (key) => [key, await get(map[key])]))
  setData((current) => ({ ...current, ...Object.fromEntries(entries) }))
}

async function get(path) {
  const response = await fetch(`${API_URL}${path}`)
  if (!response.ok) throw new Error(await response.text())
  return response.json()
}

async function post(path, body, setMessage, refresh, method = "POST") {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await response.json().catch(() => ({}))
  setMessage(response.ok ? "Saved" : data.message || "Request failed")
  if (response.ok) refresh?.()
}

function submit(event, path, setMessage, refresh, map = (form) => form, method = "POST") {
  event.preventDefault()
  const form = Object.fromEntries(new FormData(event.currentTarget).entries())
  post(path, map(form), setMessage, refresh, method)
  event.currentTarget.reset()
}

function safeJson(value, fallback) {
  try {
    return value ? JSON.parse(value) : fallback
  } catch {
    return fallback
  }
}

function Shell({ title, message, loading, children }) {
  return (
    <main className="min-h-screen w-full bg-slate-950 p-6 text-white">
      <div className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          {message && <p className="mt-2 text-sm text-emerald-300">{message}</p>}
        </div>
        {loading ? <PageLoader title={title} /> : children}
      </div>
    </main>
  )
}

function PageLoader({ title }) {
  return (
    <div className="flex min-h-[55vh] items-center justify-center">
      <div className="flex flex-col items-center gap-4 text-slate-300">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/10 border-t-cyan-400" />
        <p className="text-sm">Loading {title.toLowerCase()}...</p>
      </div>
    </div>
  )
}

function Panel({ title, children }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/5 p-5">
      <h2 className="mb-4 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function Input(props) {
  return <input {...props} className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white placeholder:text-slate-500" />
}

function Select({ options = [], placeholder, value, ...props }) {
  return (
    <select {...props} defaultValue={value || ""} className="rounded-lg border border-white/10 bg-slate-900 px-3 py-2 text-white">
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((option) => typeof option === "string" ? <option key={option} value={option}>{option}</option> : <option key={option.id} value={option.id}>{option.name || option.asset_tag || option.email}</option>)}
    </select>
  )
}

function Button(props) {
  return <button {...props} className="rounded-lg bg-cyan-500 px-3 py-2 text-sm font-semibold text-slate-950 hover:bg-cyan-400 disabled:opacity-50" />
}

function Table({ rows = [], columns = [] }) {
  if (!rows.length) return <p className="text-sm text-slate-400">No records yet.</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr>{columns.map((column) => <th key={column} className="px-3 py-2 text-left text-slate-400">{label(column)}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id || JSON.stringify(row)} className="border-t border-white/10">{columns.map((column) => <td key={column} className="px-3 py-2">{format(row[column])}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

function ActionTable({ rows = [], columns = [], action }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr>{columns.map((column) => <th key={column} className="px-3 py-2 text-left text-slate-400">{label(column)}</th>)}<th className="px-3 py-2" /></tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id} className="border-t border-white/10">{columns.map((column) => <td key={column} className="px-3 py-2">{format(row[column])}</td>)}<td className="px-3 py-2">{action?.(row)}</td></tr>)}</tbody>
      </table>
      {!rows.length && <p className="text-sm text-slate-400">No records yet.</p>}
    </div>
  )
}

function Workflow({ base, actions, setMessage, refresh, method = "POST", field }) {
  return <div className="flex flex-wrap gap-2">{actions.map((action) => <Button key={action} onClick={() => field ? post(base, { [field]: action }, setMessage, refresh, method) : post(`${base}/${action}`, {}, setMessage, refresh)}>{label(action)}</Button>)}</div>
}

const label = (value) => String(value).replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
const format = (value) => {
  if (value === null || value === undefined || value === "") return "—"
  if (typeof value === "boolean") return value ? "Yes" : "No"
  if (typeof value === "object") return JSON.stringify(value)
  return String(value)
}
