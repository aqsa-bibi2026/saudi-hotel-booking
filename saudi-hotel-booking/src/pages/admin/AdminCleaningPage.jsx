import {
  CheckCircle2,
  Clock3,
  Loader2,
  Search,
  Sparkles,
  Users,
  XCircle,
} from "lucide-react";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import DashboardLayout from "../../layouts/DashboardLayout";
import { supabase } from "../../lib/supabase";

export default function AdminCleaningPage() {
  const [requests, setRequests] = useState([]);
  const [teams, setTeams] = useState([]);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] =
    useState(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState("all");

  const [selectedTeams, setSelectedTeams] =
    useState({});

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadPage() {
      await Promise.resolve();

      if (!supabase) {
        if (!cancelled) {
          setError("Supabase is not connected.");
          setLoading(false);
        }

        return;
      }

      const {
        data: requestData,
        error: requestError,
      } = await supabase.rpc(
        "admin_get_cleaning_requests"
      );

      if (cancelled) {
        return;
      }

      if (requestError) {
        console.error(
          "Cleaning requests load error:",
          requestError
        );

        setError(
          requestError.message ||
            "Unable to load cleaning requests."
        );

        setLoading(false);
        return;
      }

      const loadedRequests =
        requestData || [];

      const hotelIds = [
        ...new Set(
          loadedRequests
            .map((item) => item.hotel_id)
            .filter(Boolean)
        ),
      ];

      const bookingIds = [
        ...new Set(
          loadedRequests
            .map((item) => item.booking_id)
            .filter(Boolean)
        ),
      ];

      const [
        hotelResult,
        bookingResult,
        teamResult,
      ] = await Promise.all([
        hotelIds.length > 0
          ? supabase
              .from("hotels")
              .select(`
                id,
                hotel_name,
                city,
                email,
                phone
              `)
              .in("id", hotelIds)
          : Promise.resolve({
              data: [],
              error: null,
            }),

        bookingIds.length > 0
          ? supabase
              .from("bookings")
              .select(`
                id,
                booking_reference,
                guest_name,
                guest_email,
                check_in,
                check_out,
                status,
                payment_status,
                rooms_booked,
                room:rooms (
                  id,
                  room_name,
                  room_type
                )
              `)
              .in("id", bookingIds)
          : Promise.resolve({
              data: [],
              error: null,
            }),

        supabase
          .from("cleaning_teams")
          .select(`
            id,
            team_name,
            phone,
            email,
            city,
            is_active
          `)
          .eq("is_active", true)
          .order("team_name"),
      ]);

      if (cancelled) {
        return;
      }

      if (hotelResult.error) {
        setError(
          hotelResult.error.message ||
            "Unable to load hotels."
        );

        setLoading(false);
        return;
      }

      if (bookingResult.error) {
        setError(
          bookingResult.error.message ||
            "Unable to load bookings."
        );

        setLoading(false);
        return;
      }

      if (teamResult.error) {
        setError(
          teamResult.error.message ||
            "Unable to load cleaning teams."
        );

        setLoading(false);
        return;
      }

      const hotelsMap = {};

      for (const hotel of hotelResult.data || []) {
        hotelsMap[hotel.id] = hotel;
      }

      const bookingsMap = {};

      for (const booking of bookingResult.data || []) {
        bookingsMap[booking.id] = booking;
      }

      const enrichedRequests =
        loadedRequests.map((request) => ({
          ...request,

          hotel:
            hotelsMap[request.hotel_id] ||
            null,

          booking:
            bookingsMap[
              request.booking_id
            ] || null,
        }));

      const initialSelectedTeams = {};

      for (const request of enrichedRequests) {
        if (request.assigned_team_id) {
          initialSelectedTeams[
            request.id
          ] =
            request.assigned_team_id;
        }
      }

      setRequests(enrichedRequests);
      setTeams(teamResult.data || []);
      setSelectedTeams(
        initialSelectedTeams
      );

      setError("");
      setLoading(false);
    }

    void loadPage();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredRequests =
    useMemo(() => {
      const query =
        search
          .trim()
          .toLowerCase();

      return requests.filter(
        (request) => {
          const matchesStatus =
            statusFilter === "all" ||
            request.status ===
              statusFilter;

          if (!matchesStatus) {
            return false;
          }

          if (!query) {
            return true;
          }

          return (
            request.booking
              ?.booking_reference
              ?.toLowerCase()
              .includes(query) ||
            request.booking
              ?.guest_name
              ?.toLowerCase()
              .includes(query) ||
            request.hotel
              ?.hotel_name
              ?.toLowerCase()
              .includes(query) ||
            request.hotel
              ?.city
              ?.toLowerCase()
              .includes(query)
          );
        }
      );
    }, [
      requests,
      search,
      statusFilter,
    ]);

  const stats = useMemo(() => {
    return {
      total: requests.length,

      requested:
        requests.filter(
          (item) =>
            item.status === "requested"
        ).length,

      active:
        requests.filter(
          (item) =>
            [
              "approved",
              "assigned",
              "in_progress",
            ].includes(item.status)
        ).length,

      completed:
        requests.filter(
          (item) =>
            item.status === "completed"
        ).length,
    };
  }, [requests]);

  async function updateStatus(
    request,
    nextStatus,
    extra = {}
  ) {
    setActionLoading(request.id);
    setError("");
    setMessage("");

    const payload = {
      status: nextStatus,
      ...extra,
    };

    if (
      nextStatus === "completed"
    ) {
      payload.completed_at =
        new Date().toISOString();
    }

    const {
      data,
      error: updateError,
    } = await supabase
      .from("cleaning_requests")
      .update(payload)
      .eq("id", request.id)
      .select(`
        id,
        hotel_id,
        booking_id,
        requested_by,
        assigned_team_id,
        service_date,
        status,
        owner_note,
        admin_note,
        requested_at,
        assigned_at,
        completed_at,
        created_at
      `)
      .single();

    if (updateError) {
      console.error(
        "Cleaning update error:",
        updateError
      );

      setError(
        updateError.message ||
          "Unable to update cleaning request."
      );

      setActionLoading(null);
      return;
    }

    setRequests((current) =>
      current.map((item) =>
        item.id === request.id
          ? {
              ...item,
              ...data,
            }
          : item
      )
    );

    setMessage(
      `Cleaning request updated to ${statusLabel(
        nextStatus
      )}.`
    );

    setActionLoading(null);
  }

  async function rejectRequest(
    request
  ) {
    const note = window.prompt(
      "Reason for rejecting this cleaning request:"
    );

    if (note === null) {
      return;
    }

    if (!note.trim()) {
      setError(
        "Please enter rejection reason."
      );

      return;
    }

    await updateStatus(
      request,
      "rejected",
      {
        admin_note: note.trim(),
        admin_notes: note.trim(),
      }
    );
  }

  async function assignTeam(
    request
  ) {
    const teamId =
      selectedTeams[request.id];

    if (!teamId) {
      setError(
        "Please select a cleaning team."
      );

      return;
    }

    const team =
      teams.find(
        (item) =>
          item.id === teamId
      );

    if (!team) {
      setError(
        "Selected cleaning team was not found."
      );

      return;
    }

    await updateStatus(
      request,
      "assigned",
      {
        assigned_team_id:
          team.id,

        assigned_team:
          team.team_name,

        assigned_at:
          new Date().toISOString(),
      }
    );
  }

  if (loading) {
    return (
      <DashboardLayout type="admin">
        <div className="flex min-h-[70vh] items-center justify-center">

          <Loader2
            size={38}
            className="animate-spin"
            style={{
              color:
                "var(--primary)",
            }}
          />

        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout type="admin">

      <div className="mx-auto max-w-7xl pb-12">

        <div>
          <p
            className="text-sm font-black uppercase tracking-[0.14em]"
            style={{
              color:
                "var(--primary)",
            }}
          >
            Platform Administration
          </p>

          <h1 className="mt-2 text-3xl font-black text-gray-900">
            Cleaning Management
          </h1>

          <p className="mt-2 text-sm font-medium text-gray-500">
            Approve requests, assign cleaning teams and track service completion.
          </p>
        </div>

        {error && (
          <div className="mt-6 rounded-2xl border border-red-100 bg-red-50 p-4 text-sm font-bold text-red-700">
            {error}
          </div>
        )}

        {message && (
          <div className="mt-6 rounded-2xl border border-emerald-100 bg-emerald-50 p-4 text-sm font-bold text-emerald-700">
            {message}
          </div>
        )}

        <div className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">

          <StatCard
            label="Total Requests"
            value={stats.total}
            icon={Sparkles}
          />

          <StatCard
            label="Waiting"
            value={stats.requested}
            icon={Clock3}
          />

          <StatCard
            label="Active"
            value={stats.active}
            icon={Users}
          />

          <StatCard
            label="Completed"
            value={stats.completed}
            icon={CheckCircle2}
          />

        </div>

        <section className="mt-7 rounded-[28px] border border-gray-100 bg-white p-5 shadow-sm sm:p-6">

          <div className="grid gap-4 lg:grid-cols-[1fr_220px]">

            <div className="relative">

              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />

              <input
                value={search}
                onChange={(event) =>
                  setSearch(
                    event.target.value
                  )
                }
                placeholder="Search booking, guest, hotel..."
                className="form-input !pl-12"
              />

            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(
                  event.target.value
                )
              }
              className="form-input"
            >
              <option value="all">
                All Statuses
              </option>

              <option value="requested">
                Requested
              </option>

              <option value="approved">
                Approved
              </option>

              <option value="assigned">
                Assigned
              </option>

              <option value="in_progress">
                In Progress
              </option>

              <option value="completed">
                Completed
              </option>

              <option value="rejected">
                Rejected
              </option>
            </select>

          </div>

        </section>

        <section className="mt-6 rounded-[28px] border border-gray-100 bg-white shadow-sm">

          {filteredRequests.length ===
          0 ? (
            <div className="p-12 text-center">

              <Sparkles
                size={42}
                className="mx-auto text-gray-300"
              />

              <p className="mt-4 font-black text-gray-700">
                No cleaning requests found
              </p>

            </div>
          ) : (
            <div className="divide-y divide-gray-100">

              {filteredRequests.map(
                (request) => (
                  <CleaningRequestCard
                    key={request.id}
                    request={request}
                    teams={teams}
                    selectedTeam={
                      selectedTeams[
                        request.id
                      ] || ""
                    }
                    onTeamChange={(
                      value
                    ) =>
                      setSelectedTeams(
                        (current) => ({
                          ...current,

                          [request.id]:
                            value,
                        })
                      )
                    }
                    loading={
                      actionLoading ===
                      request.id
                    }
                    onApprove={() =>
                      updateStatus(
                        request,
                        "approved"
                      )
                    }
                    onReject={() =>
                      rejectRequest(
                        request
                      )
                    }
                    onAssign={() =>
                      assignTeam(
                        request
                      )
                    }
                    onStart={() =>
                      updateStatus(
                        request,
                        "in_progress"
                      )
                    }
                    onComplete={() =>
                      updateStatus(
                        request,
                        "completed"
                      )
                    }
                  />
                )
              )}

            </div>
          )}

        </section>

      </div>

    </DashboardLayout>
  );
}

function CleaningRequestCard({
  request,
  teams,
  selectedTeam,
  onTeamChange,
  loading,
  onApprove,
  onReject,
  onAssign,
  onStart,
  onComplete,
}) {
  const booking =
    request.booking;

  const hotel =
    request.hotel;

  const assignedTeam =
    teams.find(
      (team) =>
        team.id ===
        request.assigned_team_id
    );

  return (
    <article className="p-5 sm:p-6">

      <div className="flex flex-col gap-5 xl:flex-row xl:items-start xl:justify-between">

        <div className="min-w-0 flex-1">

          <div className="flex flex-wrap items-center gap-3">

            <h2 className="text-lg font-black text-gray-900">
              {booking?.booking_reference ||
                "Cleaning Request"}
            </h2>

            <StatusBadge
              status={
                request.status
              }
            />

          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">

            <Detail
              label="Hotel"
              value={
                hotel?.hotel_name ||
                "N/A"
              }
            />

            <Detail
              label="City"
              value={
                hotel?.city ||
                "N/A"
              }
            />

            <Detail
              label="Guest"
              value={
                booking?.guest_name ||
                "N/A"
              }
            />

            <Detail
              label="Room"
              value={
                booking?.room
                  ?.room_name ||
                "N/A"
              }
            />

            <Detail
              label="Check Out"
              value={
                formatDate(
                  booking?.check_out
                )
              }
            />

            <Detail
              label="Service Date"
              value={
                formatDate(
                  request.service_date
                )
              }
            />

            <Detail
              label="Payment"
              value={
                booking?.payment_status ||
                "N/A"
              }
            />

            <Detail
              label="Requested"
              value={
                formatDate(
                  request.requested_at ||
                    request.created_at
                )
              }
            />

          </div>

          {request.owner_note && (
            <div className="mt-5 rounded-2xl bg-gray-50 p-4">

              <p className="text-xs font-black uppercase tracking-wider text-gray-400">
                Owner Note
              </p>

              <p className="mt-2 text-sm font-semibold text-gray-600">
                {request.owner_note}
              </p>

            </div>
          )}

          {request.admin_note && (
            <div className="mt-4 rounded-2xl bg-amber-50 p-4">

              <p className="text-xs font-black uppercase tracking-wider text-amber-600">
                Admin Note
              </p>

              <p className="mt-2 text-sm font-semibold text-amber-700">
                {request.admin_note}
              </p>

            </div>
          )}

          {assignedTeam && (
            <div className="mt-4 rounded-2xl bg-purple-50 p-4">

              <p className="text-xs font-black uppercase tracking-wider text-purple-600">
                Assigned Team
              </p>

              <p className="mt-2 font-black text-purple-800">
                {
                  assignedTeam.team_name
                }
              </p>

              <p className="mt-1 text-xs font-semibold text-purple-600">
                {assignedTeam.phone ||
                  "No phone"}{" "}
                •{" "}
                {assignedTeam.city ||
                  "No city"}
              </p>

            </div>
          )}

        </div>

        <div className="w-full xl:w-72">

          <CleaningActions
            request={request}
            teams={teams}
            selectedTeam={
              selectedTeam
            }
            onTeamChange={
              onTeamChange
            }
            loading={loading}
            onApprove={onApprove}
            onReject={onReject}
            onAssign={onAssign}
            onStart={onStart}
            onComplete={
              onComplete
            }
          />

        </div>

      </div>

    </article>
  );
}

function CleaningActions({
  request,
  teams,
  selectedTeam,
  onTeamChange,
  loading,
  onApprove,
  onReject,
  onAssign,
  onStart,
  onComplete,
}) {
  if (loading) {
    return (
      <div className="flex min-h-24 items-center justify-center">

        <Loader2
          size={24}
          className="animate-spin"
          style={{
            color:
              "var(--primary)",
          }}
        />

      </div>
    );
  }

  if (
    request.status ===
    "requested"
  ) {
    return (
      <div className="space-y-3">

        <button
          type="button"
          onClick={onApprove}
          className="primary-btn w-full justify-center"
        >
          <CheckCircle2
            size={17}
            className="mr-2"
          />

          Approve Request
        </button>

        <button
          type="button"
          onClick={onReject}
          className="flex w-full items-center justify-center rounded-xl bg-red-50 px-4 py-3 text-sm font-extrabold text-red-600"
        >
          <XCircle
            size={17}
            className="mr-2"
          />

          Reject
        </button>

      </div>
    );
  }

  if (
    request.status ===
    "approved"
  ) {
    return (
      <div className="space-y-3">

        <select
          value={selectedTeam}
          onChange={(event) =>
            onTeamChange(
              event.target.value
            )
          }
          className="form-input"
        >
          <option value="">
            Select Cleaning Team
          </option>

          {teams.map(
            (team) => (
              <option
                key={team.id}
                value={team.id}
              >
                {team.team_name}
              </option>
            )
          )}

        </select>

        <button
          type="button"
          onClick={onAssign}
          className="primary-btn w-full justify-center"
        >
          <Users
            size={17}
            className="mr-2"
          />

          Assign Team
        </button>

      </div>
    );
  }

  if (
    request.status ===
    "assigned"
  ) {
    return (
      <button
        type="button"
        onClick={onStart}
        className="primary-btn w-full justify-center"
      >
        Start Cleaning
      </button>
    );
  }

  if (
    request.status ===
    "in_progress"
  ) {
    return (
      <button
        type="button"
        onClick={onComplete}
        className="primary-btn w-full justify-center"
      >
        <CheckCircle2
          size={17}
          className="mr-2"
        />

        Mark Completed
      </button>
    );
  }

  if (
    request.status ===
    "completed"
  ) {
    return (
      <div className="rounded-2xl bg-emerald-50 p-4 text-center">

        <CheckCircle2
          size={25}
          className="mx-auto text-emerald-600"
        />

        <p className="mt-2 text-sm font-black text-emerald-700">
          Cleaning Completed
        </p>

      </div>
    );
  }

  if (
    request.status ===
    "rejected"
  ) {
    return (
      <div className="rounded-2xl bg-red-50 p-4 text-center">

        <XCircle
          size={25}
          className="mx-auto text-red-500"
        />

        <p className="mt-2 text-sm font-black text-red-600">
          Request Rejected
        </p>

      </div>
    );
  }

  return null;
}

function StatCard({
  label,
  value,
  icon: Icon,
}) {
  return (
    <div className="rounded-[24px] border border-gray-100 bg-white p-5 shadow-sm">

      <div className="flex items-center justify-between">

        <div>
          <p className="text-xs font-black uppercase tracking-wider text-gray-400">
            {label}
          </p>

          <p className="mt-3 text-2xl font-black text-gray-900">
            {value}
          </p>
        </div>

        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl"
          style={{
            color:
              "var(--primary)",

            backgroundColor:
              "var(--primary-soft)",
          }}
        >
          <Icon size={21} />
        </div>

      </div>

    </div>
  );
}

function Detail({
  label,
  value,
}) {
  return (
    <div>

      <p className="text-xs font-black uppercase tracking-wider text-gray-400">
        {label}
      </p>

      <p className="mt-2 break-words text-sm font-extrabold capitalize text-gray-700">
        {value || "N/A"}
      </p>

    </div>
  );
}

function StatusBadge({
  status,
}) {
  const styles = {
    requested:
      "bg-amber-50 text-amber-700",

    approved:
      "bg-blue-50 text-blue-700",

    assigned:
      "bg-purple-50 text-purple-700",

    in_progress:
      "bg-cyan-50 text-cyan-700",

    completed:
      "bg-emerald-50 text-emerald-700",

    rejected:
      "bg-red-50 text-red-600",

    cancelled:
      "bg-gray-100 text-gray-600",
  };

  return (
    <span
      className={`rounded-full px-3 py-1.5 text-[10px] font-black uppercase ${
        styles[status] ||
        "bg-gray-100 text-gray-600"
      }`}
    >
      {statusLabel(status)}
    </span>
  );
}

function statusLabel(status) {
  return String(status || "")
    .replaceAll("_", " ");
}

function formatDate(value) {
  if (!value) {
    return "N/A";
  }

  const raw =
    String(value).slice(
      0,
      10
    );

  return new Intl.DateTimeFormat(
    "en-US",
    {
      day: "numeric",
      month: "short",
      year: "numeric",
    }
  ).format(
    new Date(
      `${raw}T12:00:00`
    )
  );
}

